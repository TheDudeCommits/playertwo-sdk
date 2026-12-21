// PlayerTwo for Unreal Engine: one call to the app's local bridge, over a plain socket.
//
// The bridge is plain HTTP on 127.0.0.1 (desktop/src/bridge.ts): POST /<secret>/call with JSON, answered with
// PlayerTwo's own status. A sale waits on the player at PlayerTwo's sheet, minutes at most, with nothing sent meanwhile;
// the engine's HTTP module gives up on a request with no activity for 30 seconds (HttpActivityTimeout, set for a whole
// session on Apple's systems), so the bridge is spoken to directly: one request, Connection: close, read to the end,
// on a worker thread, with no limit but the call's own (20 seconds, 16 minutes for a sale) and the game's going.

#include "PlayerTwoPrivate.h"
#include "HAL/PlatformTime.h"
#include "IPAddress.h"
#include "SocketSubsystem.h"
#include "Sockets.h"

namespace PlayerTwoPrivate
{
	/** The bridge's own address, split: "127.0.0.1:<port>" and "/<secret>/call". Only 127.0.0.1, as the app makes it. */
	static bool SplitBridgeUrl(const FString& Url, int32& OutPort, FString& OutHost, FString& OutPath)
	{
		const FString Prefix = TEXT("http://127.0.0.1:");
		if (!Url.StartsWith(Prefix))
		{
			return false;
		}
		const FString Rest = Url.RightChop(Prefix.Len());
		int32 Slash = INDEX_NONE;
		if (!Rest.FindChar(TEXT('/'), Slash) || Slash <= 0 || Slash > 5)
		{
			return false;
		}
		const FString Port = Rest.Left(Slash);
		for (int32 i = 0; i < Port.Len(); ++i)
		{
			if (!FChar::IsDigit(Port[i]))
			{
				return false;
			}
		}
		OutPort = FCString::Atoi(*Port);
		if (OutPort <= 0 || OutPort > 65535)
		{
			return false;
		}
		OutHost = TEXT("127.0.0.1:") + Port;
		OutPath = Rest.Mid(Slash);
		while (OutPath.EndsWith(TEXT("/")))
		{
			OutPath.LeftChopInline(1);
		}
		OutPath += TEXT("/call");
		return true;
	}

	/** An HTTP answer's head, once it has come whole: its status, how its body is sent, and where the body starts. */
	struct FBridgeHead
	{
		int32 Status = 0;
		bool bChunked = false;
		int32 Length = INDEX_NONE;
		int32 BodyAt = INDEX_NONE;
	};

	/** The head, if the blank line that ends it has come (searched from From on, so each read looks only at what is new). */
	static bool ReadHead(const TArray<uint8>& Got, int32 From, FBridgeHead& Out)
	{
		int32 End = INDEX_NONE;
		for (int32 i = FMath::Max(0, From - 3); i + 3 < Got.Num(); ++i)
		{
			if (Got[i] == '\r' && Got[i + 1] == '\n' && Got[i + 2] == '\r' && Got[i + 3] == '\n')
			{
				End = i;
				break;
			}
		}
		if (End == INDEX_NONE)
		{
			return false;
		}
		const FString Head = FromUtf8(Got.GetData(), End);
		TArray<FString> Lines;
		Head.ParseIntoArray(Lines, TEXT("\r\n"), true);
		TArray<FString> Words;
		if (Lines.Num() > 0)
		{
			Lines[0].ParseIntoArrayWS(Words);
		}
		Out.Status = Words.Num() >= 2 && Words[0].StartsWith(TEXT("HTTP/1.")) ? FCString::Atoi(*Words[1]) : 0;
		for (int32 i = 1; i < Lines.Num(); ++i)
		{
			FString Name, Said;
			if (!Lines[i].Split(TEXT(":"), &Name, &Said))
			{
				continue;
			}
			Name.TrimStartAndEndInline();
			Said.TrimStartAndEndInline();
			if (Name.Equals(TEXT("Transfer-Encoding"), ESearchCase::IgnoreCase) && Said.Contains(TEXT("chunked"), ESearchCase::IgnoreCase))
			{
				Out.bChunked = true;
			}
			else if (Name.Equals(TEXT("Content-Length"), ESearchCase::IgnoreCase))
			{
				Out.Length = FCString::Atoi(*Said);
			}
		}
		Out.BodyAt = End + 4;
		return true;
	}

	/** A chunked body (Node answers so) put back together; false when it isn't whole yet. */
	static bool Unchunk(const uint8* Data, int32 Num, TArray<uint8>& Out)
	{
		Out.Reset();
		int32 At = 0;
		while (At < Num)
		{
			/* the chunk's size, in hex, to the end of its line (anything after a ';' is ignored) */
			int64 Size = 0;
			bool bDigit = false, bExtension = false;
			int32 Line = At;
			while (Line + 1 < Num && !(Data[Line] == '\r' && Data[Line + 1] == '\n'))
			{
				const uint8 C = Data[Line];
				if (C == ';')
				{
					bExtension = true;
				}
				else if (!bExtension)
				{
					const int32 V = C >= '0' && C <= '9' ? C - '0' : C >= 'a' && C <= 'f' ? C - 'a' + 10 : C >= 'A' && C <= 'F' ? C - 'A' + 10 : -1;
					if (V < 0 || Size > (int64)MAX_int32)
					{
						return false;
					}
					Size = Size * 16 + V;
					bDigit = true;
				}
				++Line;
			}
			if (Line + 1 >= Num || !bDigit)
			{
				return false;
			}
			At = Line + 2;
			if (Size == 0)
			{
				return true;
			}
			if (At + Size + 2 > Num)
			{
				return false;
			}
			Out.Append(Data + At, (int32)Size);
			At += (int32)Size + 2;
		}
		return false;
	}

