---
name: playertwo-progress
description: Give a game trophies, stats, leaderboards, "Beat my score" links and records on PlayerTwo, and choose ones worth earning. Covers tiers and XP, secret and server-only trophies, boards for times and points, cooldowns and bounds, cheat-proof scores, and the records on a game's page. Use when adding achievements, high scores or stats, or when players finish the game with nothing left to chase.
license: MIT
---

# Trophies, scores and records

Three questions a player asks when a run ends: what did I get, how good was that, and what next? Trophies, boards and
"Beat my score" answer them.

## 1. Design the trophies first

Write the list before any code. A good first set is 12 to 20:

| Share | Kind | Example | Tier |
| --- | --- | --- | --- |
| A quarter | Everyone gets these by playing: the first within five minutes | Finish the first level | 1 (10 XP) |
| A third | A thing done well | Win without being hit | 2 (25 XP) |
| A quarter | Try the game's other sides | Win with every character | 2 or 3 |
| The rest | Hard, and worth telling a friend | Beat the last boss in under 4 minutes | 4 (100 XP) |

- Tiers are 1 to 4, worth 10, 25, 50 and 100 XP. A game's trophies add up to 1,000 XP at most.
- Reward skill and curiosity. "Play 500 matches" measures patience.
- None that can be missed for good, and none that needs a full lobby at 4 in the morning.
- `how` says exactly what to do, in 120 characters. "Win a duel without losing a round", not "Prove your worth".
- Hide only what would spoil the story.
- Trophies PlayerTwo shows as rare are the ones players share. Rarity comes from real players: Epic is
  held by under 20%, Legendary by under 10%, Mythic by under 5%, Divine by under 1%.

The trophy for earning all the others is made for you, worth 200 XP. Its key is `complete`; you can only change its
picture.

## 2. Make them

With your agent key over MCP, one call each. Later calls with the same key change it.

```json
{ "slug": "your-game", "trophy": {
  "key": "untouched", "name": "Untouched", "how": "Win a duel without losing a round", "tier": 2,
  "sign": "crown" } }
```

`define_trophy` takes also `hidden`, `serverOnly`, `art` (a picture from `upload_media`), and `stat` with `target`. `sign`
is the small shape its sculpture is built from: a library name (`crown`, `rocket`, `gem`, `star`, `bolt`, `sword`,
`shield`, `heart`, `flame`, `gift` and others) or your own rows of `#` and `.`, up to 16 by 16.

**Once a player has earned one, its key, tier, stat, target and `serverOnly` stay for good.** Get them right before release. A
trophy is retired, never deleted.

`helpers/progress-check.mjs` reads your list from a JSON file and finds what PlayerTwo would refuse, before you send any.

## 3. Unlock

```js
async function earn(key) {
  try {
    const won = await p2.trophies.unlock(key);
    if (won.new) game.celebrate(won.trophy.name);   // PlayerTwo shows its own toast as well
  } catch (e) {
    if (e.code === "too-soon") setTimeout(() => earn(key), 10_000);   // the session's first ten seconds
  }
}
```

Unlock at the moment it happens. Unlocking twice is fine: `new` is false. Keep a local note of keys that weren't sent
(no connection), and send them when PlayerTwo is there.

**Counting trophies: let a stat do it.** Give the trophy `"stat": "duels-won", "target": 50`, and only add to the stat:

```js
const { unlocked } = await p2.stats.add("duels-won");   // the trophy comes by itself at 50
await p2.stats.set("highest-floor", 12);
```

Stats are whole numbers. Send them when a round ends, never every frame: 120 calls a minute is the limit.

## 4. Leaderboards

```json
{ "slug": "your-game", "board": {
  "key": "time-attack", "name": "Time attack", "order": "low", "format": "time", "min": 20000, "cooldown": 20 } }
```

- `format: "time"` is milliseconds. Send `83400` for 1:23.40.
- `min` and `max`: the best and worst a real run can be. This alone stops the silliest cheats. Work them out, don't guess.
- `cooldown`: a little under the shortest real run, in seconds.
- `trusted: true`: only your room code or your server can write to it. Use it for anything ranked.
- Up to 20 a game. Two or three that players understand beat ten.

```js
const s = await p2.scores.submit("time-attack", 83400);
if (s.new) showNewBest(s.rank, s.total);                 // their best improved
const { rows, me } = await p2.scores.list("time-attack", { around: "me" });
```

Show the board **around the player**, and friends first (`{ friends: true }`). Rank 4,812 against the world's best says
"give up". Three places below a friend says "once more".

