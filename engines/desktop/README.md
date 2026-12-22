# PlayerTwo for desktop games

A game installed by the PlayerTwo app gets its player's account services (trophies, stats, leaderboards, cloud
saves, presence, time played) and, if its developer wants, copy protection. The app starts the game; the game talks
to the app over plain HTTP on the same computer, and never holds the player's sign-in.

- **Unity:** `PlayerTwo.cs` (2021.3 or later). Set `PlayerTwo.Game`, then `await PlayerTwo.Me()` and so on.
- **Godot 4:** `player_two.gd`, as an autoload named `PlayerTwo`. Set `GAME`, then `await PlayerTwo.me()` and so on.
- **Unreal Engine 5.3 or later:** the plugin in `unreal/PlayerTwo/`. Copy it into your project's `Plugins/`, set your
  game in Project Settings, then `GetSubsystem<UPlayerTwoSubsystem>()->Me()` or the PlayerTwo Blueprint nodes
  ([Unreal](#unreal), below).
- **Made with web tech (Electron, NW.js, Tauri):** `electron/playertwo.cjs` and its preload. The game's page keeps
  PlayerTwo's web SDK, rooms included ([Games made with web tech](#games-made-with-web-tech), below).
- **Anything else:** the HTTP below. Every engine that can send a POST and check an RSA signature can do it.

## What the app starts the game with

The game is started with these environment variables. A game started any other way has none of them.

| Variable | What it is |
|---|---|
| `P2_GAME` | the game's address on PlayerTwo (its slug) |
| `P2_TICKET` | the launch ticket: a JWT signed by PlayerTwo (below) |
| `P2_DEVICE` | this computer, as the ticket names it (the ticket's `d`) |
| `P2_API` | where PlayerTwo is (`https://playertwo.plus`); for reading, never to fetch keys from |
| `P2_BRIDGE` | the local bridge: `http://127.0.0.1:<port>/<secret>`, alive while the game runs |

## The bridge

Each call is a POST to `$P2_BRIDGE/call` with `Content-Type: application/json` and a body of
`{"method": "...", "args": [...]}`. The answer is JSON, with PlayerTwo's own status code.

```sh
curl -s -X POST -H 'content-type: application/json' --data '{"method":"me"}' "$P2_BRIDGE/call"
curl -s -X POST -H 'content-type: application/json' --data '{"method":"trophies.unlock","args":["first-light"]}' "$P2_BRIDGE/call"
```

| Method | Args | What it does |
|---|---|---|
| `me` | | who is playing (their id for this game, handle, name, picture, level) and the game |
| `presence.set` | line | what the player's friends see beside "Playing" ("Chapter 3, The Docks"); null clears it |
| `trophies.list` | | the game's trophies and which the player has |
| `trophies.unlock` | key | earns a trophy; the app shows the toast over the game |
| `stats.get` | | the player's stats in this game |
| `stats.set` / `stats.add` | key, number | sets a stat, or adds to it (by 1 if no number) |
| `scores.submit` | board, value, `{stats, tags}` (optional) | a score on one of the game's leaderboards, with the figures it shows (`{"kills": 31}`) and what it is split by (`{"mode": "duo"}`) |
| `scores.list` | board, `{around: "me" or "top", friends, limit, tags}` | a leaderboard, whole or one view of a split one |
| `scores.runs` | board, `{limit, tags}` | the player's own past runs, on a board that keeps them |
| `saves.list` / `saves.get` / `saves.put` / `saves.delete` | slot; for a put, the data as base64 and `{version}` (optional) | small saves kept by PlayerTwo (up to 8 of 1 MB): [Cloud saves](#cloud-saves) |
| `store.list` | `{coming: true}` (optional) | what the game sells, and what the player has of it; `coming` lists those whose sale is still ahead too |
| `store.owned` | | what the player owns of the game's products |
| `store.access` | | where the player stands: may they buy in the game (`owned`, `free-game`, `free-period`, `test`, `none`) |
| `store.deal` | | the game's daily deal today |
| `store.sold` | `[ref, ...]` (one list) | how many of the game's charges were paid with each ref (up to 50) |
| `addons.list` / `addons.has` | key | the game's add-ons, and whether the player has one |
| `store.buy` | key | sells one of the game's products on PlayerTwo's sheet ([Selling in your game](#selling-in-your-game)) |
| `store.pay` | charge id | sells a charge the game's own server made, on PlayerTwo's sheet |
| `store.open` | `{kind, key}` (both optional) | PlayerTwo's shop screen, with what the game sells |

Every answer is PlayerTwo's own, as its API sends it. Most are what the web SDK hands back too; the store's reads come
one level up, the part the web SDK hands back inside them by name ([The store's answers](#the-stores-answers)).

Save folders on disk need no calls: the developer names them in the studio, and the app syncs them with the cloud
before the game starts and after it closes.

**Offline** (the app couldn't reach PlayerTwo): a call that changes something answers `{"queued": true}` and goes up
with the game's next online session; a call that reads answers what was last answered, with `"offline": true`, or
just `{"offline": true}`. Nothing is sold offline: a sale is refused, 503 `{"code": "offline"}`.

A refusal is PlayerTwo's own status, 4xx, with `{"error": "...", "code": "..."}`: go by `code`.

### The store's answers

The web SDK takes one field out of these answers and hands you that; on a computer you get the whole answer, with that
field in it by name:

| Call | The answer on a computer | The web SDK hands you |
|---|---|---|
| `store.list` | `{"products": [...], "owned": [...], "deal": ..., "has": true, "access": {...}, "test": false}` | `products` |
| `store.owned` | `{"owned": [{"key": "gold-pack", "kind": "consumable", "count": 2}], "test": false}` | `owned` |
| `store.access` | `{"access": {"state": "owned", "until": null}}` | `access` |
| `store.deal` | `{"deal": {"product": {...}, "percent": 20, "price": 1.59, "was": 1.99, "ends": 1796256000000}}`, with `deal` null on a day with none | `deal` |
| `store.sold` | `{"sold": {"launch-week": 3}}` | `sold` |
| `addons.list` | `{"addons": [{"key": "night-map", "name": "Night map", "about": "...", "price": 2, "owned": false}], "owned": ["winter-pack"]}` | `addons` |
| `addons.has` | `{"key": "night-map", "owned": true}` | `owned`, true or false |

So read the field by its name:

- **Unity:**
  `var r = await PlayerTwo.StoreDeal(); var deal = r != null && r.TryGetValue("deal", out var d) ? d as Dictionary<string, object> : null;`
  (null on a day with none), and
  `var a = await PlayerTwo.HasAddon("night-map"); bool owned = a != null && a.TryGetValue("owned", out var o) && o is bool yes && yes;`
- **Godot:** `var r = await PlayerTwo.store_deal()`, then `r.get("deal") if r is Dictionary else null` (null on a day with
  none); `var a = await PlayerTwo.has_addon("night-map")`, then `a is Dictionary and a.get("owned") == true`.
- **Unreal:** `A.GetString(TEXT("deal.product.key"))` and `A.GetNumber(TEXT("deal.percent"))` (empty and 0 on a day
  with none); `A.GetBool(TEXT("owned"))` for an add-on; `A.GetCount(TEXT("addons"))` and
  `A.GetString(TEXT("addons.0.key"))` for the list. In Blueprints, **PlayerTwo Get String** (Answer, `deal.product.key`)
  and **PlayerTwo Get Bool** (Answer, `owned`).

Offline, these answer just `{"offline": true}`: the app keeps no copy of the store, so a game never shows a price or a
deal that may have changed (and nothing is sold offline).

### Cloud saves

A save's data is base64 both ways, as on the web, so a save can hold bytes as well as text. The helpers encode and
decode it for you:

- **Unity:** `PlayerTwo.PutSave(slot, text or bytes, version)`; read one back with `PlayerTwo.SaveText(save)` or
  `PlayerTwo.SaveBytes(save)` on what `LoadSave(slot)` answered.
- **Godot:** `put_save(slot, data, version)` takes text, a `PackedByteArray`, or a Dictionary or Array (kept as JSON);
  read one back with `save_text(save)` or `save_bytes(save)`.
- **Unreal:** `PutSave(Slot, Text, Version)` or `PutSaveBytes(Slot, Bytes, Version)`, and the answer's
  `GetSaveText()` or `GetSaveBytes()`; in Blueprints, **PlayerTwo Put Save** and **PlayerTwo Get Save Text** (**Put Save Bytes** and **Get Save Bytes**
  for bytes).
- **Web tech:** the web SDK's `p2.saves` does it as anywhere else.
- **The HTTP yourself:** `{"method": "saves.put", "args": ["slot-1", "<base64>", {"version": 3}]}`. Plain text is
  refused (422).

A slot that holds a save takes a new one only once this session has read it (`saves.get` or `saves.list`), or it is
refused, 409 `read-first`, so a game that starts blank on a new computer can't wipe the player's progress before it
has looked. With a `version`, the one the game read (0 for a slot it found empty), a save is refused when another
device saved in between: 409 `version`, with the version there now. Leave the version out (-1 in the helpers) and the
newest save wins. An empty slot reads as 404 `empty`. Up to 8 slots per player per game, 1 MB each once decoded.

**What the bridge turns away:** a wrong secret (404); a request with an `Origin` header, so no web page can call it
(403); a `Host` other than its exact address (403); anything but a POST of JSON (405, 415); a body over 2 MB (413).
Call it from the game's own process, not from a browser view inside the game.

The bridge also answers the web SDK's other calls (rooms, `identity`, `calls.run` and the rest), as PlayerTwo does on
the web. The rooms' calls (`rooms.ticket`, `rooms.live`, `rooms.replays`, `rooms.replay`, `rooms.met`), `identity`
and `calls.run` are answered as PlayerTwo answered them, never kept nor queued: offline they answer 503
`{"code": "offline"}`.

## Games made with web tech

A game built with web tech that ships as a program of its own keeps PlayerTwo's web SDK in its page, as on
the web: trophies, saves, the store, invites, and rooms, the same matches as the game's web players. The page finds
PlayerTwo through the game's own process, which calls the bridge (a page can't: the bridge turns away anything with
an `Origin` header).

Its page loads `https://playertwo.plus/sdk/v1.js`, or keeps a copy of the SDK in the program's own files: that copy is
`https://playertwo.plus/sdk/v1.full.js`, the whole SDK in one file, which needs nothing more (since 2026-12-16
`v1.js` is the SDK's core, which loads its other parts, rooms among them, from PlayerTwo when first needed).

**Electron** (22 or later): `electron/playertwo.cjs` for the main process and `electron/playertwo-preload.cjs` for the
window. No dependencies.

```js
const { app, BrowserWindow, ipcMain } = require("electron");
const p2 = require("./playertwo.cjs");
p2.game = "my-game";                       // the game's address on PlayerTwo, built in (never read from P2_GAME)
app.whenReady().then(async () => {
  if (!(await p2.requireTicket())) return; // "Ticket required": quits with "Open PlayerTwo to play"
  p2.answer(ipcMain);                      // the page's calls, sent on to the app
  const win = new BrowserWindow({ webPreferences: { preload: p2.preload } });
  win.loadFile("game/index.html");         // its page loads v1.js and awaits PlayerTwo.ready, as on the web
});
```

| In `playertwo.cjs` | What it is |
|---|---|
| `game`, `site`, `productionKeys`, `dir` | the game's slug; PlayerTwo's address (keys and protection are asked for only there); the built-in keys ([The production key](#the-production-key)); where the keys and the protection last seen are kept (Electron's `userData` if empty) |
| `requireTicket({demo})` | protected mode ([Protection](#protection)): true to go on; false after "Open PlayerTwo to play" (Open PlayerTwo or Quit) and quitting |
| `verifyTicket()` | the launch ticket as `{player, handle, game, build, device, kind, expires}`, or null: signed by PlayerTwo, for this game and this computer, not run out |
| `protection()` | how the game is protected, as PlayerTwo says (kept for offline starts) |
| `answer(ipcMain)` | answers the preload: the page's calls go to the bridge from the main process |
| `call(method, args)` | one call to the bridge from the main process: `{status, body}`, or status 0 if the app didn't answer |
| `inApp()`, `bridge()`, `ticketJwt()`, `device()` | what the app started the game with |

**What the page sees.** Started by the app, the preload sets `window.P2_BRIDGE`, and the SDK runs through it:
`PlayerTwo.env` is `"p2"`, `p2.app` is `"desktop"`, `p2.player` is the app's player, and every call goes to the app.
Started any other way (a DRM-free game run from its folder), there is no `P2_BRIDGE`, and the SDK says it isn't on
PlayerTwo (`PlayerTwo.env` `"disabled"`), as on a site that isn't PlayerTwo: keep the game playable without it.

**NW.js, Tauri, or your own wrapper:** set `window.P2_BRIDGE` before the SDK loads, to a function
`(method, args) => Promise<{status, body}>` that sends `{"method", "args"}` to `$P2_BRIDGE/call` from the game's own
process (NW.js: Node's `http`, as `playertwo.cjs` `call` does; Tauri: a command in Rust) and resolves with the bridge's
status and JSON body, or `{status: 0}` when the app didn't answer. Only Electron's is checked by PlayerTwo.

**Rooms** (`p2.rooms`) work as on the web: the seat comes through the app (`rooms.ticket`), and the page opens the
rooms' WebSocket itself. Desktop and web players share the game's rooms and play in the same matches.

- Rooms are for games hosted on PlayerTwo: the game needs its web build on PlayerTwo with multiplayer left on rooms.
  A desktop-only game is refused, 409 `rooms-hosted-only`.
- The room code that runs is the live web build's (its `room.js`). Ship the desktop build and the web build together
  whenever the messages between game and room change, or a desktop player meets a room that speaks another version.
- Rooms need the app online: a seat is good for two minutes and is never kept.
- Voice chat in a room needs the microphone: on a Mac, an Electron game's `Info.plist` carries
  `NSMicrophoneUsageDescription`, and its session allows the `media` permission.

The check is `tools/app/desktop-rooms.mjs`: a desktop game started by the app and a web player in one match.

## Selling in your game

A game the app starts sells inside itself through PlayerTwo's payments, as on the web: products made in the studio
(`store.buy`, or PlayerTwo's shop screen, `store.open`), or charges the game's own server makes at its own prices
(`store.pay`). PlayerTwo takes the player's yes and the money; the studio gets 80%. Every rule of the products,
charges, packs, deals and refusals is in [the docs](https://playertwo.plus/docs/sdk#purchases).

1. The game calls `store.buy` with a product's key (or `store.pay` with a charge's id, or `store.open`).
2. The app shows **PlayerTwo's own sheet in its own window**, over the game: the game's name, what it is, the price
   and the player's PlayerTwo Balance. The player holds to buy, or presses Not now. The game never sees a price
   form, a card or the player's sign-in.
3. The bridge answers **when the sheet closes**, which can take minutes (up to 15: adding money to their Balance
   first takes a while). The helpers wait 16 minutes for these three calls (20 seconds for every other), off the
   game's main thread, so the game keeps running and drawing meanwhile. Pause play yourself if it matters.
4. Give the player what they bought on `ok: true`, and send the receipt to the game's server if it keeps anything
   itself.

**Bought** (200):

```json
{"ok": true, "receipt": "<JWT>", "exp": 1797000000000, "product": {"key": "ember-cloak", "kind": "skin", "n": 1}, "test": false}
{"ok": true, "receipt": "<JWT>", "exp": 1797000000000, "product": {"key": "gold-pack", "kind": "consumable", "n": 500}, "count": 1500, "test": false}
{"ok": true, "receipt": "<JWT>", "exp": 1797000000000, "charge": {"id": "<charge id>", "name": "5,000 coins", "ref": "order-8812", "number": 1}, "amount": 4.99, "test": false}
```

`exp` is when the receipt runs out (milliseconds, an hour on); `count` is a consumable's number now; a charge's
`number` is its place among the charges paid with its ref; `test` is a test purchase, for which nothing was paid.

**Not now** (200): `{"ok": false, "reason": "cancelled"}`. The sheet closing for anything that stopped the payment
itself (payments paused, the Balance not ready) says so on the sheet, and answers this too.

**The shop screen** (`store.open`, 200, as the player closes it): `{"ok": true, "bought": [...]}`, each purchase made
there as `store.buy` answers one (none: `[]`). Every refusal of a purchase on it is said on the screen.

**Refused** (4xx, `{"error": "...", "code": "..."}`), before any sheet:

| Code | Status | From | What it means |
|---|---|---|---|
| `busy` | 409 | buy, pay, open | PlayerTwo's sheet or shop screen is open already |
| `signed-out` | 401 | buy, pay, open | nobody is signed in to PlayerTwo in the app (they signed out while playing): once they sign in there, the game can ask again |
| `no-game` | 409 | buy, pay, open | the player may not buy in the game: they don't own it, it isn't free, and they aren't in a free period |
| `unknown-product` | 404 | buy | nothing on sale by that key (or it's retired) |
| `owned` | 409 | buy | a skin, item or mod they have already |
| `pack-owned` | 409 | buy | a pack whose pieces are all theirs already |
| `owns-piece` | 409 | buy | a pack sold only to players who own none of it; `owned` says which pieces they have |
| `bought-before` | 409 | buy | a first-purchase-only product, and the player has bought in the game before |
| `not-yet` | 409 | buy | before its on-sale start; `from` says when (milliseconds) |
| `unknown-charge` | 404 | pay | no charge by that id for this player in this game |
| `expired` | 409 | pay | the charge wasn't paid in time: make a new one |
| `withdrawn` | 409 | pay | the game's server withdrew the charge |
| `offline` | 503 | buy, pay, open | the app can't reach PlayerTwo |

**Full screen.** The sheet is a window of the app's, put in front of everything. On a Mac it shows over a game in full
screen in a space of its own. On Windows nothing can show over a game in *exclusive* full screen, so Windows takes the
game out of it while the sheet shows: use borderless (windowed) full screen, or leave exclusive full screen before the
call and go back once it answers. On Linux it depends on the window manager; borderless is the safe choice there too.

**Nothing is sold offline**: with no connection the sheet never opens, and the three calls answer 503
`{"code": "offline"}` (not queued, as changes are).

**PlayerTwo's record is the truth.** Read `store.owned` when the game starts: a purchase whose answer the game never
got (it closed while the sheet was open) is the player's all the same. `store.pay` on a charge already paid answers
its receipt again.

**Receipts on the game's server**, exactly as on the web
([Receipts](https://playertwo.plus/docs/sdk#store-receipts)): a JWT typed `p2-buy`, signed RS256 with the same keys
as launch tickets (`/.well-known/p2-keys.json`), `iss` `https://playertwo.lol`, `aud` the game's slug, good for an
hour. Check it with the keys, or send it to `POST https://playertwo.plus/api/v1/sdk/server/store/receipt` with
`{"receipt": "..."}` and the game's server key, which answers `{"valid": true, "player": {"id"}, "product" or
"charge", "payment", "amount", "test", "at", "exp"}` or `{"valid": false, "code"}`. The studio's `purchase` webhook
hears every purchase too. Never trust the game's own word for a purchase on the server: trust the receipt.

In each helper, a purchase and its three ends:

```csharp
// Unity
var r = await PlayerTwo.Buy("gold-pack");                       // null: not started by the app, or no answer
if (r == null) return;
if (r.TryGetValue("ok", out var ok) && ok is bool yes && yes) SendToServer((string)r["receipt"]);
else if (r.ContainsKey("reason")) CloseShop();                  // not now
else Say((string)r["code"]);                                    // busy, owned, no-game, offline, ...
```

```gdscript
# Godot
var r = await PlayerTwo.buy("gold-pack")                        # null: not started by the app, or no answer
if r == null:
	return
if r.get("ok") == true:
	send_to_server(r["receipt"])
elif r.has("reason"):                                           # not now
	close_shop()
else:
	say(r.get("code"))                                          # busy, owned, no-game, offline, ...
```

```cpp
// Unreal
P2->Buy(TEXT("gold-pack")).Next([](FPlayerTwoAnswer A)
{
	if (A.IsBought()) SendToServer(A.GetString(TEXT("receipt")));
	else if (A.IsCancelled()) CloseShop();                      // not now
	else Say(A.Code);                                           // busy, owned, no-game, offline, ...; "" when not answered
});
```

## The launch ticket

A JWT signed RS256: `header.claims.signature`, each part base64url. The app gets a new one every time it starts the
game online, and keeps it, so the game also starts offline for 14 days after the last launch online.

| Claim | |
|---|---|
| `iss` | `playertwo.lol` (a fixed name every ticket carries, not an address) |
| `sub` | the player's id for this game (different in every game) |
| `h` | their handle |
| `g` | the game's slug |
| `b` | the build installed (a download's id) |
| `d` | the computer (the same as `P2_DEVICE`) |
| `k` | `full`, `demo` or `test` (the game's developer, or an admin) |
| `iat`, `exp` | when it was made, and when it runs out (seconds) |

To check one:

1. Its header's `alg` is `RS256`. Its `kid` names the key.
2. The keys are at `https://playertwo.plus/.well-known/p2-keys.json`: a JWK set, each key with its `pem` beside it.
   Keep the set, and fetch it again when a ticket names a `kid` you don't have (PlayerTwo publishes the next key
   before it starts signing with it). Build the production key in too, so a ticket checks with no network at all.
3. The signature is RSASSA-PKCS1-v1_5 with SHA-256 over the ASCII of `header.claims` (as they appear in the token).
4. `iss` is `playertwo.lol`, `g` is your game's slug (built into the game, never read from `P2_GAME`), `d` equals
   `P2_DEVICE`, `exp` is after now, and `k` is `full`, `demo` or `test`. A full build shouldn't take a `demo` ticket.

With OpenSSL, given a ticket in `$T` and a key's `pem` saved as `key.pem`:

```sh
b64url() { tr '_-' '/+' | awk '{ n = length($0) % 4; if (n == 2) $0 = $0 "=="; if (n == 3) $0 = $0 "="; print }' | base64 -d; }
printf '%s' "$(echo "$T" | cut -d. -f1-2)" > signed.txt
echo "$T" | cut -d. -f3 | b64url > signature.bin
openssl dgst -sha256 -verify key.pem -signature signature.bin signed.txt
echo "$T" | cut -d. -f2 | b64url        # the claims, to check as above
```

A `p2-license.json` sits beside every install of the full game: who it was installed for, the game, the build, when,
and a license signed the same way (`k` is `license`; it has no device and no expiry, and is never a ticket). It says
whose copy it is if one ever turns up somewhere else; a game doesn't need to read it.

## Updates, and the game's own folder

The app installs a game into a folder of its own and keeps two files of its own at the top of it: `p2-license.json`
(above) and `.p2-manifest.json` (what it installed: each file's size, time and SHA-256). Leave both alone.

A build kept in chunks (every build but an installer, once Player Two has cut it: the docs' "Updates in chunks")
updates by downloading only the chunks the installed version lacks and building the new version beside it. The old
version plays until the new one is whole and checked; the swap waits for the game to close. So:

- **A file of the build that the game changes is put back.** An update, and the library's **Verify files**, give every
  file of the build its build's bytes. Keep anything the game writes (saves, settings, logs, caches) in a file the build
  doesn't have, best of all in the player's own folders (`Application.persistentDataPath` in Unity, `user://` in
  Godot), which the app never touches.
- **A file the build doesn't have is kept**, carried over to the new version (a save beside the game survives), as
  long as the install was made in chunks. An install from before chunks is replaced whole the first time, as before.
- **Keep the build's layout steady between versions.** A file that is the same, or the same but in a few places, costs
  the player almost nothing to update. A data archive that changes from end to end with any change (a packed archive
  with its own compression, a whole-build installer) is downloaded whole each time.
- **Run permission and links:** the app keeps a file's run permission as the build has it (a zip's or tar's Unix modes;
  `p2 push` from a Mac or Linux sends the folder's own) and its symbolic links that stay inside it (a Mac app's
  frameworks).

`p2 push --platform windows|mac|linux` sends a build from its folder, only the chunks the game doesn't have yet
(https://playertwo.plus/docs#dev-push).

## Protection

The developer picks one of three in the studio, and the game's page says which:

- **DRM-free** (`none`): the files run anywhere.
- **Launcher** (`launcher`, the default): the app hands the game its ticket; the game may check it or ignore it.
- **Ticket required** (`ticket`): the game starts only with a valid ticket.

Anyone can ask: `GET https://playertwo.plus/api/v1/games/<slug>/protection` answers `{"game": ..., "protection": ...}`.

The helpers' protected mode, `require_ticket()` (`RequireTicket()` in Unity and Unreal), is for "Ticket required". Await it
before the game does anything. It lets the game start with a valid ticket for its slug and this computer; without
one, it asks PlayerTwo how the game is protected (and remembers the answer), and lets a DRM-free or launcher-gated
game start, so switching the game to either in the studio turns protected mode off without a new build. Otherwise it
shows "Open PlayerTwo to play" and quits. A demo build passes `demo = true` (`bDemo` in Unreal), which also takes a
demo's ticket.

Protection stops a game's folder being copied to another computer and played there. Anything in a game's own files
can be changed by someone determined enough; what can't be copied is what lives on PlayerTwo: trophies, stats,
leaderboards and cloud saves, which only a real session gets.

## The production key

The helpers carry PlayerTwo's production key (key id `8Tng8H4HH8tI-YDm`, put in on 2026-10-21 from
`https://playertwo.plus/.well-known/p2-keys.json`), so a game checks its ticket offline from its very first start.

When the key changes (`TICKET_KEY_NEXT`, see `src/server/tickets.ts`), add the new key's `pem` beside the old one in
`ProductionKeys` (`PlayerTwo.cs`, and `PlayerTwoTicket.cpp` in the Unreal plugin) and `PRODUCTION_KEYS`
(`player_two.gd`). Games already out fetch it from the published set by themselves.

The helpers fetch the set from PlayerTwo's own address, built into the game (`Site`), never from `P2_API`: anyone can
set an environment variable, and a key server the environment names would let anyone sign their own tickets.

## Unreal

`unreal/PlayerTwo/` is a plugin for Unreal Engine 5.3 or later, on Windows, Mac and Linux: the same calls as the Unity
and Godot helpers, for C++ (`UPlayerTwoSubsystem`, a game instance subsystem) and Blueprints (the PlayerTwo nodes).

> **Not compiled yet.** It was written on 2026-12-16 without an Unreal Engine or a compiler at hand, to UE 5.3 to 5.5's
> APIs. Build it in your engine before you rely on it, and expect a small fix or two.

**Putting it in**

1. Copy the `PlayerTwo` folder into your project's `Plugins/` folder (`MyGame/Plugins/PlayerTwo/PlayerTwo.uplugin`).
   It is source only: the editor builds it as it opens the project, which needs Visual Studio (Windows) or Xcode
   (Mac). A Blueprint-only project builds it too, once it has one C++ class (Tools, New C++ Class).
2. It is on as soon as it's there (Edit, Plugins, PlayerTwo).
3. Set your game's address in Project Settings, Plugins, PlayerTwo, **Game** (`playertwo.plus/game/<this>`). It goes
   in `Config/DefaultGame.ini`, under `[/Script/PlayerTwo.PlayerTwoSettings]`, and is built into the game: a ticket
   for any other game is refused. Leave **Site** as it is.

**C++**, from your game instance (add `"PlayerTwo"` to your module's `PublicDependencyModuleNames`):

```cpp
#include "PlayerTwoSubsystem.h"

void UMyGameInstance::Init()
{
	Super::Init();
	UPlayerTwoSubsystem* P2 = GetSubsystem<UPlayerTwoSubsystem>();
	// Only for "Ticket required": it never stops a DRM-free or launcher-gated game.
	P2->RequireTicket().Next([Weak = TWeakObjectPtr<UMyGameInstance>(this)](bool bMayStart)
	{
		if (bMayStart && Weak.IsValid()) Weak->ShowMenu();
	});
	P2->Me().Next([](FPlayerTwoAnswer A) { UE_LOG(LogTemp, Log, TEXT("Hello %s"), *A.GetString(TEXT("player.handle"))); });
	P2->UnlockTrophy(TEXT("first-light"));                       // the app shows the toast
}

void UMyGameInstance::BuyGold()
{
	GetSubsystem<UPlayerTwoSubsystem>()->Buy(TEXT("gold-pack")).Next([Weak = TWeakObjectPtr<UMyGameInstance>(this)](FPlayerTwoAnswer A)
	{
		if (!Weak.IsValid()) return;
		if (A.IsBought()) Weak->SendToServer(A.GetString(TEXT("receipt")));   // { ok: true, receipt, exp, product, count, test }
		else if (A.IsCancelled()) Weak->CloseShop();                           // { ok: false, reason: "cancelled" }: not now
		else Weak->Say(A.Code);              // busy, owned, no-game, offline, ...; "" with bAnswered false: not started by the app
	});
}
```

Every call returns a `TFuture<FPlayerTwoAnswer>` at once and never blocks the game thread; `.Next` runs on the game
thread when the app answers. An answer has `bAnswered` (false when the game wasn't started by the app, or the app didn't
answer in time), `Status`, `bOk` (2xx), `Code` and `Error` (a refusal's), `bOffline`, `bQueued` and `Json`, the whole
answer; read its fields by path with `GetString`, `GetNumber`, `GetBool`, `GetJson` and `GetCount` (`"player.handle"`,
`"bought.0.receipt"`, `"deal.product.key"`: the store's reads answer as [The store's answers](#the-stores-answers) shows).
`Call(Method, Args)` makes any call of the bridge.

**Blueprints**: the PlayerTwo nodes, each with pins that fire when the app answers, on the game thread.

- In your GameInstance's Event Init: **PlayerTwo Require Ticket**, its **Passed** pin to Open Level (your menu). On
  **Failed** do nothing: the screen already says "Open PlayerTwo to play", and the game quits a few seconds later.
- A trophy: **PlayerTwo Unlock Trophy** (Key `first-light`). Stats, scores, saves, presence, the store's lists: the
  nodes of the same names, with **Answered** and **Refused** pins, and **PlayerTwo Call** for any call by its name.
  **PlayerTwo Get Save Text** reads back what **PlayerTwo Load Save** answered ([Cloud saves](#cloud-saves)). The
  store's nodes answer PlayerTwo's own: **PlayerTwo Store Deal**'s deal is at `deal` (Get String, `deal.product.key`),
  **PlayerTwo Has Addon**'s yes or no at `owned` (Get Bool) ([The store's answers](#the-stores-answers)).
- Selling: **PlayerTwo Buy** (Key `gold-pack`), with three pins. **Bought**: **PlayerTwo Get String** (Answer,
  `receipt`) to your server, or **PlayerTwo Store Owned** to show what the player has. **Cancelled**: close your shop.
  **Refused**: the Answer's **Code** (break the struct) says why. **PlayerTwo Pay** (a charge's id) is the same, and
  **PlayerTwo Open Store** (Kind and Key, both optional) fires Bought when the player bought something on the shop
  screen (**PlayerTwo Get Bought** gives each receipt) and Cancelled when they closed it having bought nothing.
- Read an answer with **PlayerTwo Get String**, **Get Number**, **Get Bool**, **Get Json**, **Get Count** and
  **Get List** (each thing in a list, as an answer of its own).

**How it works**, where it differs from the other helpers:

- The bridge is spoken to over a plain socket on `127.0.0.1`, not through the engine's HTTP module: that gives up on a
  request silent for 30 seconds (`HttpActivityTimeout`), and a sale waits minutes on the player. Each call has a
  thread of its own (never the engine's pool, which a long wait would hold up), and ends with the game instance.
- Take an answer with `.Next`, never `.Get()` or `.Wait()` on the game thread: the answer is handed over on the game
  thread, so waiting there for it waits forever.
- The launch ticket is checked with the engine's own OpenSSL (RS256 over the JWT, `EVP_DigestVerify` with SHA-256), on
  Windows, Mac and Linux. PlayerTwo's site (keys, protection) is asked through the engine's HTTP module.
- What it keeps (the published key set, the game's protection as last seen) is in `Saved/PlayerTwo/`.
- "Open PlayerTwo to play" is a black screen over the game's viewport; the game quits 6 seconds later. Played in the
  editor it doesn't quit the editor: the screen stays until you stop playing (as Unity's editor ignores a quit).
