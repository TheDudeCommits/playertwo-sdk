// PlayerTwo for Unreal Engine: the Blueprint nodes (PlayerTwoBlueprint.h). Each node asks the game instance's
// UPlayerTwoSubsystem, so the bridge's method names live in one place (PlayerTwoSubsystem.cpp).

#include "PlayerTwoBlueprint.h"
#include "PlayerTwoPrivate.h"
#include "PlayerTwoSubsystem.h"
#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace PlayerTwoPrivate
{
	/** The PlayerTwo subsystem of the game this Blueprint runs in. */
	static UPlayerTwoSubsystem* SubsystemFor(UObject* WorldContextObject)
	{
		UWorld* World = GEngine && WorldContextObject ? GEngine->GetWorldFromContextObject(WorldContextObject, EGetWorldErrorMode::LogAndReturnNull) : nullptr;
		UGameInstance* Game = World ? World->GetGameInstance() : nullptr;
		return Game ? Game->GetSubsystem<UPlayerTwoSubsystem>() : nullptr;
	}

	/** A Blueprint's JSON list of arguments ("[\"first-light\", 3]"); empty for none. */
	static bool ArgsFromJson(const FString& Json, TArray<TSharedPtr<FJsonValue>>& Out)
	{
		Out.Reset();
		if (Json.TrimStartAndEnd().IsEmpty())
		{
			return true;
		}
		const TSharedRef<TJsonReader<TCHAR>> Reader = TJsonReaderFactory<TCHAR>::Create(Json);
		return FJsonSerializer::Deserialize(Reader, Out);
	}

	/** Each thing in a list, as an answer of its own (its JSON, readable with the Get nodes). */
	static TArray<FPlayerTwoAnswer> ListOf(const FPlayerTwoAnswer& Answer, const FString& Path)
	{
		TArray<FPlayerTwoAnswer> Out;
		const TSharedPtr<FJsonValue> List = Answer.Find(Path);
		if (!List.IsValid() || List->Type != EJson::Array)
		{
			return Out;
		}
		for (const TSharedPtr<FJsonValue>& Item : List->AsArray())
		{
			FPlayerTwoAnswer One;
			One.bAnswered = Answer.bAnswered;
			One.Status = Answer.Status;
			One.bOk = Answer.bOk;
			One.bOffline = Answer.bOffline;
			One.Json = JsonText(Item);
			One.Value = Item;
			if (Item.IsValid() && Item->Type == EJson::Object)
			{
				One.Object = Item->AsObject();
			}
			Out.Add(One);
		}
		return Out;
	}
}

/* ---------- PlayerTwo Call ---------- */

UPlayerTwoCall* UPlayerTwoCall::Make(UObject* WorldContextObject, TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> InAsk)
{
	UPlayerTwoCall* Node = NewObject<UPlayerTwoCall>();
	Node->Context = WorldContextObject;
	Node->Ask = MoveTemp(InAsk);
	Node->RegisterWithGameInstance(WorldContextObject);
	return Node;
}

void UPlayerTwoCall::Activate()
{
	UPlayerTwoSubsystem* PlayerTwo = PlayerTwoPrivate::SubsystemFor(Context.Get());
	if (!PlayerTwo || !Ask)
	{
		Finish(FPlayerTwoAnswer());
		return;
	}
	const TWeakObjectPtr<UPlayerTwoCall> Weak(this);
	/* (answered on the game thread: the subsystem hands every answer back there; anywhere else only as the game goes,
	   when there is nothing to fire) */
	Ask(*PlayerTwo).Next([Weak](FPlayerTwoAnswer Answer)
	{
		if (UPlayerTwoCall* Node = IsInGameThread() ? Weak.Get() : nullptr)
		{
			Node->Finish(Answer);
		}
	});
}

void UPlayerTwoCall::Finish(const FPlayerTwoAnswer& Answer)
{
	if (Answer.bOk)
	{
		Answered.Broadcast(Answer);
	}
	else
	{
		Refused.Broadcast(Answer);
	}
	SetReadyToDestroy();
}

