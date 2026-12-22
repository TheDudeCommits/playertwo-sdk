---
name: playertwo-saves
description: Keep a player's progress on PlayerTwo across devices, versions and games. Covers no-code saves, the cloud save slots, version clashes, saving as the game closes, playing offline, bringing progress over from an old site, and saves a studio's games share. Use when adding saves, when progress is lost or overwritten, or when players move from another site or store.
license: MIT
---

# Saves

Players leave when progress is lost, and they don't come back to say so. Three things lose it: writing over a newer save,
saving too late, and changing the save's shape. This skill covers all three.

## Pick a way

| Your game | Use |
| --- | --- |
| Already saves to `localStorage`, IndexedDB, Unity's PlayerPrefs or Godot's `user://` | No-code saves. Do nothing |
| Has a save bigger than 2 MB, named slots, or a server's hand in it | `p2.saves` |
| Is a multiplayer game whose room decides what is earned | `room.save` in room code (see `playertwo-rooms`) |
| Shares a character or outfit with another of your games | `p2.studio.saves` as well |

Use one of the first two for a given piece of data, never both. Two copies of the truth will disagree.

## No-code saves

For a build PlayerTwo hosts, the game's `localStorage` and IndexedDB follow the player to any device.

- Up to 2 MB of each a player. The largest keys and databases are left out until the rest fits; your studio lists them.
- They go up a few seconds after a write, at most twice a minute, and at once as the player leaves.
- As a page loads, the cloud's copy wins. Between two devices, the newest write wins.
- Keep a key on the device by starting its name with `p2_ignore`: graphics settings, volume, window size.
- Cache databases and databases that hold files (Blobs) are never copied.

What this asks of you: write when something changes, not only on exit. And keep device settings out of the copy, or a
phone's low quality lands on the player's computer.

## Named slots

8 slots a player a game, up to 1 MB each: text, an object, or bytes.

```js
const { slots } = await p2.saves.list();                 // [{ slot, size, version, at }]
const save = await p2.saves.get("slot-1");               // .json(), .text(), .bytes(), .version
await p2.saves.put("slot-1", state, { version: save.version });
```

**Read a slot before you write it.** A `put` to a slot this session hasn't read is refused with `read-first`. A `list`
counts as reading.

**Always send the version.** Without it the last writer wins and the other device's evening is gone. With it, a clash is
refused with `version`, and `e.version` is the one there now. Then read, merge, put again.

Merge by meaning, field by field:

| Field | Merge |
| --- | --- |
| Best score, highest level, unlocks | The higher, or both sets together |
| Coins | Not the higher: they may have been spent. Keep a list of earned and spent, and add it up |
| Settings | The newer |
| Position in a level | Ask the player: "Phone, level 9, today" or "Computer, level 7, yesterday" |

`helpers/cloud-save.mjs` does all of it: a copy on the device, one write at a time, a wait between writes, the merge, and
the last save as the game closes.

## When to save

- After anything the player would hate to do again: a level won, an item found, a purchase used.
- At most every few seconds. The limit is 60 saves a minute a session.
- As the game closes. PlayerTwo waits for what `flush` returns, about a second and a half:

```js
p2.on("flush", () => cloud.flush());   // return the promise
```

Don't rely on `beforeunload`: phones often don't send it.

## Shape and age

- Put a number in every save: `{ v: 3, ... }`. On load, bring old shapes up one step at a time (`1` to `2`, `2` to `3`).
- Never delete a save you can't read. Copy it to another slot, start fresh, and report it:
  `p2.errors.report(err, "save")`.
- An older build can meet a newer save after a rollback. If `v` is higher than you know, don't write over it. Tell the
  player to reload.

## With no connection

An owner can keep your game in their browser and play it offline. Every call then answers `offline`. So write to the
device first and to the cloud second. No-code saves do this by themselves.

## Bringing progress over

For players with progress on your old site. It takes two halves.

**On the old site.** Name its address in your studio first ("Where it played before"), or over MCP with
`set_web_settings` and `transferFrom`: up to 5 https origins.

```html
<script src="https://playertwo.plus/sdk/v1.js"></script>
<script type="module">
  document.querySelector("#move").onclick = async () => {
    const t = await PlayerTwo.transfer({ game: "your-game", local: true });   // the whole localStorage, or a list of keys
    location.href = t.url;                                                     // or show t.code: "ABCD-EFGH"
  };
</script>
```

**In the game on PlayerTwo.**

```js
if (p2.params && p2.params.transfer) {
  const t = await p2.saves.import();                    // or p2.saves.import("ABCD-EFGH") from a box they type in
  for (const k in t.local || {}) localStorage.setItem(k, t.local[k]);
  for (const s of t.saves) { await p2.saves.list(); await p2.saves.put(s.slot, s.json()); }
}
```

- A code works for one player, for 7 days. A transfer is up to 1 MB: 8 saves and 1,000 keys.
- Before writing, look at what the player has here already. If there is any, show both and let them pick.
- A guest can't import: ask them to sign up first.
- The refusals: `no-code`, `bad-code`, `unknown-code`, `expired`, `used`, `account-moved`, `guest`.
- If the progress is on your own server, it can make the code: see [the docs](https://playertwo.plus/docs/sdk#saves-import).

## A studio's games together

```js
if (p2.studio) {
  const { data, rev } = await p2.studio.saves.get("characters");      // text or null; rev 0 when never written
  const next = addCharacter(JSON.parse(data || "{}"));
  try { await p2.studio.saves.set("characters", JSON.stringify(next), { rev }); }
  catch (e) { if (e.code === "conflict") mergeAndTryAgain(e.rev); }
}
```

8 slots of 1 MB of text a player, across all of a studio's games. `p2.studio.player` is the same id in each of them.
Treat it as a gift from another game, never as something yours needs to start.

## How to tell it is right

1. Play on one browser, then open the game in another, signed in as the same player. Everything is there.
2. Open both at once. Earn something different in each. Reload both. Neither lost its part.
3. Close the tab half a second after earning something. It is there on return.
4. Turn the network off, play, turn it on, reload. Nothing is lost.
5. Load a save from your oldest build. Keep one in your tests as a file.

## Usual mistakes

| Mistake | What happens | Instead |
| --- | --- | --- |
| Writing defaults at start-up, before reading | A new device wipes the old one's progress | Read, then write |
| Saving only on exit | A crash loses the session | Save on change |
| Saving every frame | Refused past 60 a minute | Wait a few seconds between writes |
| Graphics settings in the cloud copy | A phone gets a computer's settings | `p2_ignore` in the key's name |
| Trusting a save for ranked play | Anyone can edit theirs | Decide it in room code or on your server |

## More

- `helpers/cloud-save.mjs`: the save keeper, with a test.
- Docs: [saves with no code](https://playertwo.plus/docs/hosting#saves), [slots](https://playertwo.plus/docs/sdk#call-saves),
  [moving over](https://playertwo.plus/docs/sdk#saves-import), [a studio's saves](https://playertwo.plus/docs/sdk#studio),
  [offline copies](https://playertwo.plus/docs/hosting#offline).
