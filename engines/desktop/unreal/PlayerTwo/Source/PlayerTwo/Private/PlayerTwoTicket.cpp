// PlayerTwo for Unreal Engine: the launch ticket, checked offline (RS256 with PlayerTwo's public keys), the game's
// protection, and protected mode's "Open PlayerTwo to play".

#include "PlayerTwoSubsystem.h"
#include "PlayerTwoPrivate.h"
#include "PlayerTwoSettings.h"
#include "Brushes/SlateColorBrush.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "GenericPlatform/GenericPlatformHttp.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "HAL/PlatformTime.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Misc/DateTime.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Text/STextBlock.h"

#if PLAYERTWO_WITH_OPENSSL
/* (as the engine's own modules include OpenSSL: its UI type renamed out of the way, Windows' types allowed) */
#if PLATFORM_WINDOWS
#include "Windows/AllowWindowsPlatformTypes.h"
#endif
THIRD_PARTY_INCLUDES_START
#define UI UI_ST
#include <openssl/bio.h>
#include <openssl/evp.h>
#include <openssl/pem.h>
#undef UI
THIRD_PARTY_INCLUDES_END
#if PLATFORM_WINDOWS
#include "Windows/HideWindowsPlatformTypes.h"
#endif
#endif

namespace PlayerTwoPrivate
{
	/**
	 * PlayerTwo's public keys for launch tickets, built into the game so a ticket can be checked with no network at all
	 * (key id 8Tng8H4HH8tI-YDm, the production key since 2026-10-21; the same as PlayerTwo.cs's ProductionKeys and
	 * player_two.gd's PRODUCTION_KEYS). Keys published at <Site>/.well-known/p2-keys.json are fetched and kept beside
	 * these, so a new key needs no new build. When the key changes, add the new key's "pem" here (README.md).
	 */
	static const TCHAR* const ProductionKeys[] = {
		TEXT("-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3Kys4FEyl6+ezUd7U4uJ\nzfpqk7b8Dj7bZ6Eh79BqcK2UG1HKZOzRaOKUqn2ToydEhsOjfrveOtGHKxD0c5X5\nsAV80aFhxLS1hZL1E2zx8LYAAXtr6q6dertKd5DITuxbDSBVGHv8Ckm8qgayjdrE\nsl2/LbSWqpYfeC0lNuqV9uUUTwDISeI4v+gVofw3SeBsm9Hp4/1Oe3uQGCTsU2a/\nef025xeMBemJXMqb2yDaW35bVD+xJXr9+UJ+p6ZrO7znnqExQ72VWFOYol8SXT/o\nBvhlixdcdh0CgIQwKPlZPVR8kmLITz4lLsDk+9CDaEX1+Nz+DctrQCFsqBn2RDJn\ncQIDAQAB\n-----END PUBLIC KEY-----"),
	};

	struct FPlayerTwoKey
	{
		FString Kid;
		FString Pem;
	};

