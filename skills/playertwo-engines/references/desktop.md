# Games on a computer

The PlayerTwo app starts the game with its own environment variables and answers it on the same computer. The game never
holds the player's sign-in. The helpers are in the open repository, under
[engines/desktop](https://github.com/TheDudeCommits/playertwo-sdk/blob/main/engines/desktop/README.md).

| Engine | Helper | Then |
| --- | --- | --- |
| Unity 2021.3+ | `PlayerTwo.cs` | Set `PlayerTwo.Game` to your slug |
| Godot 4 | `player_two.gd`, as an autoload named `PlayerTwo` | Set `GAME` |
| Unreal 5.3+ | The plugin, in `Plugins/` | Set the game in Project Settings; Blueprint nodes too |
| Electron 22+ | `playertwo.cjs` and its preload | The page keeps the web SDK, rooms included |

```csharp
var me = await PlayerTwo.Me();
await PlayerTwo.UnlockTrophy("first-light");
await PlayerTwo.PutSave("slot-1", text, version);
var bought = await PlayerTwo.Buy("gold-pack");
```

```gdscript
var me = await PlayerTwo.me()
await PlayerTwo.unlock_trophy("first-light")
```

```cpp
UPlayerTwoSubsystem* P2 = GetGameInstance()->GetSubsystem<UPlayerTwoSubsystem>();
P2->UnlockTrophy(TEXT("first-light"));
P2->Buy(TEXT("gold-pack")).Next([](FPlayerTwoAnswer A) { if (A.IsBought()) Give(A); });
```

**Any other engine** can use plain HTTP. `P2_BRIDGE` in the environment is the address:

```
curl -s -X POST -H 'content-type: application/json' \
  --data '{"method":"trophies.unlock","args":["first-light"]}' "$P2_BRIDGE/call"
```

If `P2_BRIDGE` isn't there, the game wasn't started by the app: play on without services.

## With no connection

A change (a trophy, a stat, a score) answers `{ "queued": true }` and goes up next time. A read answers what was last
known, with `"offline": true`. Nothing is sold offline. Save folders on disk need no code: name them in the studio, and the
app keeps them in step before the game starts and after it closes.

## Copy protection

Set in the studio, under Ship, Downloads:

| Level | Means |
| --- | --- |
| None | The files run anywhere |
| Started by the app | What you get if you choose nothing |
| Ticket required | The game checks a signed ticket at start: `if (!await PlayerTwo.RequireTicket()) return;` A player can go 14 days without a connection |

Docs: [on a computer](https://playertwo.plus/docs/sdk#desktop), [the bridge](https://playertwo.plus/docs/sdk#desktop-bridge),
[tickets](https://playertwo.plus/docs/sdk#desktop-tickets), [web tech](https://playertwo.plus/docs/sdk#desktop-web).
