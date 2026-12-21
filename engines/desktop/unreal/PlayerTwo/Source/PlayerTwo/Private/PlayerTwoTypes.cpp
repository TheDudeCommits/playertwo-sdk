// PlayerTwo for Unreal Engine: reading an answer, and the small helpers the plugin's files share.

#include "PlayerTwoTypes.h"
#include "PlayerTwoPrivate.h"
#include "Misc/Base64.h"
#include "Misc/FileHelper.h"
#include "Policies/CondensedJsonPrintPolicy.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

/* ---------- an answer ---------- */

FPlayerTwoAnswer PlayerTwoPrivate::AnswerOf(int32 Status, const FString& Text)
{
	FPlayerTwoAnswer A;
	A.bAnswered = Status > 0;
	A.Status = Status;
	A.bOk = Status >= 200 && Status < 300;
	A.Json = Text;
	TSharedPtr<FJsonObject> Read;
	const TSharedRef<TJsonReader<TCHAR>> Reader = TJsonReaderFactory<TCHAR>::Create(Text);
	if (FJsonSerializer::Deserialize(Reader, Read) && Read.IsValid())
	{
		A.Object = Read;
		/* a refusal is PlayerTwo's own: { error, code }; offline, a read says "offline": true and a write "queued": true */
		Read->TryGetStringField(TEXT("code"), A.Code);
		Read->TryGetStringField(TEXT("error"), A.Error);
		bool bFlag = false;
		A.bOffline = (Read->TryGetBoolField(TEXT("offline"), bFlag) && bFlag) || A.Code == TEXT("offline");
		bFlag = false;
		A.bQueued = Read->TryGetBoolField(TEXT("queued"), bFlag) && bFlag;
	}
	return A;
}

TSharedPtr<FJsonValue> FPlayerTwoAnswer::Find(const FString& Path) const
{
	TSharedPtr<FJsonValue> At = Value;
	if (!At.IsValid() && Object.IsValid())
	{
		At = MakeShared<FJsonValueObject>(Object);
	}
	if (!At.IsValid() && !Json.IsEmpty())
	{
		TSharedPtr<FJsonObject> Read;
		const TSharedRef<TJsonReader<TCHAR>> Reader = TJsonReaderFactory<TCHAR>::Create(Json);
		if (FJsonSerializer::Deserialize(Reader, Read) && Read.IsValid())
		{
			At = MakeShared<FJsonValueObject>(Read);
		}
	}
	if (!At.IsValid())
	{
		return nullptr;
	}
	TArray<FString> Steps;
	Path.ParseIntoArray(Steps, TEXT("."), true);
	for (const FString& Step : Steps)
	{
		if (!At.IsValid())
		{
			return nullptr;
		}
		if (At->Type == EJson::Object)
		{
			const TSharedPtr<FJsonObject> O = At->AsObject();
			At = O.IsValid() ? O->TryGetField(Step) : TSharedPtr<FJsonValue>();
		}
		else if (At->Type == EJson::Array)
		{
			bool bDigits = Step.Len() > 0;
			for (int32 i = 0; i < Step.Len(); ++i)
			{
				bDigits = bDigits && FChar::IsDigit(Step[i]);
			}
			const TArray<TSharedPtr<FJsonValue>>& List = At->AsArray();
			const int32 Place = bDigits ? FCString::Atoi(*Step) : INDEX_NONE;
			At = List.IsValidIndex(Place) ? List[Place] : TSharedPtr<FJsonValue>();
		}
		else
		{
			return nullptr;
		}
	}
	return At;
}

FString FPlayerTwoAnswer::GetString(const FString& Path) const
{
	const TSharedPtr<FJsonValue> V = Find(Path);
	FString Out;
	if (V.IsValid() && V->Type != EJson::Object && V->Type != EJson::Array && V->Type != EJson::Null)
	{
		V->TryGetString(Out);
	}
	return Out;
}

