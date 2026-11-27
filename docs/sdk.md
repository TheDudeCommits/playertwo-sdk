# PlayerTwo game SDK: every call

The SDK is one script, `https://playertwo.plus/sdk/v1.js`, which defines the global `PlayerTwo`. The npm package
`playertwo-sdk` loads it (or uses the copy already in the page) and carries its TypeScript types:
[`packages/sdk/index.d.ts`](../packages/sdk/index.d.ts) for the page, [`packages/sdk/room.d.ts`](../packages/sdk/room.d.ts)
for a room's server code. Live docs: https://playertwo.plus/docs/sdk.

Every call returns a promise. A refusal rejects with an `Error` that has `code` (a string) and `status` (the HTTP
status, or 0). Calls are grouped here as PlayerTwo groups them (https://playertwo.plus/llms.txt).

## In your game

### One script tag, or npm

```ts
// script tag: the global PlayerTwo
PlayerTwo.init(options?: InitOptions): Promise<P2>   // finds PlayerTwo once; every call answers the same promise
PlayerTwo.ready: Promise<P2>                         // settles once init has been called and PlayerTwo found, or not
PlayerTwo.env: "p2" | "local" | "disabled"
PlayerTwo.v: 1

// npm
import { init, load, SDK_URL } from "playertwo-sdk";
init(options?: InitOptions): Promise<P2>             // PlayerTwo.init, loading the script first if the page lacks it
load(src?: string): Promise<PlayerTwoGlobal>         // window.PlayerTwo, loading it from SDK_URL if needed
```

`InitOptions`: `{ required?: boolean; bridge?: string; local?: true | LocalOptions; timeout?: number }` (timeout in ms,
1500 by default). `LocalOptions`: `{ trophies?, addons?, params?, force? }` for the stand-in.

What `init()` answers, `P2`: `env`, `player` (`{ id, handle, name, picture, creature, level }` or null), `game`
(`{ slug, title }` or null), `test`, `demo`, `params`, `onAir`, and `call(method, args?)` (any call by its name).
The player's `id` is the same every time for your game and different in every other game. PlayerTwo never tells a
game a player's email or anything about their balance.

Docs: https://playertwo.plus/docs/sdk#call-init

### Building without PlayerTwo

On localhost a stand-in answers every call from memory; two tabs are two players; a page that serves `/room.js` gets
a scripted room (the first tab runs it). Docs: https://playertwo.plus/docs/sdk#start-local

### Who is playing

```ts
p2.me(): Promise<{ player, game, session, test, demo, from: "web" | "desktop", params }>
```

Docs: https://playertwo.plus/docs/sdk#call-me

### Trophies and levels

```ts
p2.trophies.list(): Promise<{ trophies: Trophy[]; xp: number; level: number; progress?: { into, need } }>
p2.trophies.unlock(key: string): Promise<Unlocked>
// Unlocked: { trophy, new, n, xp: { gained, total, pending? }, level, progress?, complete?, test? }
```

PlayerTwo shows the trophy's toast; the game doesn't have to. Rules: up to 100 trophies a game; tiers 1 to 4 are worth
10, 25, 50 and 100 XP, at most 1,000 XP a game (plus the completion trophy, key `complete`, 200 XP); an unlock needs a session at least ten seconds old (`too-soon`), 20 unlocks a minute a session;
demos earn none. Define trophies in your studio or through your agent (`define_trophy`).
Docs: https://playertwo.plus/docs/sdk#call-trophies and https://playertwo.plus/docs/sdk#rules

### Leaderboards

```ts
p2.scores.submit(board: string, value: number): Promise<{ board, value, best, new, previous, rank, total }>
p2.scores.list(board: string, options?: { around?: "top" | "me"; friends?: boolean; limit?: number })
  : Promise<{ board, rows: { rank, value, at, player: { id, handle, name, picture }, me? }[], total, me }>
```

Only a player's best is kept. Up to 20 boards a game; 60 scores a minute a session, and each board's own wait. A
trusted board takes scores only from your server (or `room.score` in room.js).
Docs: https://playertwo.plus/docs/sdk#call-scores

### Stats

```ts
p2.stats.get(): Promise<{ stats: Record<string, number> }>
p2.stats.get(key: string): Promise<number>          // 0 if never set
p2.stats.set(key: string, value: number): Promise<{ stats, unlocked }>
p2.stats.add(key: string, amount?: number): Promise<{ stats, unlocked }>   // by 1, or any whole number
```

A trophy with a stat and target is earned when the stat reaches it, and comes back in `unlocked`. 200 stats a player
a game, whole numbers. Docs: https://playertwo.plus/docs/sdk#call-stats

### Cloud saves

```ts
p2.saves.list(): Promise<{ slots: { slot, size, version, at }[]; max; maxBytes }>
p2.saves.get(slot: string): Promise<Save>   // .json(), .text(), .bytes(), .version, .data (base64)
p2.saves.put(slot: string, data: string | Json | ArrayBuffer | ArrayBufferView, options?: { version?: number })
p2.saves.delete(slot: string): Promise<{ deleted: true; slot }>
```

8 slots a player a game, 1 MB each. A slot that holds a save is only written over once the game has read it this
session (`get` or `list`; else `read-first`). With `{ version }`, a save is refused (`version`, 409) if another device
saved since. A game hosted on PlayerTwo also gets its localStorage and IndexedDB copied to the player's cloud saves
with no code. Docs: https://playertwo.plus/docs/sdk#call-saves

### Add-ons

```ts
p2.addons.list(): Promise<{ key, name, about, price, owned }[]>
p2.addons.has(key: string): Promise<boolean>
```

More of the game sold on its own on the game's page (a map, a chapter). Docs: https://playertwo.plus/docs/sdk#addons

### In-game purchases

```ts
p2.store.list({ coming? }): Promise<Product[]>   // { key, kind, name, about, price, picture?, qty?, contents?, owned, count?,
                                                 //   owners, onSaleFrom, onSaleUntil, coming?, noneOwned? }
p2.store.owned(): Promise<{ key, kind, count?, test? }[]>
p2.store.access(): Promise<{ state: "owned" | "free-game" | "free-period" | "test" | "none", until, left?, via? }>
p2.store.sold(refs: string[] | string): Promise<Record<string, number>>
p2.store.buy(key: string): Promise<{ ok: true, product, count?, receipt, exp, test } | { ok: false, reason: "cancelled" }>
p2.store.pay(charge: string): Promise<{ ok: true, charge: { id, name, ref, number }, amount, receipt, exp, test } | { ok: false, reason: "cancelled" }>
```

See [purchases.md](./purchases.md). Docs: https://playertwo.plus/docs/sdk#purchases

### Donations

```ts
p2.donate.available(): Promise<boolean>   // donations on, inside the game
p2.donate.open(): Promise<{ shown: true } | { shown: false, reason: "off" | "placement" | "too-soon" }>
p2.donate.button({ corner?, parent? }): Promise<HTMLButtonElement | null>   // PlayerTwo's pixel-heart "Support the dev"
```

The player's donation to your studio, on PlayerTwo's own sheet over the game. A press of the player's opens it at once,
however soon after the last (call `open()` within a second of the press); asked without one, at most once every two
minutes (`too-soon`). Rejects with `no-donate` outside PlayerTwo's player on the web, `busy` while another of its
sheets is open. The entire donation, minus the transaction fees, goes to your studio; the game never learns who gave or
how much. Docs: https://playertwo.plus/docs/sdk#donate

### Moments to share

```ts
p2.moments.offer(): Promise<{ offered: boolean, shared: boolean }>
```

Call it once your results screen is showing, never during play: when the session did something worth sharing (a new
best, a rare trophy, a level), PlayerTwo's share sheet opens over the game and this resolves once it closes; otherwise
it resolves `{ offered: false, shared: false }` at once. Never rejects; one ask a session. Docs:
https://playertwo.plus/docs/sdk#moments

### Presence

```ts
p2.presence.set(status: string | null, options?: { join?: Record<string, string> })
```

The line friends see (up to 80 characters); with `join`, friends get Join, which opens the game with those params.
Docs: https://playertwo.plus/docs/sdk#call-presence

### Identity and invites

```ts
p2.identity(): Promise<string>   // a JWT (RS256, typ "p2-id") naming the player, for your own servers; ten minutes
p2.invite(params?: Record<string, string>): Promise<string>   // a link that opens your game with these params
p2.params                        // the params the player came with, or null
```

Check an identity against https://playertwo.plus/.well-known/p2-keys.json, or with
`POST /api/v1/sdk/server/identity`. Docs: https://playertwo.plus/docs/sdk#call-identity and
https://playertwo.plus/docs/sdk/connect#identity

### Loading and play events

```ts
p2.loading.done()
p2.gameplay.start()
p2.gameplay.stop()
```

Docs: https://playertwo.plus/docs/sdk#call-gameplay

### The overlay

```ts
p2.on("overlay", (open: boolean) => void): () => void          // PlayerTwo's layer over the game opened or closed
p2.on("flush", (closing: true) => void | Promise<unknown>)     // the game is about to close: save now
```

Docs: https://playertwo.plus/docs/sdk#call-overlay

### On air in the Plaza

`p2.onAir`: whether a small live picture of the game goes to the Plaza's screens while it is played (PlayerTwo does
it; the player can stop it). Docs: https://playertwo.plus/docs/sdk#call-air

