---
name: playertwo-netplay
description: Makes online play feel local and stay fair. Covers who decides what happened, prediction, interpolation, lag compensation, rewinding, matching simulations, cheating and players who leave, shown with PlayerTwo rooms. Use when building or fixing multiplayer, when players rubber-band or hits don't count, when two screens disagree, or when choosing between a relay, a scripted room and rollback.
license: MIT
---

# Netplay

The delay is real. Netplay is choosing where to hide it, and never hiding it from the person it hurts.

This skill is about how to build it. For every call and its limits see `playertwo-rooms` and
https://playertwo.plus/docs/sdk#rooms

## 1. Choose who decides

| Your game | Use | Why |
| --- | --- | --- |
| friends building, party games, turns | a room without code, pages send to each other | least work; anyone could cheat |
| shooters, races, scores that count | a room with `room.js` deciding | one referee nobody can edit |
| fighters, few players, tight timing | inputs run by the room and by each page | your own moves answer at once, the same rules on both sides |

Write one sentence for each kind of event: "A hit counts when ___ says so." If two places can say so, two screens will
disagree.

## 2. Make the simulation repeatable first

You can't rewind or compare a simulation that doesn't repeat. Before any network code:

- Fixed steps. No clock, no `Math.random`, no leftovers from the last match inside a step.
- **`Math.sin`, `cos`, `atan2`, `exp`, `log` and `pow` with fractions may differ in the last digit between browsers.** Plus,
  minus, times, divide and `Math.sqrt` don't. In our sword game 45 of 180 duels came apart between Chrome and Node. With
  our own versions of those functions, none did. Make a test that fails when it finds them in the simulation's files.
- Everything that changes the result is in one state you can copy.

[helpers/rewind-check.mjs](helpers/rewind-check.mjs) proves it in Node: it plays a match, plays it again in the same page,
then again while rewinding and replaying after every single tick.

```js
import { rewindCheck } from "./helpers/rewind-check.mjs";
const r = rewindCheck({ start, step, save, load, inputs: (tick) => script[tick] }, { ticks: 3600, back: 8 });
if (!r.ok) throw new Error(`parted at tick ${r.parted}: ${r.what}`);
```

The second pass matters. A counter kept outside the state gives the same result in a fresh page and a different one after
part of another duel.

## 3. Your own player: predict

Act on the press at once, send it, and correct quietly if the room disagrees.

```js
// the page
import { step, fresh } from "./rules.js";          // the same file room.js uses
const room = await p2.rooms.join({ mode: "duel", size: 2 });
const mine = room.inputs({ state: fresh(), input: readPad, step, rate: 60, smooth: 100 });
function frame() { mine.update(); draw(mine.view()); requestAnimationFrame(frame); }
```

- `step` is the same file on both sides.
- Never correct by jumping. Ease it out over about 100 ms, unless it is over a couple of metres.
- Log how often you are corrected and by how far. Small and eased is normal, above all when two players touch. Large ones
  while running alone mean the two sides follow different rules.

https://playertwo.plus/docs/sdk#rooms-inputs

## 4. Everyone else: interpolate

You only know where others were. Draw them slightly in the past, between two real updates, and never guess far ahead.

```js
const sync = room.sync(me, { fields: ["x", "y", "z", "yaw"], angles: ["yaw"], snap: 5 });
sync.on("join", (id) => sync.bind(id, spawnOther(id)));
sync.on("leave", (id) => removeOther(id));
function frame() { sync.step(); draw(); requestAnimationFrame(frame); }
```

The room picks the delay by itself, about 60 to 90 ms for players near each other. Teleports longer than `snap` jump
instead of gliding.

**Two bodies in contact are the exception.** At 100 ms, an interpolated opponent stood 35 to 39 cm inside our fighter; at
200 ms, 68 to 82. Predict bodies within reach with the same step, interpolate the far ones.

## 5. Hits: judge what the shooter saw

The shooter aims at the past. Send the moment they were looking at, and let the room look back.

```js
// the page
room.send("shoot", { target, at: sync.seen(target), aim });
```

```js
// room.js
import { hits } from "./rules.js";
export const rewindMax = 250;                       // no further back than this, in ms
export function onMessage(room, player, type, data) {
  if (type !== "shoot" || typeof data?.target !== "string" || !Number.isFinite(data.at)) return;   // a page can send anything
  const where = room.past(data.target, data.at);
  if (where && hits(data.aim, where)) room.send("hit", { by: player.id, on: data.target });
}
```

- Limit how far back it may look. Too far, and people are shot after they reached cover.
- Show the shooter a small effect at once, and the confirmed mark when the room answers. Never take a kill back.
- For blades and fists, look at the defender as well: a guard raised on their screen in time should count.

https://playertwo.plus/docs/sdk#rooms-scripted

## 6. Rolling back

For fighters, both pages run both players, guess the other's input ("the same as last tick"), and replay when the real one
comes.

- Up to about 8 ticks back. Beyond that, add input delay instead of guessing further. In our sword game, raising the delay
  only over 180 ms, and letting go under 160, took visible snaps from 491 a machine-minute to 47 at 220 ms.
- Sounds, sparks and trophies come from ticks that can't change any more, or can be called off.
- Compare a hash of the state every 6 ticks. Round numbers first (we use five decimals): the last bit made us see 27
  splits in 20 seconds that weren't there.
- On a split, take the room's state, keep both inputs, and report the tick. It is a fault in the rules, not the network.
- Start the clock when both pages have loaded. Our quicker one heard nothing for eight seconds and closed the duel.

## 7. Don't trust the page

- The page sends wishes ("fire", "go left"), never results ("I hit", "I have 500 gold").
- Check range, rate and line of sight in `room.js`. `onSync` may correct or refuse a move.
- Scores and trophies that count are given by the room: `room.score`, `room.trophy`.
- Don't send what a player shouldn't know. If a hidden enemy's place is in the message, someone will draw it.

## 8. Spend little

A page may send 60 messages a second in a room. Six small ones a frame is far past that, and the rest are refused. Put a
tick's news in one message, send what changed, and round it: centimetres and tenths of a degree are enough. Listen for the
room's `error` event, and say it in the console: in one of our games refused messages went unseen until we did.

## 9. People leave

| What happens | Do |
| --- | --- |
| connection drops | the seat is held 20 s: show "reconnecting", let a bot or the last input carry on |
| they are gone | tell the others, fill with a bot or end fairly; the one who stays never loses for it |
| the host's page goes, in a room without code | another becomes host: every page must be able to take over from the shared state |
| tab hidden | browsers slow it to a crawl: a hidden page must not host; leave matching after 30 s |
| two versions of the game | don't let them meet: pass your protocol number as `net` when you join |

https://playertwo.plus/docs/sdk#rooms-events

## 10. Test on a bad line

```js
p2.rooms.simulate({ lag: 150, jitter: 30, loss: 0.02 });     // or add ?p2-net=150,30,0.02 to the address
```

Play at 0, 80, 150 and 250 ms with 2% lost, two real browsers, in a real room. Simulating it all in one page is quicker
and not enough: every test of ours passed that way while each real match froze, because messages the room held back were
never acknowledged. https://playertwo.plus/docs/sdk#rooms-simulate

## Before you call it done

- [ ] `rewindCheck` passes over a minute of real inputs.
- [ ] The same inputs give the same hash in Chrome, Firefox, Safari and Node.
- [ ] At 150 ms: own moves instant, others smooth, a clean shot counts.
- [ ] Pull the cable at every stage: matching, countdown, play, results.
- [ ] A page that lies about hits, speed and score gets nothing.