### Figures, splits and past runs

One number hides the run. Let a board show what made it, and split it where runs can't be compared.

```json
{ "key": "arena", "name": "Arena", "order": "high", "format": "points",
  "stats": [{ "key": "kills", "name": "Kills", "format": "number" }, { "key": "acc", "name": "Accuracy", "format": "percent" }],
  "tags": [{ "key": "map", "name": "Map", "values": [{ "key": "docks", "name": "Docks" }, { "key": "mines", "name": "Mines" }] }],
  "keep": "runs", "runs": 10, "runsBy": "last" }
```

```js
const s = await p2.scores.submit("arena", 4200, { stats: { kills: 31, acc: 62.5 }, tags: { map: "docks" } });
if (s.view?.new) showBestOn("Docks", s.view.rank);       // first on this map can be nearer than first of all
await p2.scores.list("arena", { tags: { map: "docks" }, around: "me" });
await p2.scores.runs("arena", { limit: 5 });             // the player's own past runs; nobody else sees them
```

- **Figures** (`stats`, up to 8): two or three that explain the score. A phone shows two, the rest on a press.
- **Splits** (`tags`, up to 3 of 24 values, 1,000 views a board): only where a fair fight needs one. Four players split over
  thirty maps is thirty empty boards.
- **`keep`**: `best`, `runs` (1 to 50 of each player's, last or best) or `total` (scores added up: hours, distance, coins
  over a career). A board with players on it can't change to or from `total`: decide first.
- A figure or split the board doesn't have is refused in a test session and dropped in play (`s.dropped` names it). Play one
  whole run in a test session before you publish.
- `room.score` sends the score alone for now. On a trusted board, send figures and splits from your own server.

## 5. Beat my score

A link that opens your game with their score as the target. Put the button beside a new best.

```js
shareButton.onclick = async () => {                      // in the press itself
  const c = await p2.scores.challenge("time-attack");
  if (navigator.share) await navigator.share({ text: `Beat ${c.text}`, url: c.url });
  else { await navigator.clipboard.writeText(c.url); say("Link copied"); }
};
```

It is refused with `no-score` when they have no score on that board, and `guest` for a guest. After a new best or a rare
trophy you can also call `p2.moments.offer()` once, on the results screen: see `playertwo-clips`.

## 6. Scores that can't be faked

Everything in the player's browser can be changed by the player. So:

| The board is | Where the score comes from |
| --- | --- |
| For fun, among friends | The page, with `min`, `max` and `cooldown` |
| Ranked, or with a prize | `room.score(id, board, value)` in room code, on a `trusted` board, from matched rooms only |
| Decided on your own server | `POST /api/v1/sdk/server/boards/<key>` with your game key |

The same goes for trophies: `serverOnly: true`, then `room.trophy(id, key)` or
`POST /api/v1/sdk/server/trophies/<key>`.

## 7. Records on the game's page

Up to 8 lines on the page, such as "Longest streak: 41, by Moss". They come from your boards, your stats and what
PlayerTwo measures itself.

1. `get_records` lists what is there and suggestions, each with an id such as `board:victories:best`.
2. `set_records` with `{ "add": ["board:victories:best"] }` adds; with `records: [...]` it writes the whole list.

Pick records a newcomer can picture. "Highest floor reached" yes, "total events" no.

## How to tell it is right

- On localhost, give the stand-in your trophy keys (`local.trophies`): a wrong key is refused at once.
- As a tester on a real build, earn each trophy once. `get_game` or your studio shows them, marked as tests.
- A first-time player earns one within five minutes. Watch somebody.
- A week after release, read each trophy's share. Over 95% isn't a trophy. Under 1% on a tier 1 means a bug.

## Usual mistakes

| Mistake | What happens | Instead |
| --- | --- | --- |
| Unlocks saved for the end of the run | A closed tab loses them | At the moment |
| Sending a score after every point | `cooldown`, and a busy line | Once, when the run ends |
| A time board with no `min` | First place is 0:00.00 for ever | Set `min` to what is humanly possible |
| Tiers picked after release | Can't be changed once earned | Finish the list first |

## More

Docs: [trophies and how rare they are](https://playertwo.plus/docs/sdk#rules-trophies),
[stats](https://playertwo.plus/docs/sdk#call-stats), [boards](https://playertwo.plus/docs/sdk#call-scores),
[Beat my score](https://playertwo.plus/docs/sdk#challenges), [records](https://playertwo.plus/docs#records),
[what a player can fake](https://playertwo.plus/docs/sdk#server-trust).
