---
name: playertwo-rooms
description: Add multiplayer to a browser game with PlayerTwo's rooms, with no server of your own. Covers matches and modes, private codes, party rooms, bots that fill seats, smooth movement, room code that decides on the server, ratings, voice, chat, replays, worlds, and testing on a bad line. Use when a game needs online play, matchmaking, a lobby, bots, or cheat-proof scores.
license: MIT
---

# Multiplayer rooms

PlayerTwo seats players in a room near them, and their pages talk through it. Rooms are free and need no account of yours
anywhere. They work for games PlayerTwo hosts, and on localhost between two browser tabs.

This skill is the calls and their traps. For what makes netcode feel good, read `playertwo-netplay` as well.

## 1. Choose who decides

| Your game | Use | Why |
| --- | --- | --- |
| Co-op, party games, drawing, turn games among friends | No room code. Pages send, the host page keeps time | Least to write |
| Anything ranked, with hits, loot or scores that count | `room.js`: your code in the room on PlayerTwo's servers | A page can be changed by its player |
| Fighting, racing, football: every input matters | `room.js` with `room.inputs` | The server runs the same step as the page |
| A town, a shared map | `world.js` and `p2.rooms.world` | One place kept for good |

Decide this first. Moving from page-decided to room-decided later means writing the game's rules again.

## 2. Join

```js
const room = await p2.rooms.join({
  mode: "duel", size: 2,
  bots: { after: 20, replace: true },   // empty seats filled after 20 s; a person arriving takes a bot's seat
});
```

| You want | Call |
| --- | --- |
| A match with anyone | `p2.rooms.join({ mode, size })` |
| Teams, a party kept together, similar skill | `p2.rooms.join({ mode, size: 6, teams: 2, together: true, skill: true })` |
| A private room with a code | `p2.rooms.create({ mode, size })`, then show `room.code` |
| Join by that code | `p2.rooms.join({ code: "K7Q2PX" })` |
| A friend's room | `p2.rooms.join({ room: id })` |
| The player's party, alone | `p2.rooms.party()` |

**Every mode needs a way to play with one person online.** Most of the day your mode's queue is empty. Bots after 10 to 20
seconds, a solo mode while waiting, or both. Show the wait with `room.botsAt`, in the room's clock (`room.now()`).

**Let friends in.** Put the room where friends see it, and give links to it:

```js
p2.presence.set("Duel, 3 to 2", { join: { room: room.id } });   // a Join button for friends; up to 80 characters
const link = await p2.invite({ room: room.id });                // a link; p2.params.room for whoever opens it
```

At start-up, `p2.params?.room` means "take me there". Try it, and if it is refused fall back to a normal match:

```js
const gone = ["no-such-room", "full", "not-open", "other-build", "not-in-party"];
const room = await p2.rooms.join({ room: p2.params.room }).catch((e) => {
  if (gone.includes(e.code)) return p2.rooms.join({ mode: "duel", size: 2 });
  throw e;
});
```

**Bots stand still until you move them.** PlayerTwo seats them and gives them a name and a face; the thinking is yours. With
room code, `room.move(id, values)` in `onTick`. Without it, the host's page: `room.sync(botObject, { as: bot.id })`. They
never move ratings, boards or trophies.

**Parties.** `p2.party.get()` says who the player came with. `p2.party.on("lead", fn)` hears the party's leader start
something. With `together`, each member's page asks for itself within 30 seconds of the first.

## 3. Movement

```js
const sync = room.sync(me.mesh);                         // a three.js object: position and rotation.y
sync.on("join", (id) => sync.bind(id, makeAvatar(id)));  // someone's first update: give it a body
sync.on("leave", (id) => removeAvatar(id));
// in the frame loop:
sync.step();                                             // sends yours, moves everyone else's
```

- Other fields: `room.sync(target, { fields: ["position.x", "position.y"], angles: ["rotation.y"] })`.
- Others are drawn a little in the past, so they stay smooth. `sync.delay(id)` says how much.
- For shots, send `sync.seen(targetId)`: the time the shooter saw. Room code looks the target up at that time.
- A teleport: `snap` in the options is how far a jump must be to land at once and not slide.
- In TypeScript give `room.sync` an empty `{}` when you have no options: the types of 0.2.24 ask for one.

## 4. Messages and state

