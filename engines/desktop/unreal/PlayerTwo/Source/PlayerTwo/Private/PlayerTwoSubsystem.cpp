// PlayerTwo for Unreal Engine: the environment, and every call of the app's bridge (PlayerTwoSubsystem.h).

#include "PlayerTwoSubsystem.h"
#include "PlayerTwoPrivate.h"
#include "PlayerTwoSettings.h"
#include "Async/Async.h"
#include "Containers/StringConv.h"
#include "HAL/PlatformMisc.h"
#include "Misc/Base64.h"
#include "Policies/CondensedJsonPrintPolicy.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

namespace PlayerTwoPrivate
{
	/* (named apart from every other file's, for a unity build) */
	static FString EnvVar(const TCHAR* Name)
	{
		return FPlatformMisc::GetEnvironmentVariable(Name).TrimStartAndEnd();
	}
	static TSharedPtr<FJsonValue> JsonString(const FString& S)
	{
		return TSharedPtr<FJsonValue>(MakeShared<FJsonValueString>(S));
	}
	static TSharedPtr<FJsonValue> JsonNumber(double N)
	{
		return TSharedPtr<FJsonValue>(MakeShared<FJsonValueNumber>(N));
	}
	static TSharedPtr<FJsonValue> JsonNull()
	{
		return TSharedPtr<FJsonValue>(MakeShared<FJsonValueNull>());
	}
	static TSharedPtr<FJsonValue> JsonObjectOf(const TSharedRef<FJsonObject>& O)
	{
		return TSharedPtr<FJsonValue>(MakeShared<FJsonValueObject>(O));
	}
	static TSharedPtr<FJsonValue> JsonListOf(const TArray<TSharedPtr<FJsonValue>>& List)
	{
		return TSharedPtr<FJsonValue>(MakeShared<FJsonValueArray>(List));
	}
	/** A future already answered. */
	static TFuture<FPlayerTwoAnswer> AnsweredAlready(const FPlayerTwoAnswer& A)
	{
		TPromise<FPlayerTwoAnswer> Promise;
		TFuture<FPlayerTwoAnswer> Future = Promise.GetFuture();
		Promise.SetValue(A);
		return Future;
	}
}

void UPlayerTwoSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	Stop = MakeShared<FPlayerTwoStop, ESPMode::ThreadSafe>();
	if (InApp())
	{
		UE_LOG(LogPlayerTwo, Log, TEXT("Started by the PlayerTwo app, as %s."), *GetGame());
	}
}

void UPlayerTwoSubsystem::Deinitialize()
{
	/* calls still waiting on the bridge end; their answers say not answered */
	if (Stop.IsValid())
	{
		Stop->bStop.store(true);
	}
	if (RefusalTicker.IsValid())
	{
		FTSTicker::GetCoreTicker().RemoveTicker(RefusalTicker);
		RefusalTicker.Reset();
	}
	Super::Deinitialize();
}

bool UPlayerTwoSubsystem::WaitsOnPlayer(const FString& Method)
{
	return Method == TEXT("store.buy") || Method == TEXT("store.pay") || Method == TEXT("store.open");
}

FString UPlayerTwoSubsystem::GetGame() const
{
	return GetDefault<UPlayerTwoSettings>()->Game;
}

bool UPlayerTwoSubsystem::InApp() const
{
	return !GetBridge().IsEmpty();
}

FString UPlayerTwoSubsystem::GetBridge() const
{
	return PlayerTwoPrivate::EnvVar(TEXT("P2_BRIDGE"));
}

FString UPlayerTwoSubsystem::GetTicketJwt() const
{
	return PlayerTwoPrivate::EnvVar(TEXT("P2_TICKET"));
}

FString UPlayerTwoSubsystem::GetDevice() const
{
	return PlayerTwoPrivate::EnvVar(TEXT("P2_DEVICE"));
}