### Test mode and demos

`p2.test` is true while the developer, their team, their playtesters or an admin play: nothing is paid and what they
earn is kept apart. `p2.demo` is true in a demo: demos earn no trophies. Docs: https://playertwo.plus/docs/sdk#test

### The player's avatar, and Plaza items

```ts
p2.avatar(): Promise<{ id, handle, name, level, picture, critter: { face, size, tile, pixels, model }, worn }>
p2.items.list(): Promise<{ key, name, kind, tier, slot, worn, number, picture }[]>
```

`critter.pixels` is an 18 by 18 pixel critter (`[x, y, cssColour]`); `critter.model` is the same critter as a .glb.
Docs: https://playertwo.plus/docs/sdk/travel#avatar

### Travel with the party

```ts
p2.travel.to(slug: string, options?: { params?: Record<string, string>; place?: string })
p2.travel.home()      // back to the Plaza
p2.travel.links()     // { home, links: Door[] } for your own menu, up to 12 games
```

In PlayerTwo's player on the web only; elsewhere they reject with `no-travel`. The game reached gets your params, plus
`from` and `place`, as `p2.params`. Docs: https://playertwo.plus/docs/sdk/travel#travel

## Your server

Calls under `https://playertwo.plus/api/v1/sdk/server/...` with a game key (`Authorization: Bearer p2g_...`, made in
your studio under Game keys; 1,200 requests a minute). The player is named by their id for your game, or by their
session token in `x-player-session`.

