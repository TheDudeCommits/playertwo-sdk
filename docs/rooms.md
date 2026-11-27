# Rooms: multiplayer with no server of your own

PlayerTwo seats your players in rooms, near them, and your game's pages talk through the room. For games where
cheating matters, the room runs your own code (`room.js`) on PlayerTwo's servers. Rooms are for games hosted on
PlayerTwo (a build you upload or push, or a game already played from its own site that PlayerTwo serves), with PlayerTwo rooms as the game's
multiplayer (the default). Live docs: https://playertwo.plus/docs/sdk#rooms. Types: `Rooms` and `Room` in
[`index.d.ts`](../packages/sdk/index.d.ts); the server side in [`room.d.ts`](../packages/sdk/room.d.ts).

A working example: [`examples/multiplayer-room`](../examples/multiplayer-room). A whole game:
`npm create playertwo-game@latest my-game`.

## Joining

```js
const room = await p2.rooms.join({ mode: "duel", size: 2 });   // a match: the fullest open room near you, or a new one
const mine = await p2.rooms.create({ mode: "duel", size: 4 });  // a private room; friends join it by mine.code
const theirs = await p2.rooms.join({ code: "K7Q2PX" });
const party = await p2.rooms.party();                           // the player's party, and only them
const friends = await p2.rooms.join({ room: friendsRoomId });   // any room by its id

room.id; room.code; room.mode; room.size; room.me; room.host; room.players
room.leave();
```

Modes are names you choose; sizes are 1 to 64 players. A room runs in the Cloudflare location nearest its first
player, and matching seats players in the fullest open room whose first player is within 3,000 km of them (anywhere
when none is). `room.players` has each player's `id` (the same as `p2.player.id`), `handle`, `name`, `picture`,
`face`, `level`, `kind`, `away`, and `team` and `rating` where they apply. A seat refused rejects with a code:
`no-such-room`, `full`, `not-open`, `other-build`, `not-in-party`, `no-party`, `party-too-big`, `bad-room`, `bad-code`,
`bad-teams`, `bad-ask`, `old-build`, `too-many-rooms`, `rooms-off`, `rooms-hosted-only`, `rooms-stopped`, `offline`.
Docs: https://playertwo.plus/docs/sdk#rooms-join

## Teams and party matches

```js
const room = await p2.rooms.join({ mode: "ranked-3v3", size: 6, teams: 2, together: true, skill: true });
room.teams;                                           // 2
room.on("team", (id, team) => moveToSide(id, team));  // room.js moved a player: room.team(id, n)
```

`teams` (2 to 16) splits the size evenly. `together: true` seats the player's whole PlayerTwo party on one team
(seats held 30 seconds while members ask). Docs: https://playertwo.plus/docs/sdk#rooms-teams

## Messages and shared state

```js
room.send("move", { x: 3, y: 1 });               // to everyone else (in a scripted room: to room.js)
room.send("whisper", "gg", { to: otherId });       // to one player, or a list
room.on("message:move", (move, from) => apply(from, move));

room.set("score:" + room.me, 120);                // shared state, a key at a time
room.on("state", (key, value, by) => redraw(key, value));
room.get("round"); room.state; room.owners;

room.isHost();                                      // whoever has been here longest
await room.ping(); room.now(); room.stats();        // ms there and back; the room's clock; { ping, jitter, lane, up, down }
```

Messages are relayed, never kept. The shared state is kept by the room: a late joiner gets all of it. A key belongs
to its first writer (the host may write any key); writing someone else's is refused (`not-yours`). In a scripted room
only `room.js` writes the state. Docs: https://playertwo.plus/docs/sdk#rooms-talk

## Smooth movement: `room.sync`

```js
const sync = room.sync(me.mesh);                  // a THREE.Object3D: position.x, .y, .z and rotation.y
sync.on("join", (id) => sync.bind(id, makeAvatar()));
sync.on("leave", (id) => removeAvatar(id));
// once a frame, after you move:
sync.step();                                      // sends yours, moves everyone else's
```

Options: `{ fields, rate, delay, near, angles, snap, fix }`. `fields` are paths on the object (`["x", "y"]` for a 2D
sprite, the default on a non-three.js object). Fields go out 30 times a second while they change (15 in a match of
more than 16 players). Each other player is drawn a moment in the past on a smooth curve; `delay: "auto"` (the
default) measures that moment per player. `sync.values(id)`, `sync.delay(id)`, `sync.seen(id)`.
Docs: https://playertwo.plus/docs/sdk#rooms-sync

## The fast lane

`room.send(type, data, { fast: true })` is lossy and quick, for updates the next one replaces (where a player aims).
Player to player it goes over a WebRTC data channel through Cloudflare's Realtime network, in rooms of up to 16
without code; otherwise by the room's two sockets in turn, newest wins. Docs: https://playertwo.plus/docs/sdk#rooms-fast

## Your server code: `room.js`