/* ---------- the bridge ---------- */

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Call(const FString& Method, const TArray<TSharedPtr<FJsonValue>>& Args)
{
	const FString Bridge = GetBridge();
	if (Bridge.IsEmpty())
	{
		return PlayerTwoPrivate::AnsweredAlready(FPlayerTwoAnswer());
	}
	const TSharedRef<FJsonObject> Ask = MakeShared<FJsonObject>();
	Ask->SetStringField(TEXT("method"), Method);
	Ask->SetArrayField(TEXT("args"), Args);
	FString Body;
	const TSharedRef<TJsonWriter<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>> Writer = TJsonWriterFactory<TCHAR, TCondensedJsonPrintPolicy<TCHAR>>::Create(&Body);
	FJsonSerializer::Serialize(Ask, Writer);

	/* off the game thread, on a thread of its own (not the engine's pool: a call can wait 20 seconds on an app that
	   doesn't answer, and a sale 16 minutes on the player, which would hold up the engine's own work). Its answer is
	   handed to the game thread. */
	const double Seconds = WaitsOnPlayer(Method) ? SheetSeconds : CallSeconds;
	if (!Stop.IsValid())
	{
		Stop = MakeShared<FPlayerTwoStop, ESPMode::ThreadSafe>();
	}
	const TSharedPtr<FPlayerTwoStop, ESPMode::ThreadSafe> Going = Stop;
	const TSharedRef<TPlayerTwoPromise<FPlayerTwoAnswer>, ESPMode::ThreadSafe> Promise = MakeShared<TPlayerTwoPromise<FPlayerTwoAnswer>, ESPMode::ThreadSafe>(FPlayerTwoAnswer());
	TFuture<FPlayerTwoAnswer> Future = Promise->GetFuture();
	(void)Async(EAsyncExecution::Thread, [Bridge, Body, Seconds, Going, Promise]()
	{
		const FPlayerTwoAnswer Answer = PlayerTwoPrivate::PostToBridge(Bridge, Body, Seconds, *Going);
		AsyncTask(ENamedThreads::GameThread, [Promise, Answer]()
		{
			Promise->Keep(Answer);
		});
	});
	return Future;
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Me()
{
	return Call(TEXT("me"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::SetPresence(const FString& Line)
{
	return Call(TEXT("presence.set"), { Line.IsEmpty() ? PlayerTwoPrivate::JsonNull() : PlayerTwoPrivate::JsonString(Line) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Trophies()
{
	return Call(TEXT("trophies.list"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::UnlockTrophy(const FString& Key)
{
	return Call(TEXT("trophies.unlock"), { PlayerTwoPrivate::JsonString(Key) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Stats()
{
	return Call(TEXT("stats.get"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::SetStat(const FString& Key, int64 Value)
{
	return Call(TEXT("stats.set"), { PlayerTwoPrivate::JsonString(Key), PlayerTwoPrivate::JsonNumber((double)Value) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::AddStat(const FString& Key, int64 By)
{
	return Call(TEXT("stats.add"), { PlayerTwoPrivate::JsonString(Key), PlayerTwoPrivate::JsonNumber((double)By) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::SubmitScore(const FString& Board, int64 Value)
{
	return Call(TEXT("scores.submit"), { PlayerTwoPrivate::JsonString(Board), PlayerTwoPrivate::JsonNumber((double)Value) });
}

/* what a score is split by, on an object of options; nothing for none */
static void SetTags(const TSharedRef<FJsonObject>& O, const TMap<FString, FString>& Tags)
{
	if (Tags.Num() > 0)
	{
		const TSharedRef<FJsonObject> T = MakeShared<FJsonObject>();
		for (const TPair<FString, FString>& Tag : Tags)
		{
			T->SetStringField(Tag.Key, Tag.Value);
		}
		O->SetObjectField(TEXT("tags"), T);
	}
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::SubmitScoreWith(const FString& Board, int64 Value, const TMap<FString, double>& Stats, const TMap<FString, FString>& Tags)
{
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	if (Stats.Num() > 0)
	{
		const TSharedRef<FJsonObject> S = MakeShared<FJsonObject>();
		for (const TPair<FString, double>& Stat : Stats)
		{
			S->SetNumberField(Stat.Key, Stat.Value);
		}
		O->SetObjectField(TEXT("stats"), S);
	}
	SetTags(O, Tags);
	return Call(TEXT("scores.submit"), { PlayerTwoPrivate::JsonString(Board), PlayerTwoPrivate::JsonNumber((double)Value), PlayerTwoPrivate::JsonObjectOf(O) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::ScoreRuns(const FString& Board, int32 Limit, const TMap<FString, FString>& Tags)
{
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	if (Limit > 0)
	{
		O->SetNumberField(TEXT("limit"), (double)Limit);
	}
	SetTags(O, Tags);
	return Call(TEXT("scores.runs"), { PlayerTwoPrivate::JsonString(Board), PlayerTwoPrivate::JsonObjectOf(O) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Scores(const FString& Board, const FString& Around, bool bFriends, int32 Limit, const TMap<FString, FString>& Tags)
{
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	O->SetBoolField(TEXT("friends"), bFriends);
	O->SetNumberField(TEXT("limit"), (double)Limit);
	if (!Around.IsEmpty())
	{
		O->SetStringField(TEXT("around"), Around);
	}
	SetTags(O, Tags);
	return Call(TEXT("scores.list"), { PlayerTwoPrivate::JsonString(Board), PlayerTwoPrivate::JsonObjectOf(O) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Saves()
{
	return Call(TEXT("saves.list"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::LoadSave(const FString& Slot)
{
	return Call(TEXT("saves.get"), { PlayerTwoPrivate::JsonString(Slot) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::PutSave(const FString& Slot, const FString& Text, int32 Version)
{
	/* the text as UTF-8, which is what the other engines and the web keep */
	const FTCHARToUTF8 Utf8(*Text);
	TArray<uint8> Bytes;
	Bytes.Append(reinterpret_cast<const uint8*>(Utf8.Get()), Utf8.Length());
	return PutSaveBytes(Slot, Bytes, Version);
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::PutSaveBytes(const FString& Slot, const TArray<uint8>& Bytes, int32 Version)
{
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	if (Version >= 0)
	{
		O->SetNumberField(TEXT("version"), (double)Version);
	}
	return Call(TEXT("saves.put"), { PlayerTwoPrivate::JsonString(Slot), PlayerTwoPrivate::JsonString(FBase64::Encode(Bytes)), PlayerTwoPrivate::JsonObjectOf(O) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::DeleteSave(const FString& Slot)
{
	return Call(TEXT("saves.delete"), { PlayerTwoPrivate::JsonString(Slot) });
}

/* ---------- selling in the game ---------- */

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Store(bool bComing)
{
	if (!bComing)
	{
		return Call(TEXT("store.list"));
	}
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	O->SetBoolField(TEXT("coming"), true);
	return Call(TEXT("store.list"), { PlayerTwoPrivate::JsonObjectOf(O) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::StoreOwned()
{
	return Call(TEXT("store.owned"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::StoreAccess()
{
	return Call(TEXT("store.access"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::StoreDeal()
{
	return Call(TEXT("store.deal"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::StoreSold(const TArray<FString>& Refs)
{
	TArray<TSharedPtr<FJsonValue>> List;
	for (const FString& Ref : Refs)
	{
		List.Add(PlayerTwoPrivate::JsonString(Ref));
	}
	return Call(TEXT("store.sold"), { PlayerTwoPrivate::JsonListOf(List) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Addons()
{
	return Call(TEXT("addons.list"));
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::HasAddon(const FString& Key)
{
	return Call(TEXT("addons.has"), { PlayerTwoPrivate::JsonString(Key) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Buy(const FString& Key)
{
	return Call(TEXT("store.buy"), { PlayerTwoPrivate::JsonString(Key) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::Pay(const FString& ChargeId)
{
	return Call(TEXT("store.pay"), { PlayerTwoPrivate::JsonString(ChargeId) });
}

TFuture<FPlayerTwoAnswer> UPlayerTwoSubsystem::OpenStore(const FString& Kind, const FString& Key)
{
	const TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
	if (!Kind.IsEmpty())
	{
		O->SetStringField(TEXT("kind"), Kind);
	}
	if (!Key.IsEmpty())
	{
		O->SetStringField(TEXT("key"), Key);
	}
	return Call(TEXT("store.open"), { PlayerTwoPrivate::JsonObjectOf(O) });
}
