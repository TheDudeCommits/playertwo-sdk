// PlayerTwo for Unreal Engine: the Blueprint nodes. Each call is a latent node whose pins fire on the game thread when
// the app answers; read an answer's fields with the PlayerTwo Get nodes ("player.handle", "bought.0.receipt").
//
//   PlayerTwo Require Ticket   Passed / Failed   (Failed has covered the screen and quits a few seconds later)
//   PlayerTwo Me, Unlock Trophy, Add Stat, Submit Score, Put Save, Store, ...   Answered / Refused
//   PlayerTwo Buy, Pay, Open Store   Bought / Cancelled / Refused   (PlayerTwo's own sheet, in the app's window)

#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintAsyncActionBase.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "Async/Future.h"
#include "PlayerTwoTypes.h"
#include "PlayerTwoBlueprint.generated.h"

class UPlayerTwoSubsystem;

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FPlayerTwoAnswerPin, const FPlayerTwoAnswer&, Answer);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FPlayerTwoTicketPin, const FPlayerTwoTicket&, Ticket);

/** A call through the app's bridge, as a Blueprint node. */
UCLASS()
class PLAYERTWO_API UPlayerTwoCall : public UBlueprintAsyncActionBase
{
	GENERATED_BODY()

public:
	/** The app answered 2xx; offline too ({ "queued": true }, or a read with "offline": true). */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoAnswerPin Answered;

	/** PlayerTwo refused it (Code says why), or there was no answer: the game wasn't started by the app (bAnswered
	    false), or the app didn't answer in time. */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoAnswerPin Refused;

	/** Any call of the bridge by its name, with its arguments as a JSON list ("[\"first-light\"]"; "" for none). */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Call"))
	static UPlayerTwoCall* CallBridge(UObject* WorldContextObject, const FString& Method, const FString& ArgsJson);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Me"))
	static UPlayerTwoCall* Me(UObject* WorldContextObject);

	/** What the player's friends see beside "Playing"; empty clears it. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Set Presence"))
	static UPlayerTwoCall* SetPresence(UObject* WorldContextObject, const FString& Line);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Trophies"))
	static UPlayerTwoCall* Trophies(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Unlock Trophy"))
	static UPlayerTwoCall* UnlockTrophy(UObject* WorldContextObject, const FString& Key);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Stats"))
	static UPlayerTwoCall* Stats(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Set Stat"))
	static UPlayerTwoCall* SetStat(UObject* WorldContextObject, const FString& Key, int64 Value);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Add Stat"))
	static UPlayerTwoCall* AddStat(UObject* WorldContextObject, const FString& Key, int64 By = 1);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Submit Score"))
	static UPlayerTwoCall* SubmitScore(UObject* WorldContextObject, const FString& Board, int64 Value);

	/** A score with the figures the board shows beside it (Stats) and what it is split by (Tags). */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", AutoCreateRefTerm = "Stats,Tags", DisplayName = "PlayerTwo Submit Score With"))
	static UPlayerTwoCall* SubmitScoreWith(UObject* WorldContextObject, const FString& Board, int64 Value, const TMap<FString, double>& Stats, const TMap<FString, FString>& Tags);

	/** A leaderboard: Around "me" or "top" (empty for the top), only friends, up to Limit rows; Tags for one view of a
	    split board ("map", "docks"). */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", AutoCreateRefTerm = "Tags", DisplayName = "PlayerTwo Scores"))
	static UPlayerTwoCall* Scores(UObject* WorldContextObject, const FString& Board, const FString& Around, const TMap<FString, FString>& Tags, bool bFriends = false, int32 Limit = 10);

