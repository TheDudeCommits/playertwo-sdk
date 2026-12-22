# Room code

`room.js` at the root of the build runs once for each room on PlayerTwo's servers. On localhost, the first tab runs it.
Types: `import("playertwo-sdk/room").Room` in a comment, or `defineRoom` from `playertwo-sdk/room` if you bundle it.

## The hooks

| Export | When |
| --- | --- |
| `tickRate` | How many times a second `onTick` runs, 1 to 60 |
| `roomVersion` | Builds that say the same one meet. A plain string in the file, not a variable |
| `onCreate(room)` | The room opened |
| `onStart(room)` | The code started: the first time, and again after a restart. Set `room.objects` again here from `room.data` |
| `onJoin(room, player)` | `player.bot` for a bot, `player.took` when they took a bot's seat, `player.saved` from `room.save` |
| `onLeave(room, player, why)` | `"left"`, `"dropped"`, `"kicked"`, `"replaced"` |
| `onMessage(room, player, type, data)` | A page sent something |
| `onSync(room, player, values)` | Their movement, before anyone gets it. Return it, a changed copy, or `false` |
| `onTick(room, dt, inputs)` | The world moves |
| `onOwned(room, player, owned)` | They bought something while here |
| `onStale(room, player, tried)` | A `room.save` was refused: another room saved them since |

What survives a restart: `room.data`, `room.state`, `room.store`. What doesn't: module variables and `room.objects`.

## Movement you don't trust

```js
const SPEED = 9;                                    // units a second, a little over the real top speed
export function onSync(room, player, v) {
  const last = room.past(player.id);                // where they were, by field name
  if (!last) return v;
  const far = Math.hypot(v["position.x"] - last["position.x"], v["position.z"] - last["position.z"]);
  return far > SPEED * 0.5 ? false : v;             // half a second of running in one update: drop it
}
```

A dropped move is put right on that player's page by itself. On the page, `sync.on("fix", (values) => ...)` is where you
set their speed to zero. Watch `fixes` in `get_rooms`: more than a few a minute for each page means your check is too tight, and
honest players on bad lines are being pulled back.

To push a player (knocked back, teleported): `room.correct(id, { "position.x": 4 })`.

## Hits as the shooter saw them

```js
// the page: when they fire
room.send("shoot", { target: targetId, at: sync.seen(targetId), aim });
// room.js
export function onMessage(room, player, type, data) {
  if (type !== "shoot") return;
  const where = room.past(data.target, data.at);    // up to a second back
  if (where && hits(player, data.aim, where)) damage(room, data.target, 20);
}
```

Check the fire rate and the ammunition here too. The page says what it wants; the room says what happened.

## Every input on the server

For fighting, racing and ball games. The page and the room run the same `step` function. The page shows the result at
once; when the server disagrees, the page goes back and runs its inputs again.

```js
// room.js
import { step } from "./fight.js";                    // the very file the page uses
export const tickRate = 60;
export function onJoin(room, p) { (room.data.f ??= {})[p.id] = { x: 0, y: 0, hp: 100 }; }
export function onTick(room, dt, inputs) {
  for (const p of room.players) {
    const f = room.data.f[p.id];
    step(f, inputs[p.id] ?? null, dt);                // null: their input didn't come in time
    room.confirm(p.id, f);
    room.objects.set(p.id, { x: f.x, y: f.y });       // where everyone else draws them
  }
}
// the page
const mine = room.inputs({ state: { x: 0, y: 0, hp: 100 }, input: readPad, step, smooth: 100 });
mine.update();                                        // each frame
draw(mine.view());
```

`step` must give the same answer for the same input: no `Math.random`, no `Date.now`, no reading the DOM. Pass a seed in
the state when you need chance.

A `room/` folder takes `room.js` and its other files, up to 10 MB, with `.wasm` for physics:
`node p2.mjs wasm node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs room/`. Keep one physics world a room, in a `Map`
by `room.id`.

## Things the room moves

```js
// room.js
room.objects.set("orc:3", { x, y: 0, z, ry });        // or a Rapier body as it is
room.objects.delete("orc:3");
// the page
const orcs = room.objects();
orcs.on("add", (key) => orcs.bind(key, makeOrc()));
orcs.on("remove", (key) => removeOrc(key));
orcs.step();                                          // each frame
```

Up to 1,000 a room. In a big map set `export const near = 80`: things further away go once a second.

## Results that count

```js
function finish(room, winner, loser) {
  if (room.data.over) return;
  room.data.over = true;                              // once
  room.result([winner.id, loser.id]);                 // places, best first; moves ratings
  if (room.made !== "match") return;                  // not in private rooms: friends could farm it
  room.score(winner.id, "ranked", winner.rating);     // onto a board only the server may write
  room.trophy(winner.id, "first-win");
}
```

Ratings start at 1500 for each mode and move only in matched rooms. Bots are left out. `room.open(false)` while a match is
on keeps new people out; `room.open(true)` lets them fill a place.

## Keeping a player's things

`room.save(player.id, data, { rev: player.savedRev })` keeps up to 64 KB for good. `player.saved` has it in any of the
game's rooms. With `rev`, a save from an older copy is refused and `onStale` hears it: merge, and save again.

## Chat

```js
if (type === "chat") {
  const { text } = room.clean(String(data).slice(0, 200));
  const to = room.players.filter((p) => !room.blocked(player.id, p.id)).map((p) => p.id);
  room.send("chat", { from: player.id, text }, { to });
}
if (type === "report") room.report(data.player, { reason: data.reason, text: data.said, by: player.id });
```

All three parts, every time: words cleaned, blocked players apart, a way to report. Players here may be 13. Say in the
listing that the game has "talking with strangers online".

## Looks they own

`room.owns(player.id, "ember-cloak")` before you let anyone wear it. It is read as they sit down and again when they buy.

## Replays and watching

`room.record(true)` keeps the room as a replay, up to 30 minutes. On the page `p2.rooms.replays()` lists them and
`p2.rooms.replay(id)` answers a room that plays itself: draw it with the same code as a live one. `p2.rooms.watch({ room })`
is a live one with no seat. Anything sent to everyone is in the replay, chat too, so send chat with `{ to }`.

## When it goes wrong

- `room.log(...)` goes to the room's log in the studio. Errors thrown in a hook are there too.
- A call has 250 ms of CPU. Over 60 ms is told as slow. A tick at 20 a second should take under 5.
- If a room starts and nothing answers, the build has no `room.js` at its root. Look in `dist/`.
