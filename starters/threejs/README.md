# Press Start: a multiplayer Three.js starter for PlayerTwo

Everyone in the room runs around one arena. Coins appear, players grab them, and the first to 15 points wins the
round. Movement is smoothed, the server checks it, and the scoreboard can't be faked. You don't run a server for any
of this: PlayerTwo seats the players in rooms, and your `room.js` runs on PlayerTwo's servers, one copy per room.

```
npm install
npm run dev            # open the address it prints in two tabs: each tab is a player
npm run build          # the game, ready to push, in dist/
curl -O https://playertwo.plus/cli/p2.mjs
P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game
```

Node 20.19 or later. Rooms are for games hosted on PlayerTwo.

## Multiplayer in four steps

**1. Put the game on PlayerTwo.** Submit it at [playertwo.plus/submit](https://playertwo.plus/submit), which gives it its
address (`your-game`). Then make an agent key in your studio, under Agents, for `p2 push`.

**2. Write `p2.rooms.join`, `room.send` and `room.on`.**

```js
const p2 = await PlayerTwo.init();
const room = await p2.rooms.join({ mode: "arena", size: 16 });   // the fullest open room, or a new one

room.send("emote", "wave");                                      // a message to the room
room.on("message:emoted", ({ id, kind }) => showEmote(id, kind));  // and what comes back

const sync = room.sync(myMesh, { fields: ["position.x", "position.y", "position.z", "rotation.y"], rate: 20, delay: 100, angles: ["rotation.y"] });
sync.on("join", (id) => sync.bind(id, makeMesh(id)));            // everyone else's mesh, moved for you
// every frame: sync.step();
```

**3. Test with two tabs on localhost.** `npm run dev`, then open the page twice. With no PlayerTwo around, the SDK's
stand-in makes each tab a player, and the first tab runs `room.js` as the server. Put two windows side by side: a
hidden tab stops sending.

**4. Push.** `npm run build`, then `node p2.mjs push dist --game your-game`. The rooms just work, your studio shows them
live, and a release never mixes versions: players on the new build only meet players on the new build, and matches
already running play on to the end.

## What's where

| File | What it is |
| --- | --- |
| `index.html` | The page and its HUD. It loads PlayerTwo's SDK (on PlayerTwo it is already in the page). |
| `src/main.js` | The game: the scene, the capsules, the input, and the room. |
| `room.js` | The room's server half: coins, scores, rounds, and a check on every player's movement. |
| `vite.config.js` | Copies `room.js` into `dist/` as it is, beside the page. |

## The room's server: room.js

`room.js` is an ES module at the root of the build. PlayerTwo runs one copy for each room, and in a room with a
`room.js` only the script writes the shared state. Export what you need:

```js
export const tickRate = 20;                                     // onTick calls a second (1 to 60)
export function onCreate(room) {}                               // room.data is yours to keep things in
export function onJoin(room, player) {}                         // player: { id, handle, name, level }
export function onLeave(room, player, why) {}
export function onMessage(room, player, type, data) {}          // what a page sent with room.send
export function onSync(room, player, values) { return values; } // a player's movement: return false to drop it
export function onTick(room, dt) {}                             // dt in seconds
```

`room` has `players`, `player(id)`, `send(type, data, { to })`, `state.get(key)`, `state.set(key, value)`,
`kick(id, why)`, `close(why)`, `data`, `now()` and `log(...)`.

Here it keeps the coins in `room.state` (`"coins"`), adds up the points in `"scores"`, and tells the pages when a coin
is taken (`"coin"`), a round is won (`"win"`) and the next starts (`"round"`). `onSync` drops a position that moved
faster than a player can run, and sends that player `"snap"` to put them back. A coin goes to whoever's *checked*
position reaches it, so a page that lies about where it is gets nothing.

## Movement: room.sync

`room.sync(object, options)` sends the `fields` of your object `rate` times a second on the room's fast lane, and moves
each bound object to where its player was `delay` ms ago, smoothly. `angles` are fields that wrap around, so a turn
from 179 to -179 degrees goes the short way. Call `sync.step()` once a frame, after you move.

`src/main.js` also shows a coin as taken the moment you touch it, and puts it back if `room.js` doesn't agree.

## Make it yours

- **Change the rules** in `room.js`: `GOAL`, `COINS`, `SPEED`, `ARENA`. Keep `ARENA`, `SPEED` and `REACH` the same in
  `src/main.js`.
- **Private rooms:** `p2.rooms.create()` gives a room with a six-letter `room.code`; friends join with
  `p2.rooms.join({ code })`. `p2.rooms.party()` is the player's party.
- **Trophies and leaderboards** are a call each: `p2.trophies.unlock("first-win")`, `p2.scores.submit("coins", 15)`.

Docs: [the SDK](https://playertwo.plus/docs/sdk), [rooms](https://playertwo.plus/docs/sdk#rooms),
[hosting and p2 push](https://playertwo.plus/docs/hosting). Everything else a game can use, a card each with its code:
[the Dev Sheet](https://playertwo.plus/dev-sheet).

## Licence

This starter is MIT-licensed (Copyright (c) 2026 PlayerTwo): copy it, change it and ship your game under any terms
you like. Its `package.json` names no licence, since it is your game's now.
