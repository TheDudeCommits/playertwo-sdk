// PlayerTwo for Unreal Engine: the game's own settings (Project Settings > Plugins > PlayerTwo; Config/DefaultGame.ini).

#pragma once

#include "CoreMinimal.h"
#include "Engine/DeveloperSettings.h"
#include "PlayerTwoSettings.generated.h"

UCLASS(Config = Game, DefaultConfig, meta = (DisplayName = "PlayerTwo"))
class PLAYERTWO_API UPlayerTwoSettings : public UDeveloperSettings
{
	GENERATED_BODY()

public:
	/** Your game's address on PlayerTwo (playertwo.plus/game/<this>). Built into the game: a launch ticket for any
	    other game is refused, and P2_GAME is never trusted for it. */
	UPROPERTY(Config, EditAnywhere, Category = "PlayerTwo")
	FString Game = TEXT("your-game");

	/** Where PlayerTwo is. Keys and the game's protection are asked for here, never at an address the environment names
	    (anyone can set an environment variable). */
	UPROPERTY(Config, EditAnywhere, Category = "PlayerTwo", AdvancedDisplay)
	FString Site = TEXT("https://playertwo.plus");

	virtual FName GetCategoryName() const override { return TEXT("Plugins"); }
};