	/** The player's own past runs on a board that keeps them (Limit 0: all it keeps). */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", AutoCreateRefTerm = "Tags", DisplayName = "PlayerTwo Score Runs"))
	static UPlayerTwoCall* ScoreRuns(UObject* WorldContextObject, const FString& Board, const TMap<FString, FString>& Tags, int32 Limit = 0);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Saves"))
	static UPlayerTwoCall* Saves(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Load Save"))
	static UPlayerTwoCall* LoadSave(UObject* WorldContextObject, const FString& Slot);

	/** Text, sent as base64 (read it back with Get Save Text). Version: Load Save's "version" (0 for a slot it found
	    empty) to have it refused with code "version" when another device saved since; -1 for none. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Put Save"))
	static UPlayerTwoCall* PutSave(UObject* WorldContextObject, const FString& Slot, const FString& Data, int32 Version = -1);

	/** Bytes, sent as base64 (read them back with Get Save Bytes); Version as Put Save's. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Put Save Bytes"))
	static UPlayerTwoCall* PutSaveBytes(UObject* WorldContextObject, const FString& Slot, const TArray<uint8>& Bytes, int32 Version = -1);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Delete Save"))
	static UPlayerTwoCall* DeleteSave(UObject* WorldContextObject, const FString& Slot);

	/** What the game sells, and what the player has of it; bComing lists those whose sale is still ahead too. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Store"))
	static UPlayerTwoCall* Store(UObject* WorldContextObject, bool bComing = false);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Store Owned"))
	static UPlayerTwoCall* StoreOwned(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Store Access"))
	static UPlayerTwoCall* StoreAccess(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Store Deal"))
	static UPlayerTwoCall* StoreDeal(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Store Sold"))
	static UPlayerTwoCall* StoreSold(UObject* WorldContextObject, const TArray<FString>& Refs);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Addons"))
	static UPlayerTwoCall* Addons(UObject* WorldContextObject);

	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Has Addon"))
	static UPlayerTwoCall* HasAddon(UObject* WorldContextObject, const FString& Key);

	virtual void Activate() override;

private:
	TWeakObjectPtr<UObject> Context;
	TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> Ask;
	static UPlayerTwoCall* Make(UObject* WorldContextObject, TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> InAsk);
	void Finish(const FPlayerTwoAnswer& Answer);
};

/** A purchase on PlayerTwo's own sheet (or its shop screen), in the app's window, as a Blueprint node. It waits on the
    player, minutes at most; the game keeps running meanwhile (pause it, or sell from a menu). */
UCLASS()
class PLAYERTWO_API UPlayerTwoPurchase : public UBlueprintAsyncActionBase
{
	GENERATED_BODY()

public:
	/** Paid: { ok: true, receipt, exp, product | charge, ... }. From Open Store: the shop closed after a purchase or
	    more, each in "bought" (PlayerTwo Get Bought). */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoAnswerPin Bought;

	/** The player said not now (or closed the shop having bought nothing). */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoAnswerPin Cancelled;

	/** PlayerTwo refused it (Code: busy, owned, not-yet, no-game, bought-before, pack-owned, owns-piece,
	    unknown-product, offline; Pay also unknown-charge, expired, withdrawn), or there was no answer (bAnswered
	    false: not started by the app, or nothing within 16 minutes). Nothing is sold offline. */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoAnswerPin Refused;

	/** One of the game's products, by its key. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Buy"))
	static UPlayerTwoPurchase* Buy(UObject* WorldContextObject, const FString& Key);

	/** A charge the game's own server made, by its id. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Pay"))
	static UPlayerTwoPurchase* Pay(UObject* WorldContextObject, const FString& ChargeId);

	/** PlayerTwo's shop screen; on one kind ("skin") or one product (its key) if named, empty for all. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Open Store"))
	static UPlayerTwoPurchase* OpenStore(UObject* WorldContextObject, const FString& Kind, const FString& Key);

	virtual void Activate() override;

private:
	TWeakObjectPtr<UObject> Context;
	TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> Ask;
	bool bShopScreen = false;
	static UPlayerTwoPurchase* Make(UObject* WorldContextObject, TFunction<TFuture<FPlayerTwoAnswer>(UPlayerTwoSubsystem&)> InAsk, bool bInShop);
	void Finish(const FPlayerTwoAnswer& Answer);
};

/** The launch ticket, as a Blueprint node. */
UCLASS()
class PLAYERTWO_API UPlayerTwoTicketCheck : public UBlueprintAsyncActionBase
{
	GENERATED_BODY()

public:
	/** Require Ticket: the game may start. Verify Ticket: the ticket is valid. */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoTicketPin Passed;

	/** Require Ticket: the screen says "Open PlayerTwo to play" and the game quits a few seconds later. Verify
	    Ticket: no valid ticket. */
	UPROPERTY(BlueprintAssignable)
	FPlayerTwoTicketPin Failed;

	/** Protected mode, for a game set to "Ticket required" on PlayerTwo (it never stops a DRM-free or launcher-gated
	    game). Call it before the game does anything. A demo build passes bDemo. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Require Ticket"))
	static UPlayerTwoTicketCheck* RequireTicket(UObject* WorldContextObject, bool bDemo = false);

	/** The launch ticket, checked offline: who is playing, if PlayerTwo signed it for this game on this computer. */
	UFUNCTION(BlueprintCallable, Category = "PlayerTwo", meta = (BlueprintInternalUseOnly = "true", WorldContext = "WorldContextObject", DisplayName = "PlayerTwo Verify Ticket"))
	static UPlayerTwoTicketCheck* VerifyTicket(UObject* WorldContextObject);

	virtual void Activate() override;

private:
	TWeakObjectPtr<UObject> Context;
	bool bRequireTicket = false;
	bool bDemoBuild = false;
	void Finish(bool bPassed, const FPlayerTwoTicket& Ticket);
};

/** Reading an answer, in Blueprints. A path is field names and list places joined by dots: "player.handle",
    "product.key", "bought.0.receipt"; "" is the whole answer. */
UCLASS()
class PLAYERTWO_API UPlayerTwoLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get String"))
	static FString GetString(const FPlayerTwoAnswer& Answer, const FString& Path);

	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Number"))
	static double GetNumber(const FPlayerTwoAnswer& Answer, const FString& Path);

	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Bool"))
	static bool GetBool(const FPlayerTwoAnswer& Answer, const FString& Path);

	/** The value at a path as JSON text (an object or a list too). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Json"))
	static FString GetJson(const FPlayerTwoAnswer& Answer, const FString& Path);

	/** How many things the list at a path has ("trophies", "products"). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Count"))
	static int32 GetCount(const FPlayerTwoAnswer& Answer, const FString& Path);

	/** Each thing in the list at a path, as an answer of its own to read with the Get nodes ("products",
	    "trophies"). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get List"))
	static TArray<FPlayerTwoAnswer> GetList(const FPlayerTwoAnswer& Answer, const FString& Path);

	/** Open Store's receipts, one for each purchase made on the shop screen ("bought"). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Bought"))
	static TArray<FPlayerTwoAnswer> GetBought(const FPlayerTwoAnswer& Answer);

	/** A save Load Save read back, as its text (PlayerTwo keeps saves as base64); "" when there is none. */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Save Text"))
	static FString GetSaveText(const FPlayerTwoAnswer& Answer);

	/** A save Load Save read back, as its bytes; none when there is none. */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo", meta = (DisplayName = "PlayerTwo Get Save Bytes"))
	static TArray<uint8> GetSaveBytes(const FPlayerTwoAnswer& Answer);
};