```js
export const tickRate = 20;                                        // 1 to 60
export function onCreate(room) { room.state.set("round", 1); }
export function onStart(room) {}                                   // each time the code starts
export function onJoin(room, player) { room.send("welcome", { id: player.id }); }
export function onMessage(room, player, type, data) {}            // a page's room.send
export function onSync(room, player, values) { return values; }   // a move: values to pass on, or false to drop it
export function onTick(room, dt, inputs) {}
export function onLeave(room, player, why) {}
```

Put `room.js` (one ES module, up to 1 MB) at the root of the build you push; every room of that build runs it on
PlayerTwo's servers, in a sandbox with no network and 100 ms of CPU a call. `room` has `id`, `players`, `player(id)`,
`send(type, data, { to })`, `state.get/set`, `kick`, `close`, `between()`, `past`, `correct`, `confirm`, `objects`,
`data` (yours, kept with the room), `store` (a key-value store: `get`, `set`, `delete`, `keys(prefix, limit)`),
`save(id, data)` (up to 64 KB a player, for good: `player.saved` in any of the game's rooms), `now()`, `log()`,
`teams`, `team`, `result`, `open`, `score`, `trophy`, `record`. Rooms of your build on the same machine share your
module's top-level variables: keep one room's things in `room.data`, or in a Map by `room.id`. The file is taken out
of the build and never served to players; what it throws shows in your studio. Typed with `playertwo-sdk/room`:

```ts
import { defineRoom } from "playertwo-sdk/room";
export const { tickRate, onCreate, onSync } = defineRoom<{ coins: number }>({
  tickRate: 20,
  onCreate(room) { room.data.coins = 8; },
  onSync(room, player, values) { return Math.abs(values["position.x"]) < 18 ? values : false; },
});
```

A game on its own site that PlayerTwo serves pushes its room code alone: `node p2.mjs push dist --game your-game --room`.
Docs: https://playertwo.plus/docs/sdk#rooms-scripted and https://playertwo.plus/docs/hosting#room-code

## Hits judged as the shooter saw them, and corrections

```js
// the page
room.send("shoot", { at: sync.seen(targetId), target: targetId, aim });
// room.js
export function onMessage(room, player, type, data) {
  const where = room.past(data.target, data.at);    // where the shooter saw the target
  if (type === "shoot" && where && hits(data.aim, where)) room.send("hit", { by: player.id, on: data.target });
}
```

`onSync` can drop or change a move, and `room.correct(id, values)` moves a player (a knock-back). Their page is put
right as of the corrected move with their moves since played on top (`fix: "replay"`, the default), and hears
`sync.on("fix", (values, { at, by }) => ...)`. `room.between()` reopens a match in the region nearest its furthest
player when they are far apart. Docs: https://playertwo.plus/docs/sdk#rooms-corrections

## Input-run rooms

```js
// room.js
export const tickRate = 60;
export function onTick(room, dt, inputs) {
  for (const p of room.players) {
    const f = room.data.fighters[p.id];
    step(f, inputs[p.id] ?? null, dt);      // your game's own step
    room.confirm(p.id, f);                  // their state now, for their page
    room.objects.set(p.id, { x: f.x, y: f.y });
  }
}
// the page
const me = room.inputs({ state: { x: 0, y: 0, hp: 100 }, input: readPad, step, smooth: 100 });
// each frame: me.update(); draw(me.view());
```

Each page sends only its inputs, a tick at a time; the room's code runs everyone's, and the page runs its own at once
and starts again from the code's state when they differ (`me.on("fix", ...)`). Docs: https://playertwo.plus/docs/sdk#rooms-inputs

## Server-moved objects

```js
// room.js
room.objects.set("orc:" + i, { x, y: 0, z, ry });   // or a physics body as it is (Rapier, cannon-es, three.js)
room.objects.delete("orc:3");
// the page
const orcs = room.objects();
orcs.on("add", (key, values) => orcs.bind(key, makeOrc()));
orcs.on("remove", (key) => removeOrc(key));
// once a frame: orcs.step();
```

Up to 1,000 a room, 32 value names each. Set them again in `onStart` after a restart.
Docs: https://playertwo.plus/docs/sdk#rooms-objects

## Physics engines

A `room/` folder at the build's root (instead of `room.js`) starts at `room/room.js` and may import other modules and
`.wasm` files, up to 10 MB in all. `node p2.mjs wasm <module.js> <room folder>` turns a package that carries its
WebAssembly as text (Rapier's `-compat` packages) into a module with a `.wasm` beside it. Hooks may be async.
Docs: https://playertwo.plus/docs/sdk#rooms-engines

## Matching by skill, ranked boards

```js
// room.js
room.result([winner.id, [second.id, third.id], last.id]);  // places, best first: Elo ratings move, kept by mode
room.open(false);                                          // a match under way: no one new
room.score(p.id, "ranked-3v3", 1840);                      // on a board only your server may send to
room.trophy(p.id, "first-win");                            // a trophy only your server may give
// the page
const room = await p2.rooms.join({ mode: "ranked", size: 4, skill: true });
```

A player's first rated match in a mode starts from their game rating (1500 if none). Docs:
https://playertwo.plus/docs/sdk#rooms-matching and https://playertwo.plus/docs/sdk#rooms-ranked

## Watching and replays

```js
const live = await p2.rooms.live({ mode: "ranked" });          // public rooms open now, fullest first
const watching = await p2.rooms.watch({ room: live[0].id });   // no seat, can say nothing (room.watching)
const [last] = await p2.rooms.replays();
const replay = await p2.rooms.replay(last.id);                 // a room that plays itself
replay.replay.speed(2); replay.replay.play();                  // pause(), seek(ms), time(), duration
```

A room is kept as a replay when `room.js` calls `room.record()` (or its first player joins with `{ record: true }`),
up to 30 minutes, the newest 200 a game. Up to 64 watchers a room. Docs: https://playertwo.plus/docs/sdk#rooms-watch

## Worlds

```js
const world = await p2.rooms.world("main");                     // kept for good, never closes
const cave = await p2.rooms.world("main", { area: "cave" });    // an area: a room of its own, up to 256 players
const sync = room.sync(me.mesh, { near: 80 });                  // in a crowd: those within 80 every tick
```

A world keeps its shared state, and a scripted world its `room.data` and `room.store`, while no one is in it. It plays
the live build: a page on an older build hears `close` with `"update"`. Docs: https://playertwo.plus/docs/sdk#rooms-worlds

## Voice chat

```js
await room.voice.join();                  // asks for the microphone
room.on("speaking", (id, on) => glow(id, on));
room.voice.mute(true); room.voice.isMuted(); room.voice.speaking(id); room.voice.volume(id, 0.3);
await room.voice.join({ mic: stream });   // a MediaStream your page has already
room.voice.leave();
```

Through Cloudflare's Realtime network, in any room, up to 24 in voice. Fails with `no-mic`, `voice-full` or
`no-voice` (on localhost). Players who blocked each other on PlayerTwo never hear each other.
Docs: https://playertwo.plus/docs/sdk#rooms-voice

## A bad connection, on purpose

```js
p2.rooms.simulate({ lag: 150, jitter: 30, loss: 0.02 });
p2.rooms.simulate(null);
// or the page's address with ?p2-net=150,30,0.02
```

Works on PlayerTwo and on localhost, this page only. Docs: https://playertwo.plus/docs/sdk#rooms-simulate

## Events

`room.on(type, fn)` returns a function that stops listening.

| Event | With | When |
| --- | --- | --- |
| `join` | player | Someone came in |
| `leave` | player, why | Someone left (`"left"`) or didn't come back in time (`"dropped"`) |
| `away` / `back` | player | Their connection dropped (seat held 20 s) / they came back |
| `host` | id | The host changed |
| `team` | id, team | The room's code moved a player to another team |
| `state` | key, value, by | A key changed (null: taken away) |
| `message` | type, data, from | Any message; `message:<type>` hears one type (`from` is null for room.js) |
| `reconnecting` / `reconnected` | | Your connection dropped / the SDK got your seat back |
| `moved` | id | The room's code reopened it nearer far-apart players (`room.between()`) |
| `voice` | id, in | Someone came into voice or left it |
| `speaking` | id, on | Someone started or stopped speaking |
| `close` | why | You're out (`"update"`: a world moved to a newer build; reload) |
| `error` | error | A refusal, such as `not-yours` |

## Releases

A room is for one build. A page on a new build is only seated with others on that build; matches running when you
push play on to the end. A page on a build PlayerTwo no longer keeps is told to reload (`old-build`).

## Your rooms' connections, for your agent

`GET https://playertwo.plus/api/v1/agent/games/<slug>/rooms` with an agent key, or the MCP tool `get_rooms`: rooms and
players now by build, and the last minute's ping, p90, jitter, bytes a second, corrections, rewinds and drops.
Read-only, 60 a minute. Docs: https://playertwo.plus/docs/sdk#rooms-stats

## Limits

| What | Limit |
| --- | --- |
| Players | 1 to 64 a room; 256 an area of a world |
| Messages | 16 KB each; 60 a second a player, bursts of 120 (inputs: 130 a second of their own) |
| Shared state | 96 KB and 512 keys a room |
| A dropped seat | held 20 seconds |
| A room | closes a minute after its last player leaves, or after 6 hours; a world never |
| Seats | 30 a minute a session; 500 rooms open at once a game |
| room.js | 1 MB, or a room/ folder of 10 MB with .wasm; 100 ms of CPU a call; 1 to 60 ticks a second; no network |
| room.save | 64 KB a player, kept for good |
| room.objects | 1,000 a room, 32 names for their values |
| Voice | 24 in voice a room |
| Watching | 64 a room |
| Replays | 30 minutes each, the newest 200 a game |
| room.score, room.trophy | 500 waiting a room, sent a hundred at a time; 3,000 a minute a game |

Docs: https://playertwo.plus/docs/sdk#rooms-limits

## What each player owns of your store

In a game that sells, every player your `room.js` sees carries `player.owned` (`{ products, counts, refs }`), read as
they take their seat and again when they buy in the room (`onOwned`). `room.owned(id)` and `room.owns(id, keyOrRef)`
read it with no call out, so a room can refuse a look a player doesn't own (rooms r29). Docs:
https://playertwo.plus/docs/sdk#rooms-scripted
