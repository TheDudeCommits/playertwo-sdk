---
name: playertwo-engines
description: Put a Unity, Godot, Unreal or WebAssembly game on PlayerTwo. Covers export settings that work, the C# and GDScript plugins, what they can and can't call, compression, threads and cross-origin isolation, memory and load time of engine builds, phones, and desktop builds through the PlayerTwo app. Use when a game made in an engine should run on PlayerTwo, or its web export is black, slow, silent or stuck loading.
license: MIT
---

# Engine games

| Made with | In the browser | On a computer, through the PlayerTwo app |
| --- | --- | --- |
| Unity 2021.3 or later | Yes, WebGL | Yes |
| Godot 4 | Yes, GDScript only (4.3 or later without threads) | Yes |
| Unreal 5 | No: it has no web export now | Yes, 5.3 or later |
| three.js, Babylon, PlayCanvas, Phaser, plain canvas | Yes: use `playertwo-sdk` | With Electron |
| C, C++, Rust, Go to WebAssembly | Yes: use `playertwo-sdk` from the page's JavaScript | Yes |

In the browser there is nothing to install. If a game can be made to run there, do that first.

## 1. Unity

**Export settings** that work here:

| Setting | Value | Why |
| --- | --- | --- |
| Compression | Brotli, Decompression Fallback off | Files are served with their encoding. The fallback is slower |
| Threads | Off | They need isolation, which Safari hasn't got inside PlayerTwo's page |
| Enable Exceptions | Full while you test, then Explicitly Thrown Only | "None" stops the game at the first one. Only Full catches a null reference |
| Managed stripping | Medium or High | A smaller build. The plugin uses no reflection |
| Initial memory | What a first level needs; growth on | Asking for a lot at once can fail on a phone |