	/** The body read so far, if it is whole, as text. A chunked one is put together only once its last bytes could end it
	    (a blank line), so a long answer isn't gone through again at every read. */
	static bool ReadBody(const TArray<uint8>& Got, const FBridgeHead& Head, bool bEnded, FString& OutText)
	{
		const uint8* Body = Got.GetData() + Head.BodyAt;
		const int32 Have = Got.Num() - Head.BodyAt;
		if (Head.bChunked)
		{
			const int32 N = Got.Num();
			if (N < Head.BodyAt + 5 || Got[N - 4] != '\r' || Got[N - 3] != '\n' || Got[N - 2] != '\r' || Got[N - 1] != '\n')
			{
				return false;
			}
			TArray<uint8> Whole;
			if (!Unchunk(Body, Have, Whole))
			{
				return false;
			}
			OutText = FromUtf8(Whole.GetData(), Whole.Num());
			return true;
		}
		if (Head.Length >= 0)
		{
			if (Have < Head.Length)
			{
				return false;
			}
			OutText = FromUtf8(Body, Head.Length);
			return true;
		}
		if (bEnded)
		{
			OutText = FromUtf8(Body, Have);
			return true;
		}
		return false;
	}

	FPlayerTwoAnswer PostToBridge(const FString& BridgeUrl, const FString& Body, double Seconds, const FPlayerTwoStop& Stop)
	{
		int32 Port = 0;
		FString Host, Path;
		if (!SplitBridgeUrl(BridgeUrl, Port, Host, Path))
		{
			UE_LOG(LogPlayerTwo, Warning, TEXT("P2_BRIDGE isn't the app's address (http://127.0.0.1:<port>/<secret>)."));
			return FPlayerTwoAnswer();
		}
		ISocketSubsystem* Sockets = ISocketSubsystem::Get(PLATFORM_SOCKETSUBSYSTEM);
		const TSharedPtr<FInternetAddr> Addr = Sockets ? Sockets->GetAddressFromString(TEXT("127.0.0.1")) : TSharedPtr<FInternetAddr>();
		if (!Addr.IsValid())
		{
			return FPlayerTwoAnswer();
		}
		Addr->SetPort(Port);
		FSocket* Socket = Sockets->CreateSocket(NAME_Stream, TEXT("PlayerTwo bridge"), Addr->GetProtocolType());
		if (!Socket)
		{
			return FPlayerTwoAnswer();
		}

		/* the request: its body as UTF-8, its length in bytes; no Origin (the bridge refuses web pages), its exact Host */
		const FTCHARToUTF8 BodyUtf8(*Body);
		const FString HeadText = FString::Printf(TEXT("POST %s HTTP/1.1\r\nHost: %s\r\nContent-Type: application/json\r\nContent-Length: %d\r\nConnection: close\r\n\r\n"), *Path, *Host, BodyUtf8.Length());
		const FTCHARToUTF8 HeadUtf8(*HeadText);
		TArray<uint8> Request;
		Request.Append(reinterpret_cast<const uint8*>(HeadUtf8.Get()), HeadUtf8.Length());
		Request.Append(reinterpret_cast<const uint8*>(BodyUtf8.Get()), BodyUtf8.Length());

		/* the whole call, sending too, within its time and while the game goes: an app that stops reading can't hold
		   the thread (the connect itself is to this computer, refused or taken at once) */
		const double Until = FPlatformTime::Seconds() + Seconds;
		const auto Going = [&Stop, Until]() { return !Stop.bStop.load() && FPlatformTime::Seconds() < Until; };
		FBridgeHead Head;
		FString Text;
		bool bWhole = false;
		if (Socket->Connect(*Addr) && Socket->SetNonBlocking(true))
		{
			int32 Sent = 0;
			bool bSent = true;
			while (Sent < Request.Num())
			{
				if (!Going())
				{
					bSent = false;
					break;
				}
				if (!Socket->Wait(ESocketWaitConditions::WaitForWrite, FTimespan::FromMilliseconds(250)))
				{
					continue;
				}
				int32 Now = 0;
				if (Socket->Send(Request.GetData() + Sent, Request.Num() - Sent, Now) && Now > 0)
				{
					Sent += Now;
				}
				else if (Sockets->GetLastErrorCode() != SE_EWOULDBLOCK)
				{
					bSent = false;
					break;
				}
			}
			/* the answer, read as it comes, until it is whole, the bridge closes, the call's time is up or the game goes */
			TArray<uint8> Got, Buffer;
			Buffer.SetNumUninitialized(64 * 1024);
			bool bEnded = false, bHead = false;
			while (bSent && !bWhole && !bEnded && Going())
			{
				if (!Socket->Wait(ESocketWaitConditions::WaitForRead, FTimespan::FromMilliseconds(250)))
				{
					continue;
				}
				const int32 Before = Got.Num();
				int32 Read = 0;
				if (!Socket->Recv(Buffer.GetData(), Buffer.Num(), Read))
				{
					/* closed by the bridge (or gone): what came is all there is */
					bEnded = true;
				}
				else if (Read > 0)
				{
					Got.Append(Buffer.GetData(), Read);
				}
				/* (the bridge takes 2 MB a call; saves read back are at most 8 of 1 MB: 64 MB is past anything it answers) */
				if (Got.Num() > 64 * 1024 * 1024)
				{
					break;
				}
				bHead = bHead || ReadHead(Got, Before, Head);
				bWhole = bHead && Head.Status > 0 && ReadBody(Got, Head, bEnded, Text);
			}
		}
		Socket->Close();
		Sockets->DestroySocket(Socket);
		if (!bWhole)
		{
			return FPlayerTwoAnswer();
		}
		return AnswerOf(Head.Status, Text);
	}
}