```js
room.send("emote", { n: 2 });                    // to everyone else
room.send("whisper", "gg", { to: otherId });
room.send("aim", { x, y }, { fast: true });      // may be lost: only for what the next one replaces
room.on("message:emote", (data, from) => showEmote(from, data.n));

room.set("ready:" + room.me, true);              // state: everyone has it, late joiners too
room.on("state", (key, value) => redraw(key, value));
```

- **State is what is true now. Messages are what happened.** A late joiner gets state and never old messages. If a score
  lives only in messages, the late joiner sees 0 to 0.
- With no room code, `room.isHost()` is true on one page: whoever has been here longest. That player may close the tab mid-game,
  so keep what the host needs in the room's state, and start again from it on `room.on("host", fn)`.
- With `room.js`, only the room's code writes state.

## 5. Room code

A file named `room.js` at the root of the build. It is a plain module, pushed as it is.

```js
export const tickRate = 20;
export const roomVersion = "1";
export function onCreate(room) { room.data.score = {}; }
export function onJoin(room, player) { room.data.score[player.id] ??= 0; }
export function onMessage(room, player, type, data) {
  if (type === "take" && canTake(room, player, data)) {
    room.state.set("score:" + player.id, ++room.data.score[player.id]);
  }
}
```

The rules that catch people:

1. Many rooms share one copy of the module. **Never keep a room's things in a module variable.** Use `room.data`.
2. Check every message as if a stranger wrote it: types, ranges, whose turn it is, whether they are near enough.
3. No network calls. `room.score` and `room.trophy` are how results leave.
4. Bundlers skip `room.js`. Copy it to the build's root in your build script, and check it is there.

Everything else is in `references/room-code.md`: movement checks, hits as the shooter saw them, input-run rooms, objects,
saves, ratings and replays. `helpers/room-test.mjs` runs your `room.js` in Node, with fake players, in milliseconds.
`helpers/duel-room.js` is a full small match to start from.

## 6. When the line drops

Handle these four, or players will call your game broken:

```js
room.on("away", (p) => fade(p.id));              // their line dropped; the seat is held 20 seconds
room.on("back", (p) => unfade(p.id));
room.on("reconnecting", () => showReconnecting());
room.on("close", (why) => (why === "left" ? toMenu() : toMenuWith("The room closed")));
```

Keep your drawing loop running through `reconnecting`. When your player leaves on purpose, call `room.leave()`.

## 7. Voice

```js
muteButton.onclick = async () => {
  try { await room.voice.join(); } catch (e) { say(e.code === "no-mic" ? "Allow the microphone" : "No voice here"); }
};
room.on("speaking", (id, on) => glow(id, on));
```

Ask only from a press, never on joining. Voice isn't there on localhost or in Discord (`no-voice`), and holds 24 a room.

## 8. Try it

1. Two tabs on localhost, side by side in two windows. A hidden tab stops sending.
2. A bad line: add `?p2-net=150,30,0.02` to the address, or `p2.rooms.simulate({ lag: 150, jitter: 30, loss: 0.02 })`.
   Play a full match at that. If it isn't fun, fix that before anything else.
3. A party: `?p2-party`, and `?p2-party=lead` for the leader.
4. Two browsers signed in as two players, or your agent's test players, on a real build.
5. Close a tab in the middle of a match. Come back within 20 seconds. Then don't come back.
6. After release, `get_rooms` (MCP) says how your real rooms do: middle ping and `p90`, drops, corrections, by build.

## Usual mistakes

| Mistake | What happens | Instead |
| --- | --- | --- |
| A send in every frame | Refused with `too-fast` past 60 a second | `room.sync`, or send on change |
| Waiting for a full match with no bots | Players leave in the queue | Bots after 10 to 20 s |
| A changed `room.js` in a small release | New and old builds don't meet, both queues thin | Set `roomVersion`; change it only when they can't understand each other |
| Rewarding wins in private rooms | Two friends farm the board | Score only when `room.made === "match"` |
| Pausing the match on `overlay` | Everyone waits for one player's menu | Stop only their own input |

## More

- `references/room-code.md`: room code in full, with samples.
- `references/limits.md`: every limit, and why a seat is refused.
- Docs: [rooms](https://playertwo.plus/docs/sdk#rooms), [bots](https://playertwo.plus/docs/sdk#rooms-bots),
  [teams](https://playertwo.plus/docs/sdk#rooms-teams), [room code](https://playertwo.plus/docs/sdk#rooms-scripted),
  [worlds](https://playertwo.plus/docs/sdk#rooms-worlds), [voice](https://playertwo.plus/docs/sdk#rooms-voice).