| What | Request | Docs |
| --- | --- | --- |
| Who is playing (a session) | `GET /api/v1/sdk/server/session` with `x-player-session: p2s_...` | [server-keys](https://playertwo.plus/docs/sdk#server-keys) |
| A trophy, server-only ones too | `POST /api/v1/sdk/server/trophies/<key>` `{ player }` | [server-calls](https://playertwo.plus/docs/sdk#server-calls) |
| A score, trusted boards too | `POST /api/v1/sdk/server/boards/<key>` `{ player, value }` | [server-calls](https://playertwo.plus/docs/sdk#server-calls) |
| A player's add-ons | `GET /api/v1/sdk/server/addons?player=<id>` | [server-calls](https://playertwo.plus/docs/sdk#server-calls) |
| Check an identity | `POST /api/v1/sdk/server/identity` `{ token }` | [connect#identity](https://playertwo.plus/docs/sdk/connect#identity) |
| Charges, receipts, consumables | `/api/v1/sdk/server/store/...` | [store-server](https://playertwo.plus/docs/sdk#store-server) |
| Report a match (played with recently) | `POST /api/v1/sdk/server/match` `{ id, minutes, players }` | [travel#played-match](https://playertwo.plus/docs/sdk/travel#played-match) |

Anything a player mustn't fake (a competitive trophy, a ranked score) belongs on your server or in `room.js`: mark the
trophy "only my server can give it" and the board trusted. Docs: https://playertwo.plus/docs/sdk#server-trust

A game played on its own site (not hosted by PlayerTwo) gets the same calls in PlayerTwo's player once its developer
turns on PlayerTwo Connect: https://playertwo.plus/docs/sdk/connect

## Multiplayer

`p2.rooms` and the `room` it answers: see [rooms.md](./rooms.md).

## Codes a refusal carries

| Code | Status | Meaning |
| --- | --- | --- |
| `not-on-player-two` | | init only: no PlayerTwo around the game |
| `signed-out` | 401 | The player isn't signed in |
| `too-soon` | 409 | Nothing is earned in a session's first ten seconds |
| `unknown-trophy` | 404 | No trophy by that key, or it is retired |
| `server-only` | 403 | Only your server gives this trophy |
| `demo` | 403 | Trophies come with the full game |
| `revoked` | 403 | PlayerTwo took this trophy back from this player |
| `read-first` | 409 | Read the slot before saving over it |
| `version` | 409 | Another device saved in between; `e.version` is the one there now |
| `full` | 409 | Eight save slots (or 200 stats) already |
| `too-big` | 413 | A save is up to 1 MB |
| `out-of-range` | 422 | A score outside the board's bounds |
| `cooldown` | 429 | Too soon after this player's last score on this board |
| `trusted` | 403 | Only your server sends this board's scores |
| `not-connected` | 409 | init only: a game on its own site whose developer hasn't turned on Connect |
| `trial-over` | 402 | A free trial's time is used up |
| `trial-paused` | 409 | A free trial's time isn't being counted |

## Limits

| What | Limit |
| --- | --- |
| Trophies | 100 a game, 1,000 XP of tiers 1 to 4 |
| Unlocks | 20 a minute per session |
| Stats | 200 per player per game, 20 in one call, 120 calls a minute; whole numbers |
| Leaderboards | 20 a game; 60 scores a minute per session, and each board's own wait |
| Saves | 8 slots per player per game, 1 MB each; 60 saves a minute per session |
| Reading | 240 reads a minute per session (trophies, stats, scores, saves) |
| A game key | 1,200 requests a minute |

Full rules: https://playertwo.plus/docs/sdk#rules-limits