	/** Where the plugin keeps what it learned: the published key set, and the game's protection as last seen. */
	static FString KeptFile(const TCHAR* Name)
	{
		return FPaths::ProjectSavedDir() / TEXT("PlayerTwo") / Name;
	}
	static void KeepFile(const TCHAR* Name, const FString& Text)
	{
		const FString Path = KeptFile(Name);
		IFileManager::Get().MakeDirectory(*FPaths::GetPath(Path), true);
		FFileHelper::SaveStringToFile(Text, *Path, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
	}

	/** A published key set: each key's kid and PEM (PlayerTwo publishes both beside the JWK). */
	static TArray<FPlayerTwoKey> ParseKeySet(const FString& Json)
	{
		TArray<FPlayerTwoKey> Keys;
		TSharedPtr<FJsonObject> Set;
		const TSharedRef<TJsonReader<TCHAR>> Reader = TJsonReaderFactory<TCHAR>::Create(Json);
		if (!FJsonSerializer::Deserialize(Reader, Set) || !Set.IsValid())
		{
			return Keys;
		}
		const TArray<TSharedPtr<FJsonValue>>* List = nullptr;
		if (!Set->TryGetArrayField(TEXT("keys"), List) || !List)
		{
			return Keys;
		}
		for (const TSharedPtr<FJsonValue>& Value : *List)
		{
			const TSharedPtr<FJsonObject>* Key = nullptr;
			FPlayerTwoKey K;
			if (Value.IsValid() && Value->TryGetObject(Key) && Key && Key->IsValid() && (*Key)->TryGetStringField(TEXT("pem"), K.Pem))
			{
				(*Key)->TryGetStringField(TEXT("kid"), K.Kid);
				Keys.Add(K);
			}
		}
		return Keys;
	}

	/** The keys built in, and those kept from the published set. */
	static TArray<FPlayerTwoKey> KnownKeys()
	{
		TArray<FPlayerTwoKey> Keys;
		for (const TCHAR* Pem : ProductionKeys)
		{
			const FString Text(Pem);
			if (!Text.Contains(TEXT("PASTE_")))
			{
				FPlayerTwoKey K;
				K.Pem = Text;
				Keys.Add(K);
			}
		}
		FString Kept;
		if (FFileHelper::LoadFileToString(Kept, *KeptFile(TEXT("p2-keys.json"))))
		{
			Keys.Append(ParseKeySet(Kept));
		}
		return Keys;
	}

	/** Whether this PEM's key signed Data: RSASSA-PKCS1-v1_5 with SHA-256 (RS256), with the engine's OpenSSL. */
	static bool SignedWith(const FString& Pem, const TArray<uint8>& Data, const TArray<uint8>& Signature)
	{
#if PLAYERTWO_WITH_OPENSSL
		const FTCHARToUTF8 PemUtf8(*Pem);
		BIO* Bio = BIO_new_mem_buf(PemUtf8.Get(), PemUtf8.Length());
		if (!Bio)
		{
			return false;
		}
		EVP_PKEY* Key = PEM_read_bio_PUBKEY(Bio, nullptr, nullptr, nullptr);
		BIO_free(Bio);
		if (!Key)
		{
			return false;
		}
		bool bSigned = false;
		EVP_MD_CTX* Context = EVP_MD_CTX_new();
		if (Context)
		{
			bSigned = EVP_DigestVerifyInit(Context, nullptr, EVP_sha256(), nullptr, Key) == 1
				&& EVP_DigestVerifyUpdate(Context, Data.GetData(), (size_t)Data.Num()) == 1
				&& EVP_DigestVerifyFinal(Context, Signature.GetData(), (size_t)Signature.Num()) == 1;
			EVP_MD_CTX_free(Context);
		}
		EVP_PKEY_free(Key);
		return bSigned;
#else
		return false;
#endif
	}

	/** Whether one of these keys signed Data: the key the ticket names first, then the others. */
	static bool SignedByAny(const TArray<FPlayerTwoKey>& Keys, const TArray<uint8>& Data, const TArray<uint8>& Signature, const FString& Kid)
	{
		for (int32 Pass = 0; Pass < 2; ++Pass)
		{
			for (const FPlayerTwoKey& K : Keys)
			{
				const bool bNamed = !Kid.IsEmpty() && K.Kid == Kid;
				if ((Pass == 0) == bNamed && SignedWith(K.Pem, Data, Signature))
				{
					return true;
				}
			}
		}
		return false;
	}

	/** A GET to PlayerTwo's own site (keys, protection), through the engine's HTTP; answered on the game thread. */
	static void GetFromSite(const FString& Url, float Seconds, TFunction<void(int32, const FString&)> Done)
	{
		const TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
		Request->SetURL(Url);
		Request->SetVerb(TEXT("GET"));
		Request->SetTimeout(Seconds);
		Request->OnProcessRequestComplete().BindLambda([Done](FHttpRequestPtr, FHttpResponsePtr Response, bool bConnected)
		{
			const bool bGot = bConnected && Response.IsValid();
			Done(bGot ? Response->GetResponseCode() : 0, bGot ? Response->GetContentAsString() : FString());
		});
		Request->ProcessRequest();
	}

	/** What a ticket says, read and checked against this game and this computer (its signature checked before). */
	static FPlayerTwoTicket TicketOf(const TSharedPtr<FJsonObject>& Claims, const FString& Game, const FString& Device)
	{
		FPlayerTwoTicket T;
		if (!Claims.IsValid())
		{
			return T;
		}
		FString Iss, G, D, K;
		double Exp = 0.0;
		Claims->TryGetStringField(TEXT("iss"), Iss);
		Claims->TryGetStringField(TEXT("g"), G);
		Claims->TryGetStringField(TEXT("d"), D);
		Claims->TryGetStringField(TEXT("k"), K);
		Claims->TryGetNumberField(TEXT("exp"), Exp);
		/* what it says: PlayerTwo's, this game, this computer, still good, and a launch ticket (a license never is) */
		if (Iss != TEXT("playertwo.lol") || G != Game || Device.IsEmpty() || D != Device)
		{
			return T;
		}
		if (K != TEXT("full") && K != TEXT("demo") && K != TEXT("test"))
		{
			return T;
		}
		if ((int64)Exp <= FDateTime::UtcNow().ToUnixTimestamp())
		{
			return T;
		}
		T.bValid = true;
		Claims->TryGetStringField(TEXT("sub"), T.Player);
		Claims->TryGetStringField(TEXT("h"), T.Handle);
		Claims->TryGetStringField(TEXT("b"), T.Build);
		T.Game = G;
		T.Device = D;
		T.Kind = K;
		T.Expires = FDateTime::FromUnixTimestamp((int64)Exp);
		return T;
	}

	static bool IsProtectionLevel(const FString& Level)
	{
		return Level == TEXT("none") || Level == TEXT("launcher") || Level == TEXT("ticket");
	}

	template <typename T>
	static TFuture<T> ReadyFuture(const T& Value)
	{
		TPromise<T> Promise;
		TFuture<T> Future = Promise.GetFuture();
		Promise.SetValue(Value);
		return Future;
	}
}

/* ---------- the launch ticket ---------- */

TFuture<FPlayerTwoTicket> UPlayerTwoSubsystem::VerifyTicket()
{
	using namespace PlayerTwoPrivate;
	const FString Jwt = GetTicketJwt();
	TArray<FString> Parts;
	Jwt.ParseIntoArray(Parts, TEXT("."), false);
	if (Parts.Num() != 3)
	{
		return ReadyFuture(FPlayerTwoTicket());
	}
	TArray<uint8> HeadBytes, ClaimBytes, Signature;
	if (!FromBase64Url(Parts[0], HeadBytes) || !FromBase64Url(Parts[1], ClaimBytes) || !FromBase64Url(Parts[2], Signature))
	{
		return ReadyFuture(FPlayerTwoTicket());
	}
	TSharedPtr<FJsonObject> Head, Claims;
	const TSharedRef<TJsonReader<TCHAR>> HeadReader = TJsonReaderFactory<TCHAR>::Create(FromUtf8(HeadBytes.GetData(), HeadBytes.Num()));
	const TSharedRef<TJsonReader<TCHAR>> ClaimReader = TJsonReaderFactory<TCHAR>::Create(FromUtf8(ClaimBytes.GetData(), ClaimBytes.Num()));
	FString Alg, Kid;
	if (!FJsonSerializer::Deserialize(HeadReader, Head) || !Head.IsValid() || !FJsonSerializer::Deserialize(ClaimReader, Claims) || !Claims.IsValid()
		|| !Head->TryGetStringField(TEXT("alg"), Alg) || Alg != TEXT("RS256"))
	{
		return ReadyFuture(FPlayerTwoTicket());
	}
	Head->TryGetStringField(TEXT("kid"), Kid);

	/* the signature is over the ASCII of header.claims, as they appear in the token */
	const FString SignedText = Parts[0] + TEXT(".") + Parts[1];
	const FTCHARToUTF8 SignedUtf8(*SignedText);
	TArray<uint8> Signed;
	Signed.Append(reinterpret_cast<const uint8*>(SignedUtf8.Get()), SignedUtf8.Length());

	const FString Game = GetGame(), Device = GetDevice();
	const TArray<FPlayerTwoKey> Keys = KnownKeys();
	if (SignedByAny(Keys, Signed, Signature, Kid))
	{
		return ReadyFuture(TicketOf(Claims, Game, Device));
	}
	/* a key it names that isn't known yet is fetched (once a run) from PlayerTwo's published set, at the site the game
	   names itself (never one the environment names). A check made while it comes waits for it too. */
	const bool bKnown = !Kid.IsEmpty() && Keys.ContainsByPredicate([&Kid](const FPlayerTwoKey& K) { return K.Kid == Kid; });
	if (bKnown || (bFetchedKeys && !bFetchingKeys))
	{
		return ReadyFuture(FPlayerTwoTicket());
	}
	const TSharedRef<TPlayerTwoPromise<FPlayerTwoTicket>, ESPMode::ThreadSafe> Promise = MakeShared<TPlayerTwoPromise<FPlayerTwoTicket>, ESPMode::ThreadSafe>(FPlayerTwoTicket());
	TFuture<FPlayerTwoTicket> Future = Promise->GetFuture();
	AfterKeys.Add([Promise, Signed, Signature, Kid, Claims, Game, Device]()
	{
		Promise->Keep(SignedByAny(KnownKeys(), Signed, Signature, Kid) ? TicketOf(Claims, Game, Device) : FPlayerTwoTicket());
	});
	if (bFetchingKeys)
	{
		return Future;
	}
	bFetchedKeys = true;
	bFetchingKeys = true;
	const TWeakObjectPtr<UPlayerTwoSubsystem> Weak(this);
	const FString Site = GetDefault<UPlayerTwoSettings>()->Site;
	GetFromSite(Site + TEXT("/.well-known/p2-keys.json"), 5.f, [Weak](int32 Status, const FString& Text)
	{
		if (Status == 200 && ParseKeySet(Text).Num() > 0)
		{
			KeepFile(TEXT("p2-keys.json"), Text);
		}
		UPlayerTwoSubsystem* Self = Weak.Get();
		if (!Self)
		{
			return;
		}
		Self->bFetchingKeys = false;
		TArray<TFunction<void()>> Waiting = MoveTemp(Self->AfterKeys);
		Self->AfterKeys.Reset();
		for (const TFunction<void()>& Check : Waiting)
		{
			Check();
		}
	});
	return Future;
}

TFuture<FString> UPlayerTwoSubsystem::Protection()
{
	using namespace PlayerTwoPrivate;
	const TSharedRef<TPlayerTwoPromise<FString>, ESPMode::ThreadSafe> Promise = MakeShared<TPlayerTwoPromise<FString>, ESPMode::ThreadSafe>(FString());
	TFuture<FString> Future = Promise->GetFuture();
	const FString Url = GetDefault<UPlayerTwoSettings>()->Site + TEXT("/api/v1/games/") + FGenericPlatformHttp::UrlEncode(GetGame()) + TEXT("/protection");
	GetFromSite(Url, 4.f, [Promise](int32 Status, const FString& Text)
	{
		FString Level;
		if (Status == 200)
		{
			TSharedPtr<FJsonObject> Said;
			const TSharedRef<TJsonReader<TCHAR>> Reader = TJsonReaderFactory<TCHAR>::Create(Text);
			if (FJsonSerializer::Deserialize(Reader, Said) && Said.IsValid())
			{
				Said->TryGetStringField(TEXT("protection"), Level);
			}
		}
		if (IsProtectionLevel(Level))
		{
			KeepFile(TEXT("p2-protection.txt"), Level);
			Promise->Keep(Level);
			return;
		}
		/* PlayerTwo can't be asked: as last seen */
		FString Kept;
		if (FFileHelper::LoadFileToString(Kept, *KeptFile(TEXT("p2-protection.txt"))))
		{
			Kept.TrimStartAndEndInline();
		}
		Promise->Keep(IsProtectionLevel(Kept) ? Kept : FString());
	});
	return Future;
}

TFuture<bool> UPlayerTwoSubsystem::RequireTicket(bool bDemo)
{
	const TSharedRef<TPlayerTwoPromise<bool>, ESPMode::ThreadSafe> Promise = MakeShared<TPlayerTwoPromise<bool>, ESPMode::ThreadSafe>(false);
	TFuture<bool> Future = Promise->GetFuture();
	const TWeakObjectPtr<UPlayerTwoSubsystem> Weak(this);
	VerifyTicket().Next([Weak, Promise, bDemo](FPlayerTwoTicket Ticket)
	{
		if (Ticket.bValid && (bDemo || Ticket.Kind != TEXT("demo")))
		{
			Promise->Keep(true);
			return;
		}
		/* (not answered on the game thread only as the game goes: nothing more to do then) */
		UPlayerTwoSubsystem* Self = IsInGameThread() ? Weak.Get() : nullptr;
		if (!Self)
		{
			Promise->Keep(false);
			return;
		}
		/* no valid ticket: DRM-free and launcher-gated games start all the same, so switching the game to either on
		   PlayerTwo turns protected mode off without a new build */
		Self->Protection().Next([Weak, Promise](FString Level)
		{
			if (Level == TEXT("none") || Level == TEXT("launcher"))
			{
				Promise->Keep(true);
				return;
			}
			if (UPlayerTwoSubsystem* Still = IsInGameThread() ? Weak.Get() : nullptr)
			{
				Still->Refuse();
			}
			Promise->Keep(false);
		});
	});
	return Future;
}

/* ---------- "Open PlayerTwo to play" ---------- */

void UPlayerTwoSubsystem::Refuse()
{
	if (bRefusing)
	{
		return;
	}
	bRefusing = true;
	UE_LOG(LogPlayerTwo, Warning, TEXT("No valid launch ticket, and the game is set to \"Ticket required\" on PlayerTwo: quitting."));
	const double Until = FPlatformTime::Seconds() + 6.0;
	const TWeakObjectPtr<UPlayerTwoSubsystem> Weak(this);
	/* the screen as soon as there is a viewport to put it on, then the quit, six seconds on. Played in the editor, the
	   screen stays and the editor stays open (as Unity's editor ignores a quit): stop playing to go on */
	RefusalTicker = FTSTicker::GetCoreTicker().AddTicker(FTickerDelegate::CreateLambda([Weak, Until](float)
	{
		UPlayerTwoSubsystem* Self = Weak.Get();
		if (Self && !Self->RefusalScreen.IsValid() && GEngine && GEngine->GameViewport)
		{
			Self->ShowRefusalScreen();
		}
		if (FPlatformTime::Seconds() < Until)
		{
			return true;
		}
		if (GIsEditor)
		{
			UE_LOG(LogPlayerTwo, Warning, TEXT("A game would quit here (protected mode); in the editor it goes on. Give it a ticket, or set Ticket required off, to play."));
			return false;
		}
		FPlatformMisc::RequestExit(false);
		return false;
	}), 0.f);
}

void UPlayerTwoSubsystem::ShowRefusalScreen()
{
	/* (kept for the whole run: the screen may be drawn once more as the game goes, after this subsystem) */
	static const FSlateColorBrush Black(FLinearColor::Black);
	TSharedRef<SWidget> Screen = SNew(SBorder)
		.BorderImage(&Black)
		.HAlign(HAlign_Center)
		.VAlign(VAlign_Center)
		[
			SNew(STextBlock)
			.Text(FText::FromString(TEXT("Open PlayerTwo to play")))
			.Font(FCoreStyle::GetDefaultFontStyle("Regular", 28))
			.ColorAndOpacity(FLinearColor::White)
		];
	RefusalScreen = Screen;
	GEngine->GameViewport->AddViewportWidgetContent(Screen, 10000);
}
