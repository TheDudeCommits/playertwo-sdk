# p2: Player Two's CLI

One file, `p2.mjs`, served at https://playertwo.plus/cli/p2.mjs. Node 20 or later, nothing to install. It starts a new
game from one of Player Two's starters, and puts a game's web build on Player Two, sending only the files Player Two
doesn't have yet: a build of gigabytes goes up once, and every push after that sends what changed.

```
curl -fsSLO https://playertwo.plus/cli/p2.mjs
node p2.mjs            # prints its usage
```

The agent key (`P2_AGENT_KEY`) is made in your studio on playertwo.plus, under Agents. Live docs:
https://playertwo.plus/docs/hosting#push.

## new

```
node p2.mjs new <folder> [--starter threejs] [--site https://playertwo.plus]
```

Starts a new game in `<folder>` (new or empty) from a starter, the same as `npm create playertwo-game@latest`. Starters:
`threejs`, a small multiplayer game with rooms.

## push

```
P2_AGENT_KEY=p2_agent_... node p2.mjs push <folder> --game <slug> [--version 1.4.0] [--entry index.html] [--note "..."] [--post] [--testers] [--site https://playertwo.plus]
```

Puts the web build in `<folder>` on Player Two as `<slug>`'s. It plays at `https://<slug>.playertwo.cc/`, in Player
Two's player, and players get it on their next page load. The game must be on Player Two first (submit it at
https://playertwo.plus/submit).

| Flag | What it does |
| --- | --- |
| `--game <slug>` | The game, by its address on Player Two (`playertwo.plus/game/<slug>`). Required. |
| `--version 1.4.0` | What the build is called: up to 32 characters of letters, digits, dots, dashes, plus signs and spaces, starting with a letter or a digit. Left out, the build is called by its number in the game's builds. |
| `--entry index.html` | The page the game opens at, if it isn't `index.html`. |
| `--note "What changed"` | A few words on the build (up to 1,000 characters), shown with it in your studio. |
| `--post` | Also puts the note on the game's Updates as a release post once the build is live (its first line is the title). |
| `--testers` | To the game's testers first: its players keep the live build until you make this one live. |
| `--site <url>` | Another Player Two site (also `P2_SITE`). |

Left out: `.git`, `.DS_Store` and the like, and symbolic links. Stopped half way, run it again: the same files are the
same build, and only what hasn't arrived is sent.

```
Hashing 2,914 files (412.6 MB)...
Build 6f1d0c9a2b7e4f3a8c5d1e0b: sending 38 files (21.4 MB); 2,876 files Player Two has already.
sent 38 of 38 files, 21.4 MB of 21.4 MB
Live: https://your-game.playertwo.cc/ (build 1.4.0)
```

## push --room

```
P2_AGENT_KEY=p2_agent_... node p2.mjs push <folder> --game <slug> --room [--note "..."]
```

For a game on its own site that Player Two serves: sends only the folder's `room.js` (or its `room/` folder), the code
its rooms run on Player Two's servers. It is never served; rooms opened from then on run it.
Docs: https://playertwo.plus/docs/hosting#room-code

## wasm

```
node p2.mjs wasm <module.js> <room folder>
```

Copies a module that carries its WebAssembly inside it (Rapier's `-compat` packages, say) into your build's `room/`
folder, with the WebAssembly beside it as a `.wasm` file, so a room on Player Two's servers can run it.
Docs: https://playertwo.plus/docs/sdk#rooms-engines

## Limits

A pushed folder: up to 5 GB and 20,000 files, 512 MB a file. The three HTTP calls `push` makes are in
[hosting.md](./hosting.md#the-three-calls).

## In CI

```yaml
- run: curl -fsSO https://playertwo.plus/cli/p2.mjs && node p2.mjs push ./dist --game your-game
  env: { P2_AGENT_KEY: "${{ secrets.P2_AGENT_KEY }}" }
```
