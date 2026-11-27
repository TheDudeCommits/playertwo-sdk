# Getting started with PlayerTwo

[PlayerTwo](https://playertwo.plus) is a game store and a launchpad. Games are sold (or free) to play in the browser
or download, and raises let players back a game while it is made, paid to its developer stage by stage as they post
proof. A web game hosted on PlayerTwo plays in PlayerTwo's player at its own address, `https://<slug>.playertwo.cc/`,
and gets trophies, XP and levels, stats, leaderboards, cloud saves, presence, invites, in-game purchases and
multiplayer rooms through PlayerTwo's game SDK.

Live docs: https://playertwo.plus/docs/sdk. This file is the short path from nothing to a game on PlayerTwo.

## 1. Start a game

From an empty folder:

```
npm create playertwo-game@latest my-game
cd my-game
npm install
npm run dev
```

That is a small multiplayer Three.js game (Vite) with PlayerTwo's SDK, rooms and a server-side `room.js`. Open the
address `npm run dev` prints in two tabs: on localhost the SDK's stand-in answers every call, each tab is a player,
and the first tab runs `room.js`.

Or add the SDK to a game you have:

```html
<script src="https://playertwo.plus/sdk/v1.js"></script>
```

```
npm install playertwo-sdk
```

```ts
import { init } from "playertwo-sdk";
const p2 = await init();   // the same as PlayerTwo.init() from the script tag
```

## 2. Call the SDK

```js
PlayerTwo.init()
  .then(async (p2) => {
    console.log(p2.player?.name, "level", p2.player?.level);
    await p2.trophies.unlock("first-win");
  })
  .catch((e) => {
    /* not on PlayerTwo (e.code is "not-on-player-two"): the game plays without trophies or saves */
  });
```

Where the SDK is (`PlayerTwo.env`, also `p2.env`):

| `env` | Where | What answers |
| --- | --- | --- |
| `"p2"` | In PlayerTwo's player, or the PlayerTwo app | PlayerTwo |
| `"local"` | On localhost | A stand-in, from memory: build without PlayerTwo |
| `"disabled"` | Anywhere else | Nothing: `init()` rejects after 1.5 s with `not-on-player-two` (or, with `{ required: true }`, the page says "Play this on PlayerTwo" and stops) |

On localhost, tell the stand-in your trophies (it refuses keys it doesn't know, as PlayerTwo would):

```js
const p2 = await PlayerTwo.init({
  local: { trophies: [{ key: "first-win", name: "First win", tier: 1 }] },
});
// local: true (or { force: true, trophies }) uses the stand-in wherever the game runs
```

Trophies, leaderboards, add-ons and products are made in your studio on playertwo.plus (or by your agent), each with
the key your code uses.

## 3. Put it on PlayerTwo

1. Submit the game at https://playertwo.plus/submit with a zip of the build (up to 5 GB unpacked). That gives it
   its slug, the `your-game` in `playertwo.plus/game/your-game`.
2. Make an agent key in your studio, under Agents (`p2_agent_...`, shown once).
3. Push the build folder:

```
npm run build
curl -fsSLO https://playertwo.plus/cli/p2.mjs
P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game --version 1.0.0
```

The game plays at `https://your-game.playertwo.cc/` with no code changes: PlayerTwo puts the SDK in its page. Each
push sends only the files PlayerTwo doesn't have yet. See [hosting.md](./hosting.md) and [cli.md](./cli.md).

You, your team and your playtesters play in test mode (`p2.test` is true): every call works, rooms and voice too,
nothing is paid, and what you earn is kept apart. Your studio can wipe your test unlocks, stats and scores.

## Next

- Every call: [sdk.md](./sdk.md)
- Multiplayer: [rooms.md](./rooms.md)
- Selling inside the game: [purchases.md](./purchases.md)
- What PlayerTwo keeps: [fees.md](./fees.md)
- Working through an AI agent (MCP): [agents-and-mcp.md](./agents-and-mcp.md)