**The plugin.** Unzip [playertwo-unity.zip](https://playertwo.plus/sdk/playertwo-unity.zip) into the project folder. Nothing
to add to a scene.

```csharp
using PlayerTwoSdk;
using UnityEngine;

public class Boot : MonoBehaviour
{
    void Start()
    {
        P2.Init(r => { if (r.Ok) Debug.Log("Hello " + P2.Player.Name); });   // refused elsewhere: play on
        P2.OnOverlay += open => Time.timeScale = open ? 0 : 1;
        P2.OnFlush += () => P2.Saves.Put("slot-1", JsonUtility.ToJson(state));
        P2.Errors.CatchExceptions();
    }
}
```

Call `P2.Loading.Done()` when the first scene can be used, and `P2.Gameplay.Start()` when play begins. `PlayerPrefs` and
`Application.persistentDataPath` follow the player by themselves: call `PlayerPrefs.Save()` after a change worth keeping.

## 2. Godot

- The **Compatibility** renderer. The others don't run on the web.
- **Thread Support off.** That is the build that works in Safari and on phones.
- GDScript. A project with C# can't be exported to the web in Godot 4.
- Name the exported page `index.html`.

Unzip [playertwo-godot.zip](https://playertwo.plus/sdk/playertwo-godot.zip) into the project and turn it on under Project
Settings, Plugins. It adds an autoload named `P2`.

```gdscript
func _ready() -> void:
	var r := await P2.init()
	if not r.ok:
		return                                             # play on without it
	P2.loading_done()
	P2.overlay.connect(func(open): get_tree().paused = open)
	P2.flush.connect(func(): P2.saves_put("slot-1", state))
```

Numbers come back as floats: wrap them in `int()`. Send plain values only, a `Vector3` as `{"x": v.x, ...}`. Files under
`user://` follow the player.

## 3. What the plugins can't do

These stay in JavaScript: rooms that run on inputs, replays, the parts of clips beyond the offer, the creator recorder,
loading progress, ads, `p2.brought`, and a few more. For most others there is a call by name:
`P2.Call("trophies.list", new object[0], r => ...)` in C#, `await P2.call_sdk("trophies.list")` in GDScript.

`references/calls.md` has the calls you will use, side by side.

The plugins have no `ready` event. If `Init` is refused, that visit plays without services, so let it wait longer than its
1.5 seconds: `new P2Options { Timeout = 4000 }` in C#, `P2.init({"timeout": 4000})` in GDScript. Start the game meanwhile.

## 4. Threads

Threads in the browser need `SharedArrayBuffer`, and that needs the page to be cross-origin isolated.

1. Export without threads if the engine can. It works everywhere.
2. If it can't: turn on **Cross-origin isolation** in the studio, under How it's served. Choose *credentialless* if the
   game loads files from other sites. It works in Chrome and Edge only, inside PlayerTwo's page.
3. Then say so honestly in the listing, and expect no iPhone.

How to tell: `crossOriginIsolated` in the game frame's console is `true`, and `typeof SharedArrayBuffer` is `"function"`.

## 5. WebAssembly of your own

- Compile while it downloads: `WebAssembly.instantiateStreaming(fetch("game.wasm"), imports)`. It needs the file served as
  `application/wasm`; PlayerTwo does that.
- Build for size (`-Oz`, or `opt-level = "z"`), strip debug names, then run `wasm-opt -Oz`.
- The SDK is JavaScript: pass strings and numbers across, and do it a few times a second, not a few thousand.
- Let memory grow. It never shrinks, so reuse buffers.
- Physics in WebAssembly can run in a room too: `node p2.mjs wasm <module.js> room/`. See `playertwo-rooms`.

## 6. Load time

An empty Unity project is several megabytes before your game. So:

- Put a first level in the build, and the rest in files loaded while they play (Addressables from the build's own folder,
  Godot's extra `.pck` files).
- Textures: ASTC for phones, DXT for computers, or one crunched set. 1,024 is enough for most.
- Sound: compressed, mono, 96 kbps. Never `.wav`.
- Show a picture and a bar in the page itself. The engine's own bar starts late.
- Run `node p2.mjs check <folder>` (`playertwo-deploy`): it names the files that weigh most, and any sent uncompressed.

## 7. When it doesn't start

| You see | Look for |
| --- | --- |
| Black, no error | The console of the game's frame, not of the page around it |
| `Unexpected token '<'` | A missing file: a page came back in its place. Names count capitals |
| `SharedArrayBuffer is not defined` | An export with threads. Part 4 |
| `memory access out of bounds`, `Out of memory` | Initial memory too large, or textures. Try a phone's sizes |
| Pink surfaces | A shader stripped from the build. Add it to the ones always included |
| Shapes but no light | The wrong renderer or a post effect the web hasn't got |
| Starts in Chrome, not in Safari | WebGL 2 differences, threads. Export without them |
| Silent | The browser waits for a first press. Start music after it |
| Keys do nothing | The frame hasn't the focus: click it once. Focus the canvas on `pointerdown` |

## 8. Desktop builds

A Windows, Mac or Linux build is installed and started by the PlayerTwo app, with the player signed in.

```
P2_AGENT_KEY=... node p2.mjs push Build/Windows --game your-game --platform windows --version 1.2 --launch MyGame.exe
```

- Send the folder, not a zip. Only what changed goes up, and players download only what changed.
- So don't pack the game in an archive of your own that changes everywhere at each build.
- It waits for PlayerTwo's review and virus check, then goes live.
- `--track demo` sends a demo beside the full game.

The game talks to the app through a small helper for each engine. `references/desktop.md` has them, saves offline, and
copy protection.

## How to tell it is right

1. In the editor every call answers `not-on-player-two`, and the game plays on.
2. The exported folder on localhost: `P2.Env` (`P2.env`) is `"local"`, and a trophy unlocks.
3. On PlayerTwo, as a tester: a trophy, a save, close, open, the save is there.
4. On an iPhone: it starts, has sound after a press, and doesn't reload in ten minutes.

## More

Docs: [Unity](https://playertwo.plus/docs/sdk/engines#unity), [Godot](https://playertwo.plus/docs/sdk/engines#godot),
[what isn't bridged](https://playertwo.plus/docs/sdk/engines#not-bridged),
[threads](https://playertwo.plus/docs/hosting#engines-sab), [on a computer](https://playertwo.plus/docs/sdk#desktop),
[pushing a desktop build](https://playertwo.plus/docs#dev-push).