UPlayerTwoCall* UPlayerTwoCall::CallBridge(UObject* WorldContextObject, const FString& Method, const FString& ArgsJson)
{
	TArray<TSharedPtr<FJsonValue>> Args;
	if (!PlayerTwoPrivate::ArgsFromJson(ArgsJson, Args))
	{
		UE_LOG(LogPlayerTwo, Warning, TEXT("PlayerTwo Call %s: its arguments aren't a JSON list."), *Method);
		return Make(WorldContextObject, nullptr);
	}
	return Make(WorldContextObject, [Method, Args](UPlayerTwoSubsystem& P) { return P.Call(Method, Args); });
}

UPlayerTwoCall* UPlayerTwoCall::Me(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.Me(); });
}

UPlayerTwoCall* UPlayerTwoCall::SetPresence(UObject* WorldContextObject, const FString& Line)
{
	return Make(WorldContextObject, [Line](UPlayerTwoSubsystem& P) { return P.SetPresence(Line); });
}

UPlayerTwoCall* UPlayerTwoCall::Trophies(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.Trophies(); });
}

UPlayerTwoCall* UPlayerTwoCall::UnlockTrophy(UObject* WorldContextObject, const FString& Key)
{
	return Make(WorldContextObject, [Key](UPlayerTwoSubsystem& P) { return P.UnlockTrophy(Key); });
}

UPlayerTwoCall* UPlayerTwoCall::Stats(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.Stats(); });
}

UPlayerTwoCall* UPlayerTwoCall::SetStat(UObject* WorldContextObject, const FString& Key, int64 Value)
{
	return Make(WorldContextObject, [Key, Value](UPlayerTwoSubsystem& P) { return P.SetStat(Key, Value); });
}

UPlayerTwoCall* UPlayerTwoCall::AddStat(UObject* WorldContextObject, const FString& Key, int64 By)
{
	return Make(WorldContextObject, [Key, By](UPlayerTwoSubsystem& P) { return P.AddStat(Key, By); });
}

UPlayerTwoCall* UPlayerTwoCall::SubmitScore(UObject* WorldContextObject, const FString& Board, int64 Value)
{
	return Make(WorldContextObject, [Board, Value](UPlayerTwoSubsystem& P) { return P.SubmitScore(Board, Value); });
}

UPlayerTwoCall* UPlayerTwoCall::SubmitScoreWith(UObject* WorldContextObject, const FString& Board, int64 Value, const TMap<FString, double>& Stats, const TMap<FString, FString>& Tags)
{
	return Make(WorldContextObject, [Board, Value, Stats, Tags](UPlayerTwoSubsystem& P) { return P.SubmitScoreWith(Board, Value, Stats, Tags); });
}

UPlayerTwoCall* UPlayerTwoCall::ScoreRuns(UObject* WorldContextObject, const FString& Board, const TMap<FString, FString>& Tags, int32 Limit)
{
	return Make(WorldContextObject, [Board, Tags, Limit](UPlayerTwoSubsystem& P) { return P.ScoreRuns(Board, Limit, Tags); });
}

UPlayerTwoCall* UPlayerTwoCall::Scores(UObject* WorldContextObject, const FString& Board, const FString& Around, const TMap<FString, FString>& Tags, bool bFriends, int32 Limit)
{
	return Make(WorldContextObject, [Board, Around, Tags, bFriends, Limit](UPlayerTwoSubsystem& P) { return P.Scores(Board, Around, bFriends, Limit, Tags); });
}

UPlayerTwoCall* UPlayerTwoCall::Saves(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.Saves(); });
}

UPlayerTwoCall* UPlayerTwoCall::LoadSave(UObject* WorldContextObject, const FString& Slot)
{
	return Make(WorldContextObject, [Slot](UPlayerTwoSubsystem& P) { return P.LoadSave(Slot); });
}

UPlayerTwoCall* UPlayerTwoCall::PutSave(UObject* WorldContextObject, const FString& Slot, const FString& Data, int32 Version)
{
	return Make(WorldContextObject, [Slot, Data, Version](UPlayerTwoSubsystem& P) { return P.PutSave(Slot, Data, Version); });
}

UPlayerTwoCall* UPlayerTwoCall::PutSaveBytes(UObject* WorldContextObject, const FString& Slot, const TArray<uint8>& Bytes, int32 Version)
{
	return Make(WorldContextObject, [Slot, Bytes, Version](UPlayerTwoSubsystem& P) { return P.PutSaveBytes(Slot, Bytes, Version); });
}

