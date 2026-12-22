// PlayerTwo for Unreal Engine (5.3 or later): who is playing, from the launch ticket the PlayerTwo app starts the game
// with; the game's services (trophies, stats, leaderboards, saves, presence) and selling inside it (PlayerTwo's own
// sheet, in the app's window) through the app's local bridge; and protected mode, which won't start the game without a
// valid ticket when it is set to "Ticket required" on PlayerTwo. The same calls and names as the Unity and Godot
// helpers (desktop/sdk/), as Unreal's ways allow.
//
// Set your game's address in Project Settings > Plugins > PlayerTwo, then from your GameInstance (C++):
//
//     UPlayerTwoSubsystem* P2 = GetSubsystem<UPlayerTwoSubsystem>();
//     P2->RequireTicket().Next([this](bool bMayStart) { if (bMayStart) StartMenu(); });   // only for "Ticket required"
//     P2->Me().Next([](FPlayerTwoAnswer A) { UE_LOG(LogTemp, Log, TEXT("%s"), *A.GetString(TEXT("player.handle"))); });
//     P2->UnlockTrophy(TEXT("first-light"));                                              // the app shows the toast
//
// or in Blueprints with the PlayerTwo nodes (PlayerTwoBlueprint.h). Every call is asynchronous and never blocks the game
// thread; its answer comes on the game thread, so take it with .Next (never .Get or .Wait on the game thread: that
// waits for an answer only the game thread can hand over). desktop/sdk/README.md has the rest.

#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Async/Future.h"
#include "Containers/Ticker.h"
#include "Dom/JsonValue.h"
#include "PlayerTwoTypes.h"
#include "PlayerTwoSubsystem.generated.h"

class SWidget;
struct FPlayerTwoStop;