double FPlayerTwoAnswer::GetNumber(const FString& Path) const
{
	const TSharedPtr<FJsonValue> V = Find(Path);
	double Out = 0.0;
	if (V.IsValid() && V->Type == EJson::Number)
	{
		V->TryGetNumber(Out);
	}
	return Out;
}

bool FPlayerTwoAnswer::GetBool(const FString& Path) const
{
	const TSharedPtr<FJsonValue> V = Find(Path);
	bool bOut = false;
	if (V.IsValid() && V->Type == EJson::Boolean)
	{
		V->TryGetBool(bOut);
	}
	return bOut;
}

FString FPlayerTwoAnswer::GetJson(const FString& Path) const
{
	return PlayerTwoPrivate::JsonText(Find(Path));
}

int32 FPlayerTwoAnswer::GetCount(const FString& Path) const
{
	const TSharedPtr<FJsonValue> V = Find(Path);
	return V.IsValid() && V->Type == EJson::Array ? V->AsArray().Num() : 0;
}

bool FPlayerTwoAnswer::IsBought() const
{
	return bOk && GetBool(TEXT("ok"));
}

bool FPlayerTwoAnswer::IsCancelled() const
{
	return bOk && !GetBool(TEXT("ok")) && GetString(TEXT("reason")) == TEXT("cancelled");
}

TArray<uint8> FPlayerTwoAnswer::GetSaveBytes() const
{
	TArray<uint8> Bytes;
	const FString Data = GetString(TEXT("data"));
	if (Data.IsEmpty() || !FBase64::Decode(Data, Bytes))
	{
		Bytes.Reset();
	}
	return Bytes;
}

FString FPlayerTwoAnswer::GetSaveText() const
{
	const TArray<uint8> Bytes = GetSaveBytes();
	return PlayerTwoPrivate::FromUtf8(Bytes.GetData(), Bytes.Num());
}

/* ---------- small helpers ---------- */

FString PlayerTwoPrivate::JsonText(const TSharedPtr<FJsonValue>& Value)
{
	if (!Value.IsValid())
	{
		return FString();
	}
	FString Out;
	if (Value->Type == EJson::Object || Value->Type == EJson::Array)
	{
		const TSharedRef<TJsonWriter<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>> Writer = TJsonWriterFactory<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>::Create(&Out);
		if (Value->Type == EJson::Object)
		{
			const TSharedPtr<FJsonObject> O = Value->AsObject();
			if (O.IsValid())
			{
				FJsonSerializer::Serialize(O.ToSharedRef(), Writer);
			}
		}
		else
		{
			FJsonSerializer::Serialize(Value->AsArray(), Writer);
		}
		return Out;
	}
	if (Value->Type == EJson::Null)
	{
		return TEXT("null");
	}
	if (Value->Type == EJson::Boolean)
	{
		return Value->AsBool() ? TEXT("true") : TEXT("false");
	}
	if (Value->Type == EJson::String)
	{
		/* (a string as JSON: quoted, through the writer's own escaping) */
		TArray<TSharedPtr<FJsonValue>> One;
		One.Add(Value);
		const TSharedRef<TJsonWriter<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>> Writer = TJsonWriterFactory<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>::Create(&Out);
		FJsonSerializer::Serialize(One, Writer);
		return Out.Len() >= 2 ? Out.Mid(1, Out.Len() - 2) : Out;
	}
	Value->TryGetString(Out);
	return Out;
}

bool PlayerTwoPrivate::FromBase64Url(const FString& In, TArray<uint8>& Out)
{
	FString S = In.Replace(TEXT("-"), TEXT("+")).Replace(TEXT("_"), TEXT("/"));
	while (S.Len() % 4 != 0)
	{
		S += TEXT("=");
	}
	return FBase64::Decode(S, Out);
}

FString PlayerTwoPrivate::FromUtf8(const uint8* Data, int32 Num)
{
	if (!Data || Num <= 0)
	{
		return FString();
	}
	/* (FFileHelper's own UTF-8 reading: the same in every engine version, whatever its string conversions take) */
	FString Text;
	FFileHelper::BufferToString(Text, Data, Num);
	return Text;
}