UPlayerTwoCall* UPlayerTwoCall::DeleteSave(UObject* WorldContextObject, const FString& Slot)
{
	return Make(WorldContextObject, [Slot](UPlayerTwoSubsystem& P) { return P.DeleteSave(Slot); });
}

UPlayerTwoCall* UPlayerTwoCall::Store(UObject* WorldContextObject, bool bComing)
{
	return Make(WorldContextObject, [bComing](UPlayerTwoSubsystem& P) { return P.Store(bComing); });
}

UPlayerTwoCall* UPlayerTwoCall::StoreOwned(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.StoreOwned(); });
}

UPlayerTwoCall* UPlayerTwoCall::StoreAccess(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.StoreAccess(); });
}

UPlayerTwoCall* UPlayerTwoCall::StoreDeal(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.StoreDeal(); });
}

UPlayerTwoCall* UPlayerTwoCall::StoreSold(UObject* WorldContextObject, const TArray<FString>& Refs)
{
	return Make(WorldContextObject, [Refs](UPlayerTwoSubsystem& P) { return P.StoreSold(Refs); });
}

UPlayerTwoCall* UPlayerTwoCall::Addons(UObject* WorldContextObject)
{
	return Make(WorldContextObject, [](UPlayerTwoSubsystem& P) { return P.Addons(); });
}

UPlayerTwoCall* UPlayerTwoCall::HasAddon(UObject* WorldContextObject, const FString& Key)
{
	return Make(WorldContextObject, [Key](UPlayerTwoSubsystem& P) { return P.HasAddon(Key); });
}

/* ---------- PlayerTwo Buy, Pay, Open Store ---------- */

UPlayerTwoPurchase* UPlayerTwoPurchase::Make(UObject* WorldContextObject, TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> InAsk, bool bInShop)
{
	UPlayerTwoPurchase* Node = NewObject<UPlayerTwoPurchase>();
	Node->Context = WorldContextObject;
	Node->Ask = MoveTemp(InAsk);
	Node->bShopScreen = bInShop;
	Node->RegisterWithGameInstance(WorldContextObject);
	return Node;
}

void UPlayerTwoPurchase::Activate()
{
	UPlayerTwoSubsystem* PlayerTwo = PlayerTwoPrivate::SubsystemFor(Context.Get());
	if (!PlayerTwo || !Ask)
	{
		Finish(FPlayerTwoAnswer());
		return;
	}
	const TWeakObjectPtr<UPlayerTwoPurchase> Weak(this);
	Ask(*PlayerTwo).Next([Weak](FPlayerTwoAnswer Answer)
	{
		if (UPlayerTwoPurchase* Node = IsInGameThread() ? Weak.Get() : nullptr)
		{
			Node->Finish(Answer);
		}
	});
}

void UPlayerTwoPurchase::Finish(const FPlayerTwoAnswer& Answer)
{
	if (bShopScreen && Answer.bOk && Answer.GetBool(TEXT("ok")))
	{
		/* the shop screen closed: Bought if anything was bought there, Cancelled if not */
		if (Answer.GetCount(TEXT("bought")) > 0)
		{
			Bought.Broadcast(Answer);
		}
		else
		{
			Cancelled.Broadcast(Answer);
		}
	}
	else if (Answer.IsBought())
	{
		Bought.Broadcast(Answer);
	}
	else if (Answer.IsCancelled())
	{
		Cancelled.Broadcast(Answer);
	}
	else
	{
		Refused.Broadcast(Answer);
	}
	SetReadyToDestroy();
}

UPlayerTwoPurchase* UPlayerTwoPurchase::Buy(UObject* WorldContextObject, const FString& Key)
{
	return Make(WorldContextObject, [Key](UPlayerTwoSubsystem& P) { return P.Buy(Key); }, false);
}

UPlayerTwoPurchase* UPlayerTwoPurchase::Pay(UObject* WorldContextObject, const FString& ChargeId)
{
	return Make(WorldContextObject, [ChargeId](UPlayerTwoSubsystem& P) { return P.Pay(ChargeId); }, false);
}

UPlayerTwoPurchase* UPlayerTwoPurchase::OpenStore(UObject* WorldContextObject, const FString& Kind, const FString& Key)
{
	return Make(WorldContextObject, [Kind, Key](UPlayerTwoSubsystem& P) { return P.OpenStore(Kind, Key); }, true);
}