UCLASS()
class PLAYERTWO_API UPlayerTwoSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;
	virtual void Deinitialize() override;

	/** How long a call waits for the app, in seconds: 20, and 16 minutes for the three that wait on the player at
	    PlayerTwo's sheet or shop screen (store.buy, store.pay, store.open), which the app answers as it closes. */
	static constexpr double CallSeconds = 20.0;
	static constexpr double SheetSeconds = 960.0;
	/** The calls that wait on the player. */
	static bool WaitsOnPlayer(const FString& Method);

	/* ---------- what the app started the game with ---------- */

	/** Your game's address on PlayerTwo (Project Settings > Plugins > PlayerTwo). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo")
	FString GetGame() const;

	/** The game was started by the PlayerTwo app (it has the bridge's address). */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo")
	bool InApp() const;

	/** P2_BRIDGE, P2_TICKET and P2_DEVICE: the bridge's address, the launch ticket and this computer as the ticket
	    names it; "" when the game wasn't started by the app. */
	UFUNCTION(BlueprintPure, Category = "PlayerTwo")
	FString GetBridge() const;

	UFUNCTION(BlueprintPure, Category = "PlayerTwo")
	FString GetTicketJwt() const;

	UFUNCTION(BlueprintPure, Category = "PlayerTwo")
	FString GetDevice() const;

	/* ---------- the bridge (C++; Blueprints use the PlayerTwo nodes) ---------- */

	/** One call through the app's bridge: { "method", "args" } POSTed to P2_BRIDGE/call, on a worker thread. The
	    future is set on the game thread. Not started by the app: not answered, at once. */
	TFuture<FPlayerTwoAnswer> Call(const FString& Method, const TArray<TSharedPtr<FJsonValue>>& Args = TArray<TSharedPtr<FJsonValue>>());

	/** Who is playing (their id for this game, handle, name, picture, level) and the game. */
	TFuture<FPlayerTwoAnswer> Me();
	/** What the player's friends see beside "Playing" ("Chapter 3, The Docks"); "" clears it. */
	TFuture<FPlayerTwoAnswer> SetPresence(const FString& Line);
	TFuture<FPlayerTwoAnswer> Trophies();
	/** Earns a trophy; the app shows the toast. */
	TFuture<FPlayerTwoAnswer> UnlockTrophy(const FString& Key);
	TFuture<FPlayerTwoAnswer> Stats();
	TFuture<FPlayerTwoAnswer> SetStat(const FString& Key, int64 Value);
	TFuture<FPlayerTwoAnswer> AddStat(const FString& Key, int64 By = 1);
	TFuture<FPlayerTwoAnswer> SubmitScore(const FString& Board, int64 Value);
	/** A score with the figures the board shows beside it (Stats: "kills", 31) and what it is split by (Tags: "map",
	    "docks"), as the board has them in your studio. */
	TFuture<FPlayerTwoAnswer> SubmitScoreWith(const FString& Board, int64 Value, const TMap<FString, double>& Stats, const TMap<FString, FString>& Tags);
	/** A leaderboard: Around "me" or "top" ("" for the top), only friends, up to Limit rows; Tags for one view of a split
	    board ("map", "docks"). */
	TFuture<FPlayerTwoAnswer> Scores(const FString& Board, const FString& Around = FString(), bool bFriends = false, int32 Limit = 10, const TMap<FString, FString>& Tags = TMap<FString, FString>());
	/** The player's own past runs on a board that keeps them, up to Limit (0 for all it keeps). */
	TFuture<FPlayerTwoAnswer> ScoreRuns(const FString& Board, int32 Limit = 0, const TMap<FString, FString>& Tags = TMap<FString, FString>());
	TFuture<FPlayerTwoAnswer> Saves();
	/** { slot, size, version, at, data }: the data is base64, so read it with the answer's GetSaveText or GetSaveBytes.
	    An empty slot is refused with code "empty" (version 0). */
	TFuture<FPlayerTwoAnswer> LoadSave(const FString& Slot);
	/** Small saves kept by PlayerTwo: up to 8 slots of 1 MB, text or bytes, sent as base64 (PlayerTwo keeps saves so).
	    A slot that holds a save takes a new one only once this session has read it (LoadSave or Saves). With a Version
	    (LoadSave's "version", 0 for a slot it found empty), it is refused with code "version" when another device saved
	    since; the answer's "version" is the one there now. */
	TFuture<FPlayerTwoAnswer> PutSave(const FString& Slot, const FString& Text, int32 Version = -1);
	TFuture<FPlayerTwoAnswer> PutSaveBytes(const FString& Slot, const TArray<uint8>& Bytes, int32 Version = -1);
	TFuture<FPlayerTwoAnswer> DeleteSave(const FString& Slot);

	/* ---------- selling in the game (README.md, "Selling in your game") ---------- */

	/* The store's reads answer PlayerTwo's own, one level up from the web SDK's: read the field by name, as
	   "deal.product.key" (README.md, "The store's answers"). */

	/** What the game sells, and what the player has of it: { products, owned, deal, has, access, test }; bComing lists
	    those whose sale is still ahead too. */
	TFuture<FPlayerTwoAnswer> Store(bool bComing = false);
	/** { owned: [{ key, kind, count? }], test } */
	TFuture<FPlayerTwoAnswer> StoreOwned();
	/** { access: { state, until } }: may the player buy in the game (owned, free-game, free-period, test, none). */
	TFuture<FPlayerTwoAnswer> StoreAccess();
	/** The daily deal today: { deal: { product, percent, price, was, ends } }, deal null on a day with none. */
	TFuture<FPlayerTwoAnswer> StoreDeal();
	/** How many of the game's charges were paid with each ref (a ref ending in * counts every ref starting so):
	    { sold: { ref: count } }. */
	TFuture<FPlayerTwoAnswer> StoreSold(const TArray<FString>& Refs);
	/** The game's add-ons: { addons: [{ key, name, about, price, owned }], owned: [key] }. */
	TFuture<FPlayerTwoAnswer> Addons();
	/** Whether the player has one: { key, owned } (GetBool(TEXT("owned"))). */
	TFuture<FPlayerTwoAnswer> HasAddon(const FString& Key);
	/** One of the game's products, on PlayerTwo's sheet in the app's window; answers as the sheet closes (minutes later
	    at most): { ok: true, receipt, exp, product: { key, kind, n }, count, test }, { ok: false, reason: "cancelled" },
	    or PlayerTwo's refusal (busy, owned, not-yet, no-game, bought-before, pack-owned, owns-piece, unknown-product,
	    offline). */
	TFuture<FPlayerTwoAnswer> Buy(const FString& Key);
	/** A charge the game's own server made, on PlayerTwo's sheet: { ok: true, receipt, exp, charge: { id, name, ref,
	    number }, amount, test }, or as Buy. */
	TFuture<FPlayerTwoAnswer> Pay(const FString& ChargeId);
	/** PlayerTwo's shop screen, on one kind or one product if named: { ok: true, bought: [receipts] } as the player
	    closes it. */
	TFuture<FPlayerTwoAnswer> OpenStore(const FString& Kind = FString(), const FString& Key = FString());

	/* ---------- the launch ticket ---------- */

	/** The launch ticket the app started the game with, if PlayerTwo signed it, for this game on this computer, and it
	    hasn't run out (14 days after the last launch online); bValid false otherwise. */
	TFuture<FPlayerTwoTicket> VerifyTicket();

	/** How the game is protected on PlayerTwo: "none" (DRM-free), "launcher" or "ticket"; as last seen when it can't be
	    asked; "" when it has never been seen. */
	TFuture<FString> Protection();

	/** Protected mode. True when the game may start: a valid ticket, or the game isn't set to "Ticket required" on
	    PlayerTwo (DRM-free and launcher-gated games always start). Otherwise it covers the screen with "Open PlayerTwo
	    to play", quits a few seconds later, and is false. A demo build passes bDemo, which also takes a demo's ticket;
	    a full build won't start with one. */
	TFuture<bool> RequireTicket(bool bDemo = false);

private:
	/** Set as the subsystem goes: calls still waiting on the bridge end. */
	TSharedPtr<FPlayerTwoStop, ESPMode::ThreadSafe> Stop;
	/** The published key set was fetched this run (once at most, as the other helpers do), and the checks waiting on it
	    while it comes. */
	bool bFetchedKeys = false;
	bool bFetchingKeys = false;
	TArray<TFunction<void()>> AfterKeys;

	/* protected mode's refusal: the screen, and the quit a few seconds on */
	bool bRefusing = false;
	FTSTicker::FDelegateHandle RefusalTicker;
	TSharedPtr<SWidget> RefusalScreen;
	void Refuse();
	void ShowRefusalScreen();
};
