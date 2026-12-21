// PlayerTwo for Unreal Engine: what the plugin's own files share. (One namespace, no file-local helpers of the same
// name, so a unity build that joins the files still compiles.)

#pragma once

#include "CoreMinimal.h"
#include "Async/Future.h"
#include "PlayerTwoTypes.h"
#include <atomic>

DECLARE_LOG_CATEGORY_EXTERN(LogPlayerTwo, Log, All);

/** Set as the game instance goes, so a call still waiting on the bridge ends within a quarter of a second. */
struct FPlayerTwoStop
{
	std::atomic<bool> bStop{false};
};

/**
 * A promise that is always kept. The engine treats a promise dropped unset as a bug (it asserts), and a call's answer
 * can be dropped unset as the game quits (its hand-back to the game thread never runs, or the site's answer never
 * comes); then this one keeps it with Otherwise (not answered).
 */
template <typename T>
struct TPlayerTwoPromise
{
	explicit TPlayerTwoPromise(T InOtherwise) : Otherwise(MoveTemp(InOtherwise)) {}
	~TPlayerTwoPromise()
	{
		if (!bKept.exchange(true))
		{
			Promise.SetValue(Otherwise);
		}
	}
	TFuture<T> GetFuture() { return Promise.GetFuture(); }
	void Keep(const T& Value)
	{
		if (!bKept.exchange(true))
		{
			Promise.SetValue(Value);
		}
	}

private:
	TPromise<T> Promise;
	T Otherwise;
	std::atomic<bool> bKept{false};
};

namespace PlayerTwoPrivate
{
	/** One call POSTed to the bridge (P2_BRIDGE: http://127.0.0.1:<port>/<secret>), blocking, on the worker thread that
	    calls it: up to Seconds, or until Stop. */
	FPlayerTwoAnswer PostToBridge(const FString& BridgeUrl, const FString& Body, double Seconds, const FPlayerTwoStop& Stop);

	/** An answer from PlayerTwo's status and the JSON text it answered with (any thread). */
	FPlayerTwoAnswer AnswerOf(int32 Status, const FString& Text);

	/** A JSON value as JSON text; an object or a list written whole. */
	FString JsonText(const TSharedPtr<FJsonValue>& Value);

	/** base64url (a JWT's parts), padded and decoded. */
	bool FromBase64Url(const FString& In, TArray<uint8>& Out);

	/** UTF-8 bytes as text. */
	FString FromUtf8(const uint8* Data, int32 Num);
}
