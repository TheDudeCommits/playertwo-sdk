// PlayerTwo for Unreal Engine: what a call answers, and what a launch ticket says.

#pragma once

#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "Dom/JsonValue.h"
#include "PlayerTwoTypes.generated.h"

/**
 * One answer from the PlayerTwo app's bridge, as every call gives it (the same shapes as the Unity and Godot helpers):
 *  - online, PlayerTwo's own answer and status: 200 and the call's JSON, or a refusal, 4xx with { "error", "code" };
 *  - offline, a change is kept and goes up with the game's next online session ({ "queued": true }), a read answers what
 *    was last kept, with "offline": true, and a sale is refused, 503 { "code": "offline" } (nothing is sold offline);
 *  - not answered (bAnswered false): the game wasn't started by the PlayerTwo app, or the app didn't answer in time.
 * Read its fields by path ("player.handle", "bought.0.receipt") with GetString and the others, in C++ and Blueprints.
 */
USTRUCT(BlueprintType)
struct PLAYERTWO_API FPlayerTwoAnswer
{
	GENERATED_BODY()

	/** The app answered. False when the game wasn't started by the PlayerTwo app, or the app didn't answer in time. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	bool bAnswered = false;

	/** PlayerTwo's own status: 200 for an answer, 4xx for a refusal, 503 for a sale offline; 0 when not answered. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	int32 Status = 0;

	/** Answered 2xx. A sale the player said not now to is 2xx too: { "ok": false, "reason": "cancelled" }. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	bool bOk = false;

	/** A refusal's code ("busy", "owned", "no-game", "offline", ...), or empty. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Code;

	/** A refusal's words, for your log (not written for players). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Error;

	/** Answered offline: a read from what the app last kept ("offline": true), or a sale refused ("offline"). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	bool bOffline = false;

	/** A change made offline, kept by the app to go up with the game's next online session ({ "queued": true }). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	bool bQueued = false;

	/** The whole answer, as JSON text. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Json;

	/** The whole answer, read; null when it wasn't a JSON object. */
	TSharedPtr<FJsonObject> Object;

	/** What the paths start from when it isn't Object: one thing of a list (GetList), which may be a string or a number.
	    (A copy that lost both, as a saved game's would, reads Json again.) */
	TSharedPtr<FJsonValue> Value;

	/** The value at a path of field names and array places ("player.handle", "bought.0.product.key"); "" is the whole
	    answer. Null when there is none. */
	TSharedPtr<FJsonValue> Find(const FString& Path) const;
	/** The value at a path as text (a number or true/false written out), or "". */
	FString GetString(const FString& Path) const;
	/** The value at a path as a number, or 0. */
	double GetNumber(const FString& Path) const;
	/** The value at a path as true or false, or false. */
	bool GetBool(const FString& Path) const;
	/** The value at a path as JSON text (an object or a list too), or "". */
	FString GetJson(const FString& Path) const;
	/** How many things the list at a path has, or 0. */
	int32 GetCount(const FString& Path) const;
	/** A purchase went through: answered 2xx with "ok": true (Buy, Pay, and OpenStore as the shop closes). */
	bool IsBought() const;
	/** The player said not now: { "ok": false, "reason": "cancelled" }. */
	bool IsCancelled() const;
	/** A save LoadSave read back (its "data" is base64), as its bytes; none when there is none. */
	TArray<uint8> GetSaveBytes() const;
	/** A save LoadSave read back, as its text; "" when there is none. */
	FString GetSaveText() const;
};

/** What a launch ticket says, once checked: PlayerTwo signed it, for this game, on this computer, and it hasn't run out
    (14 days after the game's last launch online). bValid false otherwise. */
USTRUCT(BlueprintType)
struct PLAYERTWO_API FPlayerTwoTicket
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	bool bValid = false;

	/** The player's id for this game (different in every game). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Player;

	/** Their handle on PlayerTwo. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Handle;

	/** The game's address on PlayerTwo, the build installed (a download's id) and this computer. */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Game;

	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Build;

	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Device;

	/** "full", "demo" or "test" (the game's developer, or an admin). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FString Kind;

	/** When it runs out (UTC). */
	UPROPERTY(BlueprintReadOnly, Category = "PlayerTwo")
	FDateTime Expires;
};
