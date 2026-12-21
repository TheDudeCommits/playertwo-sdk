// PlayerTwo for Unreal Engine (5.3 or later): the plugin's one module. desktop/sdk/README.md has how to use it.

using UnrealBuildTool;

public class PlayerTwo : ModuleRules
{
	public PlayerTwo(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		/* (Json and DeveloperSettings are public: the answers carry their JSON, and the settings are a DeveloperSettings) */
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "Json", "DeveloperSettings" });

		/* HTTP for PlayerTwo's own site (its keys, a game's protection); Sockets for the app's bridge on 127.0.0.1, whose
		   sales wait minutes on the player; Slate for "Open PlayerTwo to play" */
		PrivateDependencyModuleNames.AddRange(new string[] { "HTTP", "Sockets", "Slate", "SlateCore" });

		/* the launch ticket's signature is checked with the engine's own OpenSSL (RS256: EVP_DigestVerify with SHA-256),
		   on the computers the PlayerTwo app runs on. Elsewhere no ticket is ever valid, and RequireTicket asks PlayerTwo
		   how the game is protected, as when there is no ticket. */
		bool bOpenSsl = Target.Platform == UnrealTargetPlatform.Win64 || Target.Platform == UnrealTargetPlatform.Mac
			|| Target.Platform == UnrealTargetPlatform.Linux || Target.Platform == UnrealTargetPlatform.LinuxArm64;
		if (bOpenSsl)
		{
			AddEngineThirdPartyPrivateStaticDependencies(Target, "OpenSSL");
		}
		PrivateDefinitions.Add("PLAYERTWO_WITH_OPENSSL=" + (bOpenSsl ? "1" : "0"));
	}
}