/* ---------- PlayerTwo Require Ticket, Verify Ticket ---------- */

UPlayerTwoTicketCheck* UPlayerTwoTicketCheck::RequireTicket(UObject* WorldContextObject, bool bDemo)
{
	UPlayerTwoTicketCheck* Node = NewObject<UPlayerTwoTicketCheck>();
	Node->Context = WorldContextObject;
	Node->bRequireTicket = true;
	Node->bDemoBuild = bDemo;
	Node->RegisterWithGameInstance(WorldContextObject);
	return Node;
}

UPlayerTwoTicketCheck* UPlayerTwoTicketCheck::VerifyTicket(UObject* WorldContextObject)
{
	UPlayerTwoTicketCheck* Node = NewObject<UPlayerTwoTicketCheck>();
	Node->Context = WorldContextObject;
	Node->RegisterWithGameInstance(WorldContextObject);
	return Node;
}

void UPlayerTwoTicketCheck::Activate()
{
	UPlayerTwoSubsystem* PlayerTwo = PlayerTwoPrivate::SubsystemFor(Context.Get());
	if (!PlayerTwo)
	{
		Finish(false, FPlayerTwoTicket());
		return;
	}
	const TWeakObjectPtr<UPlayerTwoTicketCheck> Weak(this);
	const TWeakObjectPtr<UPlayerTwoSubsystem> WeakPlayerTwo(PlayerTwo);
	if (!bRequireTicket)
	{
		PlayerTwo->VerifyTicket().Next([Weak](FPlayerTwoTicket Ticket)
		{
			if (UPlayerTwoTicketCheck* Node = IsInGameThread() ? Weak.Get() : nullptr)
			{
				Node->Finish(Ticket.bValid, Ticket);
			}
		});
		return;
	}
	PlayerTwo->RequireTicket(bDemoBuild).Next([Weak, WeakPlayerTwo](bool bPassed)
	{
		UPlayerTwoTicketCheck* Node = IsInGameThread() ? Weak.Get() : nullptr;
		UPlayerTwoSubsystem* Still = Node ? WeakPlayerTwo.Get() : nullptr;
		if (!Node)
		{
			return;
		}
		if (!Still)
		{
			Node->Finish(bPassed, FPlayerTwoTicket());
			return;
		}
		/* the ticket itself too, for the pins (checked already: no second fetch) */
		Still->VerifyTicket().Next([Weak, bPassed](FPlayerTwoTicket Ticket)
		{
			if (UPlayerTwoTicketCheck* Again = IsInGameThread() ? Weak.Get() : nullptr)
			{
				Again->Finish(bPassed, Ticket);
			}
		});
	});
}

void UPlayerTwoTicketCheck::Finish(bool bPassed, const FPlayerTwoTicket& Ticket)
{
	if (bPassed)
	{
		Passed.Broadcast(Ticket);
	}
	else
	{
		Failed.Broadcast(Ticket);
	}
	SetReadyToDestroy();
}

/* ---------- reading an answer ---------- */

FString UPlayerTwoLibrary::GetString(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return Answer.GetString(Path);
}

double UPlayerTwoLibrary::GetNumber(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return Answer.GetNumber(Path);
}

bool UPlayerTwoLibrary::GetBool(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return Answer.GetBool(Path);
}

FString UPlayerTwoLibrary::GetJson(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return Answer.GetJson(Path);
}

int32 UPlayerTwoLibrary::GetCount(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return Answer.GetCount(Path);
}

TArray<FPlayerTwoAnswer> UPlayerTwoLibrary::GetList(const FPlayerTwoAnswer& Answer, const FString& Path)
{
	return PlayerTwoPrivate::ListOf(Answer, Path);
}

TArray<FPlayerTwoAnswer> UPlayerTwoLibrary::GetBought(const FPlayerTwoAnswer& Answer)
{
	return PlayerTwoPrivate::ListOf(Answer, TEXT("bought"));
}

FString UPlayerTwoLibrary::GetSaveText(const FPlayerTwoAnswer& Answer)
{
	return Answer.GetSaveText();
}

TArray<uint8> UPlayerTwoLibrary::GetSaveBytes(const FPlayerTwoAnswer& Answer)
{
	return Answer.GetSaveBytes();
}
