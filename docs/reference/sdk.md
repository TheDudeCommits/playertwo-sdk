---
title: "Game SDK for web games · PlayerTwo"
url: https://playertwo.plus/docs/sdk
description: "The PlayerTwo game SDK (npm i playertwo-sdk, or one script tag): multiplayer rooms with no server of your own, trophies, leaderboards, cloud saves, stats, presence and in-game purchases for web games on PlayerTwo (playertwo.plus), every call with an example."
source: PlayerTwo (https://playertwo.plus), made from the page itself
---

Documentation · Game SDK

# PlayerTwo's game SDK

The PlayerTwo SDK is a small JavaScript library for web games on PlayerTwo (playertwo.plus). It gives a game multiplayer rooms with no server of your own, trophies, XP and levels, stats, leaderboards, cloud saves, presence and in-game purchases, all through each player’s one PlayerTwo account. PlayerTwo hosts the game at its own address, and AI agents can publish and update it through the MCP server.

Install it with `npm i playertwo-sdk`, or add one script tag (below). The package loads the script from `https://playertwo.plus/sdk/v1.js` (`SDK_URL`), the address a script tag names too, as below; use version 0.2.12 or later. A Unity WebGL or Godot web game makes the same calls from C# or GDScript: [Unity and Godot](https://playertwo.plus/docs/sdk/engines). Back to [the documentation](https://playertwo.plus/docs), or see [how PlayerTwo compares](https://playertwo.plus/developers/compare) with other places to publish a web game.

1. **Your game asks** It calls the SDK: `p2.trophies.unlock("first-win")`. It never holds the player’s sign-in.
2. **PlayerTwo's host carries it** The player's page around the game, or the PlayerTwo app, sends it with the play session only it knows.
3. **The player sees it** A trophy's toast over the game, their level, their friends seeing what they play.

## Quick start

Put the script on your game’s page and call `PlayerTwo.init()` once, early. It answers with who is playing and every call below.

index.html

```
<script src="https://playertwo.plus/sdk/v1.js"></script>
<script>
  PlayerTwo.init()
    .then(async (p2) => {
      console.log(p2.player.name, "level", p2.player.level);
      await p2.trophies.unlock("first-win");
    })
    .catch((e) => {
      /* not on PlayerTwo (e.code is "not-on-player-two"): the game plays without trophies or saves */
    });
</script>
```

### Where it works

The services are for games PlayerTwo hosts: a web build kept here (one .html, or a .zip of your export), or downloads players get from PlayerTwo and play in its app. A game played on its own site gets them in PlayerTwo’s player once its developer turns on [PlayerTwo Connect](https://playertwo.plus/docs/sdk/connect), with a signed identity its own servers can trust.

- **On PlayerTwo** (`PlayerTwo.env` is `"p2"`): your game runs in PlayerTwo’s player, at its own address on the games host ([hosting](https://playertwo.plus/docs/hosting)), where PlayerTwo puts this script in its page for you. The SDK says hello to the page around it, takes a private channel from it, and every call goes over that channel. In the PlayerTwo app, the same calls go to the app’s local bridge.
- **On localhost** (`"local"`): a stand-in answers every call from memory, so you can build without PlayerTwo.
- **Anywhere else** (`"disabled"`): `init()` rejects after 1.5 seconds with code `not-on-player-two`, and your game plays on without services. Or, with `{ required: true }`, the page says “Play this on PlayerTwo” with a link, and stops. In PlayerTwo’s player, where a slow connection can make init give up too, the SDK goes on asking: [Started late](https://playertwo.plus/docs/sdk#started-late).

### Started late

On a slow or heavily filtered connection the player’s page may not answer your game’s hello in time: `init()` gives up after its `timeout` and your game runs `"disabled"`. From Dec 14, 2026, in PlayerTwo’s player the SDK doesn’t stop there. It goes on saying hello in the background, and once the page answers it tells your game, so it can go live mid-session:

```
PlayerTwo.init({ timeout: 2500 }).then(goLive, (e) => playWithoutPlayerTwo(e.code));
const off = PlayerTwo.on("ready", (p2) => goLive(p2));   // PlayerTwo found after init gave up
// off() stops listening; from npm: import { on } from "playertwo-sdk"; on("ready", goLive)
```

- **When it asks again**: only in a frame of PlayerTwo’s player (the page around your game is one of PlayerTwo’s); never in the PlayerTwo app, with the stand-in (`local`), or on another site, where nobody would answer. After init gave up with `not-on-player-two` (no answer within `timeout`), `timeout` (the page said it was opening the session, then nothing for 20 seconds), or a refusal the page couldn’t help: PlayerTwo’s servers not reached (status 0), busy (429) or failing (5xx). A refusal with a reason (`signed-out`, `moved`, `trial-over` and the rest) is the answer, and ends it. (After `timeout` or a refusal, `PlayerTwo.env` already says `"p2"`: the page answered.) On localhost (and `*.localhost`), a hello nobody answers in time still means the stand-in, as before, so there it asks again only after a refusal that may pass.
- **How often**: its first hello 2 seconds after init gave up, then twice as long each time (4, 8, 16, 32 seconds) up to once a minute; after the page says it is opening the session, the next waits 60 seconds. 10 minutes after init gave up it stops for good: 13 hellos at most, and nothing else is sent to the page meanwhile. Each hello is the one init sends, with `retry`: its number.
- **Once found**: `PlayerTwo.env` turns `"p2"`; `PlayerTwo.init()` called from then on and `PlayerTwo.ready` (read it again: it is a new promise) answer `p2`; the promise init gave you before stays rejected (a promise settles once). With `{ required: true }` the page’s “Play this on PlayerTwo” goes, and init’s promise, which never settled, resolves. `PlayerTwo.on("ready", fn)` calls `fn(p2)` once; one added after that is called a moment later. Never when init itself found PlayerTwo: init’s answer is that, so `goLive` runs once either way. It takes `"ready"` and a function, and throws `bad-handler` for anything else. Nothing else changes: `p2` is the one init would have given.
- **Calls made while it was disabled**: a game whose init gave up has no `p2`, so it made none, and nothing is sent for it later. What the SDK does by itself waits instead: your game’s errors (up to 10) go to your studio once it is found, the black box keeps keeping, and in a build PlayerTwo hosts whose saves follow the player, what your game wrote to `localStorage` or IndexedDB meanwhile goes up once found, over what the cloud had (the newest write wins).
- **What your game redoes when it goes live late**. _Saves_: read `p2.saves.list()` before you write, since the player may have newer cloud saves than the game started with; keep both or ask, never write over one unread. _Who is playing_: `p2.player`, `p2.demo`, `p2.test` and `p2.guest` are known only now, and a demo’s limits hold from now. _What was earned_: a trophy, a best or a stat from while it was disabled was never sent; send what your game kept (a trophy once, the best score), and remember a session earns no trophies in its first ten seconds, counted from now. _Rooms_: a match played meanwhile wasn’t one of PlayerTwo’s rooms; join with `p2.rooms.join` at the next match or menu, not in the middle of one. _Tracking_: say `p2.loading.done()` if loading is over and `p2.gameplay.start()` if play is under way, since what you said before went nowhere; `p2.track` counts from now. _Listeners_: `p2.on("overlay")`, `"flush"`, `"ad"`, `p2.party` and the rest are added on `p2` now.
- **Counted**: the Player keeps it with the visit as `p2.late`, and a hosted game’s page that still had no session 10 seconds after it loaded as `p2.silent` ([Players and the store](https://playertwo.plus/docs/sdk#analytics)); a bug report carries both in its `start` ([Bug reports](https://playertwo.plus/docs/sdk#bug-reports)).
- **Unity and Godot**: their bridges ([engines](https://playertwo.plus/docs/sdk/engines)) keep the answer init gave: a late find doesn’t reach C# or GDScript yet.

### Building without PlayerTwo

On localhost the stand-in knows no trophies unless you tell it. Give it yours, and it refuses a key that isn’t among them, as PlayerTwo would:

```
const p2 = await PlayerTwo.init({
  local: { trophies: [{ key: "first-win", name: "First win", tier: 1 }] },
});
// on localhost: answered from memory; on PlayerTwo: the real thing
// local: true (or { force: true, trophies }) uses the stand-in wherever the game runs
// local.feeds: what p2.feeds.get answers there, { "x-posts": { items: [...] } } or { "scores": { body: {...} } }
// local.calls: what p2.calls.run answers there, { "hint": { status: 200, body: {...} } } or { "hint": (data) => ({...}) }
```

There, `p2.track` and your errors are said in the console and kept nowhere, `p2.feeds.get` answers from `local.feeds` (unsigned: each `sig` is null), and `p2.calls.run` from `local.calls`: a call’s `{ status, body }`, or a function of the data it was sent that gives the body (or a promise of it). The stand-in never calls anything itself, and checks only that the data is an object of text, numbers and true/false (it doesn’t know your call’s inputs); an unsigned answer, and `no-such-call` for a name it hasn’t got.

**A party on localhost.** Open your game in two or more tabs with `?p2-party` in the address (or `local: { party: true }`) and they are one PlayerTwo party, for [playing together](https://playertwo.plus/docs/sdk/travel#party-play): `p2.party.get()` lists them, the oldest tab leads (the next one when it closes), and what the leader’s tab sets with `p2.presence.set(text, { join })` reaches every other tab’s `p2.party.on("lead")` and `p2.party.lead()` at once (on PlayerTwo, within a few seconds). A tab opened with `?p2-party=lead` (`local: { party: "lead" }`) takes the lead, and in the console `PlayerTwo.local.party("lead")`, `("leave")` and `("join")` change it as you test. Each tab is then a player of its own, with the same id in `p2.player`, the party and the rooms it joins, as on PlayerTwo; `?p2-party=0` turns it off over `local.party`. Without it, a tab has no party and every tab is the stand-in’s one player, as before. The stand-in’s travel goes nowhere, so the party isn’t moved between games here.

### The script and its parts

From Dec 16, 2026, `https://playertwo.plus/sdk/v1.js` is the SDK’s core: about 110 kB (35 kB gzipped), everything a game uses as it starts (init, saves, trophies, the store, touch controls, its errors and loading, and the saves of a build PlayerTwo hosts). On a game PlayerTwo hosts, the core is in the page itself. The rest loads the first time your game needs it, from PlayerTwo, once a page:

- **Rooms** (about 26 kB gzipped): at the first `p2.rooms` call that goes to a room (`join`, `create`, `party`, `world`, `watch`, `live`, `replays`, `replay`). `p2.rooms.simulate()` answers at once, as before.
- **The stand-in** on localhost (about 8 kB): as `init()` starts there; init answers once it is in.
- **Clip it, the bug replay, On air and the creator recorder’s loader** (about 6 kB): in PlayerTwo’s player, once PlayerTwo is found and the page wants one of them, as they started before (the part comes first, then the bug replay records from 3 seconds on, as it did). Until it is in, `p2.clips.available()` answers as it will then, and a `p2.clips.mark()` waits for it. `p2.creator.open()` loads it when it is first opened.
- **`PlayerTwo.transfer`** (about 1 kB): when your old site calls it.

Every call into a part already returned a promise, so your code doesn’t change: one made while its part loads waits for it. A part that can’t be loaded (no connection) rejects with `offline`, and is asked for again at the next call. Each part’s file is named by what is in it (`/api/v1/sdk/part/v1-rooms.<hash>.js`), so a core only ever loads its own parts, and a browser keeps each for a year. They come from where the core came from (else from `https://playertwo.plus`), sent with CORS and `Cross-Origin-Resource-Policy: cross-origin`, so a cross-origin isolated page loads them too; a page with a Content-Security-Policy allows `https://playertwo.plus` in `script-src`, as it does for the core.

**A copy in your own files** (an offline build, a desktop program made with web tech, Node): copy `https://playertwo.plus/sdk/v1.full.js`, the whole SDK in one file (about 227 kB, 71 kB gzipped), which loads nothing more. A copy of `v1.js` alone loads its parts from PlayerTwo, and only for 30 days after a newer SDK goes out.

## Every call

Every call returns a promise. A refusal rejects with an Error that has a code and a status.

### init

```
const p2 = await PlayerTwo.init({ required: false, timeout: 1500 });
p2.player  // { id, handle, name, picture, creature, level }  id: theirs for your game only
p2.game    // { slug, title }
p2.test    // true while its developer (or an admin) tests it: see Test mode
p2.demo    // true in a demo: demos earn no trophies
p2.params  // the invite params the player came with, or null
p2.env     // the same as PlayerTwo.env: "p2" | "local" | "disabled"
p2.app     // "ios" in PlayerTwo's iPhone app, "desktop" in a desktop game made with web tech, else null
p2.call("trophies.list")  // any call by its name: the helpers here are these

PlayerTwo.ready  // a promise of the same p2, once init has run (for code that starts before or apart from it)
PlayerTwo.v      // 1: this script's version
```

The player’s `id` is the same every time for your game, and different in every other game, so games can’t line up their players with each other’s. Their handle and name are public. PlayerTwo never tells a game a player’s email or anything about their balance.

`p2.app` is `"ios"` while your game plays in PlayerTwo’s iPhone app. There `p2.store.buy` and `p2.store.pay` open the app’s own pay sheet and pay from the player’s Balance. A few things are off in the app and answer as off: donations (`p2.donate.available()` is false), ads, notifications, travel and PlayerTwo’s shop screen (`p2.store.open()` rejects `no-store`). Inside the app, never send the player to a price or a page on the web to buy something (Apple’s rule 3.1.1).

### me

```
const { player, game, session, test, demo, from } = await p2.me();
// from: "web" (PlayerTwo's player) or "desktop" (the app)
```

### Trophies

```
const { trophies, xp, level } = await p2.trophies.list();
// each: { key, name, how, tier, xp, hidden, art, earned: { at, n } | null, share, rarity }
// a hidden one the player hasn't earned: name, how and art are empty

const won = await p2.trophies.unlock("flawless-duel");
// { trophy, new, n, xp: { gained, total }, level, complete? }
// new: false if they had it; n: which player to earn it they are (No. 1 is the first)
// complete: the completion trophy, earned with this one
// xp.pending: XP that waits until your game counts toward levels
```

The player’s host shows the trophy arriving over your game; your game doesn’t have to. Define trophies in your studio (each game’s card, Trophies) or through your agent: a key your code uses, a name, how to earn it, a tier, hidden or not, its sign, optionally a stat and target, optionally “only my server can give it”.

A guest’s trophy (`p2.guest`; [Guests](https://playertwo.plus/docs/sdk#sign-up)) is kept for them until they sign in, when their account earns it, numbered, with its XP. Until then the answer has `guest: true`, `n: null` and no XP; the same rules hold (not in a demo, not in a session’s first ten seconds, never a server-only one).

### Add-ons

```
const list = await p2.addons.list();
// each add-on on sale: { key, name, about, price, owned }

if (await p2.addons.has("night-map")) unlockNightMap();
// true once the player has bought it; one taken off sale stays theirs
```

Add-ons are more of your game sold on their own (a map, a chapter, a skin pack) to players who have it. Make them in your studio (each game’s card, Add-ons): a key your code asks for, a name, a line about it, a price. Players buy them on your game’s page; ask again when your game opens, or when the player comes back to it. Building without PlayerTwo, the stand-in takes `local: { addons: [{ key, name, owned }] }`. Where it matters that the player can’t fake it, ask from your server (`GET /api/v1/sdk/server/addons`, below). On a computer, the PlayerTwo app answers these calls once it is updated.

### In-game purchases

```
// products you made in your studio
const sold = await p2.store.list();      // [{ key, kind, name, about, picture?, price, qty?, contents?, owned, count? }]
const mine = await p2.store.owned();     // [{ key, kind, count?, test? }]
const r = await p2.store.buy("blaze-ball");
if (r.ok) equip(r.product.key);          // r.receipt: signed, for your server

// or no shop of your own: PlayerTwo's, with try-on and your daily deal
p2.store.onTryOn((p) => preview(p));     // what they look at, then null
const { bought } = await p2.store.open();

// or your own shop at your own prices: a charge your server made
const paid = await p2.store.pay(chargeId);
if (paid.ok) show(paid.charge.ref);      // your server gives it (paid.receipt, or its webhook)
else if (paid.reason === "cancelled") {} // they said not now
```

Sell inside your game through PlayerTwo’s payments, two ways: **products** you make in your studio (`p2.store.list`, `p2.store.owned`, `p2.store.buy`, or PlayerTwo’s ready-made [shop screen](https://playertwo.plus/docs/sdk#store-shop), `p2.store.open`, with try-on and a [daily deal](https://playertwo.plus/docs/sdk#store-deal)), or **charges** your own server makes at your own prices, for what your game keeps itself (`p2.store.pay`). Either way PlayerTwo’s own card takes the player’s yes and the money, and you get 80%. How each works, every limit and every refusal: [In-game purchases](https://playertwo.plus/docs/sdk#purchases).

**Only through PlayerTwo.** A game on PlayerTwo sells only here: items, coins, passes, unlocks and subscriptions through this store, donations and tips through [donations](https://playertwo.plus/docs/sdk#donate). No checkout of its own or anyone else’s (Stripe, PayPal, Paddle, Xsolla, Gumroad, a crypto wallet) and no donation links (Patreon, Ko-fi), in the game or on its site; a link to its page on another store is fine. Every web build is read for payment services as it is sent: one with a shop of its own can’t go out (listing it or bringing it out from private answers `409` `shop-outside`, with what was found, or `shop-checking` while a big build is still being read: send it again in a minute). A game that is out and starts one gets a notice and 24 hours, then is archived until a build without it is made its build, which puts it back by itself. PlayerTwo can give more time: a new deadline in a new notice, an archived game back up until then. **Downloads** (your Windows, Mac and Linux builds, from December 15, 2026) are read for the same thing as they are uploaded, while they wait for PlayerTwo’s look, on a machine of their own: every file inside them (a .zip, .tar.gz, .7z, .pkg, .deb or .rpm opened, an Electron app’s `app.asar`, a zip added to the end of a program as NW.js does), pages, scripts and other texts as a web build’s are, and programs and libraries for the text inside them (Unity’s managed DLLs and `global-metadata.dat`, a Godot `.pck`, any `.exe`, `.dll`, `.so` or `.dylib`). In a program only a page where players pay counts: a PayPal.me or PayPal payment link, a Stripe Payment Link or Checkout page, a Gumroad, Lemon Squeezy, Paddle or FastSpring checkout, an Xsolla pay station, a Tebex store, a Ko-fi, Patreon or Buy Me a Coffee page. A store’s purchase library in your build (Unity IAP, Steamworks’ in-game purchases, Epic’s, StoreKit, Google Play Billing, the Microsoft Store’s) or a payment service’s own SDK is seen and never counts by itself, nor is anything in a third-party library’s own files (`node_modules`), nor licence and credits texts, nor the engines’ own libraries. A game whose downloads players can get carry a shop of its own can’t come out of private or back from archived (`409` `shop-outside`, each find naming its download, like `Windows build 1.2: MyGame/MyGame.exe`; `shop-checking` while one is still being read), and one that is out gets the same notice; upload the downloads again without it, and once PlayerTwo has approved them and they read clean, the notice closes and an archived game is back up by itself. A read stops at 512 MB of any one file, 4 GB and 12 minutes in all; what it can’t open (a Unity bundle packed with LZ4 or LZMA, a locked Godot pack, an Unreal pak’s compressed parts, an installer’s packed files, a .dmg, .msi or AppImage) is said, and a download read only in part neither stops your game nor closes a notice: a person at PlayerTwo looks at it. The [developer terms](https://playertwo.plus/developer-terms#shops) say it in full.

### Donations

```
// your studio put donations inside the game (Sell, Donations: "Inside the game")
if (await p2.donate.available()) showMyDonateButton();    // true or false
myDonateButton.onclick = () => p2.donate.open();           // PlayerTwo's sheet, over the game
// { shown: true } once it closes; { shown: false, reason: "off" | "placement" | "too-soon" } where it wasn't

// or PlayerTwo's own button, if you draw none: a pixel heart and "Support the dev"
const b = await p2.donate.button();  // bottom-right; { corner } or { parent: myMenuElement }; null while off
```

Players can donate to you for your game, a free one too, and **the entire donation, minus the transaction fees, goes to your studio**: PlayerTwo takes no cut. It goes into your studio’s Money with your sales, claimable after the same 14 days, paid out the same way. Turn it on in your studio (each game’s Sell, **Donations**) and pick **its one place**: **On its page**, where PlayerTwo’s card shows under “The builder” in your words, colour and picture (or PlayerTwo’s own look), or **Inside the game**, where you draw the button however you like and call `p2.donate.open()` from the player’s press, or drop in PlayerTwo’s with `p2.donate.button()`. Never both: the other place refuses (`"placement"`). `p2.donate.available()` says whether to show your button.

A donation is a gift: **nothing in the game comes with it**, and your game never learns of one. `p2.donate.open()` answers only that the sheet was shown, never how much or whether anything was given, and the `donation` webhook carries no player id. So don’t put it in your shop or offer anything for it: things for sale go through [in-game purchases](https://playertwo.plus/docs/sdk#store). A press of the player’s opens the sheet at once, however soon after the last: call `open()` within a second of the press (the SDK sends the browser’s own sign of one, `navigator.userActivation`). Asked for without a press, it opens at most once every two minutes (`"too-soon"`). It never opens over another of PlayerTwo’s sheets (`busy`), and only in PlayerTwo’s player on the web (`no-donate` elsewhere). Building without PlayerTwo, the stand-in says it’s on and shown. Each donation is $2 to $500, with up to 280 characters of the player’s words and their name if they choose: you see them in your studio and hear of each one (an email and a push you can turn off), and your webhooks hear `donation` ([webhooks](https://playertwo.plus/docs/webhooks)). Nobody donates to their own team’s game, and a donation can’t be refunded by the player.

### Ads

```
const { rewarded, breaks } = await p2.ads.available();  // what this player sees here now
if (rewarded) showWatchAdButton();                           // "Watch an ad: second wind"
watchAdButton.onclick = async () => {
  pauseGame();
  const r = await p2.ads.rewarded();                         // PlayerTwo's ad, over the page
  resumeGame();
  if (r.rewarded) giveSecondWind();                          // only when they watched it to the end
  // { rewarded: false, reason: "dismissed" | "no-fill" | "too-soon" | "not-pressed" | "off" | "busy" | "error" }
};

// at every natural pause (between levels, after a run, back to the menu): never during play
pauseGame();
await p2.ads.break();                                        // { shown } : PlayerTwo decides whether one shows
resumeGame();

p2.on("ad", (showing) => {});                                // an ad began or ended (your sound is off meanwhile)
```

PlayerTwo can show ads in your game, from ad networks made for browser games, and they’re PlayerTwo’s own: drawn by the player’s page over the whole game, never inside your build, so no ad code goes in your game and no ad can see it. Your game only says **when**. Two kinds: a **rewarded ad**, which the player picks on a button of yours for something you give them (a second wind, a bonus, double coins), and a **break**, a full-screen ad at a pause you pick. While one shows, your game’s sound is off (PlayerTwo turns it down and back, as it does for the player’s mix) and `p2.on("ad")` says so; pause your game yourself before you call.

**Every call resolves, never rejects**, so a game with no ads simply goes on. `p2.ads.available()` says which kinds this player sees in your game now: offer a “watch an ad” button only while `rewarded` is true. Give the reward only on `{ rewarded: true }`, once they watched it to the end. On `"no-fill"` there was no ad to show: giving the reward anyway is your call. Call `rewarded()` within a second of the player’s press (the SDK sends the browser’s own sign of one, `navigator.userActivation`; without it, `"not-pressed"`).

**PlayerTwo’s limits**, whatever the game asks: no break in a session’s first 3 minutes, nor within 4 minutes of the last ad of either kind (`"too-soon"`), so call `break()` at every natural pause and let PlayerTwo pick; a rewarded ad at most once every 30 seconds; never over another of PlayerTwo’s sheets (`"busy"`); an ad that hasn’t ended after 2 minutes is given up on (`"error"`). Not every network has breaks: with none that does, `break()` answers `"no-fill"`. In the EU, the UK and Switzerland the ad network asks the player’s consent first, once, in a small message of its own. Ads show only in PlayerTwo’s player on the web, to signed-in players: never in the app on a computer, nor to a guest, and both are `false` there (and anywhere outside PlayerTwo). Your team and your testers always see both kinds, and test ads where the network has them, whichever half they’d be in: never click an ad on your own game, which the network counts against the account. Building without PlayerTwo, the stand-in says both kinds are on and every ad was watched.

**Who has them now.** Ads are being tried in PlayerTwo’s own games first, starting with On The Cruise, where half of the players see none, to measure what they cost in play time. Studios will be able to turn them on for their games after that: the ads’ money will be split 50/50 between the studio and PlayerTwo, and the calls above work the same in every game, so a game can add them now (with ads off, `available()` answers both false).

### Stats

```
await p2.stats.add("duels-won");        // by 1
await p2.stats.add("gold", -50);         // or any whole number
await p2.stats.set("highest-floor", 12);
const { stats } = await p2.stats.get();  // { "duels-won": 3, ... }
const floor = await p2.stats.get("highest-floor");
// set and add answer { stats, unlocked }: a trophy waiting on a stat is earned
// by itself when the stat reaches its target, and comes back in unlocked
```

A stat can also be a record on the game’s page (your studio’s Trophies and boards, **Records**): its highest or lowest across your players and who holds it, all of them added up, a player’s average, or how many players have it. A leaderboard’s best score can be one too.

### Leaderboards

```
const s = await p2.scores.submit("time-attack", 83400);
// { value, best, new, previous, rank, total }: only a player's best is kept

await p2.scores.list("time-attack");                       // the top 10
await p2.scores.list("time-attack", { around: "me" });     // around the player
await p2.scores.list("time-attack", { friends: true, limit: 25 });
// { board, rows: [{ rank, value, at, player: { id, handle, name, picture }, me? }], total, me }
```

Define boards in your studio: higher or lower is better, a number, a time in milliseconds or points, the lowest and highest score it takes, how many seconds a player waits between scores, and whether only your server sends its scores (trusted). A player who keeps off leaderboards shows as “A player”.

A guest’s best (`p2.guest`) is kept for them until they sign in, then goes to their account’s place on the board (where it beats their own). Until then the answer has `guest: true` and no `rank` or `total`: a guest is on no board. A trusted board refuses a guest’s browser as it does anyone’s; `p2.scores.list()` still rejects `guest`.

### Columns, splits, past runs

```
// the figures your board shows beside a score, and what it is split by
const s = await p2.scores.submit("arena", 4200, {
  stats: { kills: 31, accuracy: 62.5 },
  tags: { mode: "duo", map: "docks" },
});
// { value, best, new, previous, rank, total,          // on the whole board
//   stats, tags,
//   view: { best, new, previous, rank, total } }      // among duos on Docks

await p2.scores.list("arena", { tags: { map: "docks" } });                 // one split
await p2.scores.list("arena", { tags: { map: "docks", mode: "duo" }, around: "me" });
// rows and me also have { stats, tags }; every rank and total is within the view

await p2.scores.runs("arena");                        // the player's own past runs
await p2.scores.runs("arena", { limit: 5, tags: { map: "docks" } });
// { board, rows: [{ value, at, stats, tags, best? }], total }
```

Set them on the board in your studio, or with `define_board`. Your game’s server sends the same `stats` and `tags`.

- **Also show** (`stats`): up to 8 figures, each a key, a name of up to 24 characters and a format: a number, a time in milliseconds, points, or a percent. They are whole numbers, as scores are, and a time is never below 0; a percent is 0 to 999, one decimal kept. A figure you don’t send shows as a dash. They belong to the score they came with: a new best brings its own.
- **Split by** (`tags`): up to 3 splits of 1 to 24 values each, and 1,000 views of the board at most (each split’s values and “all”, multiplied: 2 modes and 5 maps make 18). A score stands on the whole board and in each view its values make, with a best of its own in each. Send a value for each split, or leave one out: the score then stands only in the views of those you sent.
- **Keep** (`keep`): `best`, each player’s best, as every board does until you say; `runs`, their best and their last (or best) 1 to 50 runs, 10 unless you say; or `total`, all their scores added up. Runs are only ever shown to the player who made them.
- On a `total` board higher is better, `best` is the player’s total and `new` is always false. Its lowest and highest score are for each score sent. Its figures add up too, except a percent, which is the last one sent. A total stops at 9,007,199,254,740,991. A test session’s scores never mix with a player’s.
- **A mistake** (a figure or split the board doesn’t have, or a value that isn’t right) is refused in a test session with 422 `unknown-stat`, `bad-stat` or `unknown-tag`, and doesn’t start the board’s wait between scores. For a player it is left out and the score still counts: the answer names it in `dropped` (`["stats.kils"]`), and the console says it once. A list asked for a split the board doesn’t have reads the wider view, with `dropped`.
- `p2.scores.runs()` on a board that keeps no runs is empty, and in a test session refused with 409 `no-runs`. A guest has none (`guest`).
- **Changing a board with scores on it.** Figures and splits change at any time. A new split counts scores sent from then on; those before it stay on the whole board. One you take away stops showing, and shows again if you put it back with the same key. Keeping runs starts with the next score, and stopping hides those kept. Lowering how many runs you keep lets a player’s older ones go at their next score. To or from `total` is refused (409) once a player is on the board, as which way is better is: make another board.
- A guest’s scores keep their figures and splits, for up to 24 combinations a board, and come to their account when they sign in. On a board that keeps runs, those become their first.
- “Beat my score” links and records read the whole board. Players see the board on your game’s page and in PlayerTwo’s bar while they play, with a switch for each split and their own runs.
- On localhost the stand-in takes any board, figure or split; name yours in `local: { boards: [{ key, name, order, format, stats, tags, keep, runs }] }` to have mistakes refused there as in a test session.
- `room.score(id, board, value)` sends no figures or splits yet: for those, send the score from your own server or your game. In a game on a computer, figures, splits and past runs need PlayerTwo’s app newer than 0.5.3; an older one sends the score alone.

### Beat my score

```
// on your leaderboard screen, a button: share the player's best as a link
const c = await p2.scores.challenge("time-attack");
// { code, url, game, board, value, text }: url is playertwo.plus/beat/<code>, its picture "Beat 1:23.40 in <your game>"
if (navigator.share) await navigator.share({ text: `Beat ${c.text}`, url: c.url });
else await navigator.clipboard.writeText(c.url);
```

`p2.scores.challenge(board)` makes a “Beat my score” link from the player’s best on that board, as it is now (the same link again for the same best). Share it in the same press (PlayerTwo’s player lets your frame share and copy). A friend who opens it signed in takes it, and from then on any score of theirs on that board that beats it (by your board’s own direction: higher, or lower where lower is better; a tie doesn’t), sent by your game or your server, beats it: its sender gets a notice, pushed if they turned notifications on, and the friend sees it on PlayerTwo’s card after their session. You don’t send anything else. Players also make links from that card themselves.

Refused: `no-score` (409, nothing on that board yet), `test-score` (409, a test session’s best: play it as a player), `unknown-board` (404, not there, or retired: a retired board’s links can’t be beaten), `guest` (403), and 30 links an hour a player (429). A test session’s score never beats one. Locally the stand-in answers with `local: true` and an address that isn’t real.

### Saves

```
const { slots } = await p2.saves.list();        // [{ slot, size, version, at }]
const save = await p2.saves.get("slot-1");       // .json(), .text(), .bytes(), .version
await p2.saves.put("slot-1", { level: 3 }, { version: save.version });
await p2.saves.delete("slot-1");
// put takes text, an object (kept as JSON) or bytes, up to 1 MB
// { version }: refused (409, e.version is the one there now) if another device saved since
```

A slot that holds a save is only written over once your game has read it in this session (`get`, or `list`), so a game starting blank on a new device can’t wipe a player’s progress. A new slot needs no read.

### Progress from before PlayerTwo

If your game had players somewhere else first, they can bring their progress with them. Where the progress lives (your old site, or your own database) hands it to PlayerTwo and gets a one-time code and a link. Inside your game on PlayerTwo, `p2.saves.import` gives you that progress, once, for the player who has the code. PlayerTwo writes nothing into the player’s saves: your game decides what to keep, converts an old format if it must, and saves it as it would anything else.

**From your old site**, when the progress is in the player’s browser (localStorage, or saves your code can read). First list the site in your studio (Run › Saves and Connect › _Where it played before_, or `transferFrom` in the web settings: up to 5 https origins, `http://localhost:5173` to try it). Then, on the old site, no `init` needed:

```
<script src="https://playertwo.plus/sdk/v1.js"></script>
const t = await PlayerTwo.transfer({
  game: "your-game",                  // its address: playertwo.plus/game/your-game
  local: true,                        // this page's whole localStorage, or ["save", "settings"], or { key: value }
  saves: { "slot-1": { level: 12 } }, // and/or saves: text, an object or bytes
  account: user.id,                   // optional: their id in your game (see below)
});
location.href = t.url;                // the game on PlayerTwo, with the code; or show t.code ("ABCD-EFGH")
// npm: import { transfer } from "playertwo-sdk"
```

**From your own server**, when the progress is in your database (Supabase, Firebase, your own), with your game’s key, which never goes in a client: `POST /api/v1/sdk/server/transfers` with `{ saves: { slot: base64 }, local: { key: value }, account }`. It answers the same `{ code, url, expires }`: your old site shows the code or the link to the signed-in player.

**In your game on PlayerTwo:**

```
const t = await p2.saves.import();      // the code the player's link came with (p2.params.transfer)
// or p2.saves.import("ABCD-EFGH"), from a box where the player types it
for (const s of t.saves) await p2.saves.put(s.slot, s.json());   // .json(), .text(), .bytes()
for (const k in t.local ?? {}) localStorage.setItem(k, t.local[k]); // auto mode keeps localStorage in the cloud
// t: { code, again, test, account, from, made, saves: [{ slot, size, ... }], local }
```

- A code is 8 letters and numbers (`ABCD-EFGH`; small letters, spaces and dashes are fine), kept 7 days from when it was made, claimed or not (410 `expired`). Make a new one any time.
- The first signed-in player to claim a code has it. The same player claiming it again gets the same progress (`again: true`), so a game that closed before it saved can ask again. Anyone else is refused (409 `used`).
- `account` (up to 200 characters) is the one-time mark: once a transfer naming an account is claimed, every later transfer naming it goes to that same PlayerTwo player only (409 `account-moved`). One old account, one PlayerTwo player, however many codes are made. Leave it out and only the code counts.
- A guest is refused (403 `guest`): ask them to sign up first with `p2.signUp`, then import. While you test (`p2.test`) a claim uses nothing up: the code and the account stay as they were. On localhost the stand-in answers any code with `init`’s `local.transfer` (`{ saves, local, account }`).
- A transfer holds up to 8 saves and 1,000 localStorage keys, 1 MB in all (413 `too-big`). From browsers, 20 an hour from one address; from your server, 3,000 an hour; up to 256 MB of a game’s progress waiting unclaimed (429 `too-many-transfers`). A page not listed is refused (403 `origin-not-listed`). A session tries 10 codes in 10 minutes, a player 30 a day.
- Anyone can make their old site’s storage say anything, so trust what comes in as much as you trusted it there. For progress that matters (ranks, purchases), make transfers on your server, from your database.

### A studio's games together

Every game of one studio is told the same id for its player, and shares a set of saves for them, so what a player makes or unlocks in one of your games follows them into the others with nothing for them to do (a character made in one, worn in the next). Products your studio shares are listed, owned and sold in every one of its games ([Shared by the studio](https://playertwo.plus/docs/sdk#store-shared)).

```
if (p2.studio) {                         // null on an older SDK or where PlayerTwo doesn't say it: keep your own per-game data
  p2.studio.id                            // "dude-games": your studio's handle
  p2.studio.player                        // the player's id in every game of your studio (different in other studios')
  const { data, rev } = await p2.studio.saves.get("characters");   // data: text or null, rev: 0 when never written
  const next = { ...JSON.parse(data ?? "{}"), made: [...] };
  try { await p2.studio.saves.set("characters", JSON.stringify(next), { rev }); }   // { rev } after it
  catch (e) { if (e.code === "conflict") { /* another game or tab wrote first: get again, merge, set again */ } }
  p2.studio.saves.on("change", (slot) => reload(slot));   // another of your games, or tab, wrote one
  await p2.studio.saves.set("characters", null, { rev });     // empties a slot
  const { slots } = await p2.studio.saves.list();             // [{ slot, rev, size, at }]
}
```

- **The player’s studio id**, `p2.studio.player`, is the same in every game of your studio and different in every other studio’s games, as `p2.player.id` is per game. Your servers get it signed: `p2.identity()` carries `std` (your studio) and `ssub` (that id), and so do receipts ([an identity’s claims](https://playertwo.plus/docs/sdk/connect#identity-claims)). The check with your game key answers `studio: { id, player }` beside the player.
- **Studio saves**: 8 slots of text per player per studio, up to 1 MB each (`JSON.stringify` an object first; `bad-data` otherwise), as a game’s saves. A slot’s name is 1 to 40 letters, numbers, dots, dashes or underscores.
- **The rev** goes up by one with every write (emptying a slot too). `set` with `{ rev }`, the one `get` gave you (0 for an empty slot), is refused with `conflict` (409, `e.rev` the one there now) when another game or tab wrote in between, so two never overwrite each other. Without `rev`, the write wins whatever is there. A ninth slot is refused with `full` (409): empty one first.
- **“change”**: `p2.studio.saves.on("change", fn)` calls `fn(slot)` as another of your studio’s games, or another tab, writes a slot in this browser, and as the player comes back to the tab after one was written elsewhere (another device), for the slots this browser read. It says how to stop listening.
- **Offline**: PlayerTwo’s player keeps a copy of each slot your game read or wrote in this browser. When PlayerTwo can’t be reached, `get` answers from it and `set` keeps the write there (both with `offline: true`), and it goes up once PlayerTwo answers again, made on the rev it read. If another game or device wrote the slot in between, the newer save stays, the write made offline is dropped, and your game hears “change” for that slot. A slot too big for the browser’s own storage isn’t copied.
- **Guests** (a card on X, Instagram’s browser) have studio saves too, kept by PlayerTwo for that browser and shared by your studio’s games they play in it. When they sign up, each one goes to their account wherever the account has nothing in that slot, as a game’s saves do. Their `p2.studio.player` is a guest’s, and becomes their account’s once they sign in.
- **Where**: in PlayerTwo’s player on the web (Instagram’s browser too), a card on X and PlayerTwo’s iPhone app. In the app on a computer, and with an SDK from before 2026-12-11, there is no `p2.studio`: fall back to your game’s own [saves](https://playertwo.plus/docs/sdk#call-saves). On localhost the stand-in (`?p2=1`) says `{ id: "local-studio", player: "local-studio-player" }` and keeps studio saves in that origin’s localStorage, so your games served from one origin share them, and another tab’s write is heard as “change”.

### Presence

```
p2.presence.set("Chapter 3, The Docks");   // up to 80 characters
p2.presence.set(null);                       // just the game's name
p2.presence.set("In a party", { join: { room: "482913" } });  // friends get Join
```

The player’s friends see that they are playing your game, and this line, unless the player keeps their activity private. Time played counts by itself while the game is open. With `join`, they also get Join beside it, which opens your game with those params ([invites](https://playertwo.plus/docs/sdk/connect#invites)).

### Identity and invites

```
const token = await p2.identity();   // who is playing, signed for your own servers (ten minutes)
const link = await p2.invite({ room: "482913" });   // playertwo.plus/game/<your game>?join=...
p2.params                               // the params the player came with, or null
```

An identity is a JWT signed with PlayerTwo’s key, for your game only, which your servers check before they trust who it names; an invite is a link to your game on PlayerTwo that starts it with the params. Both, and how to carry your own accounts and multiplayer over: [PlayerTwo Connect](https://playertwo.plus/docs/sdk/connect). The player’s critter for your character (`p2.avatar()`), and doors to other games with their party (`p2.travel`): [Travel and avatars](https://playertwo.plus/docs/sdk/travel).

A [play session](https://playertwo.plus/docs#dev-sessions)’s notice, and its **Join now** on your game’s page while it’s on, open your game the same way, with `p2.params.session` (the session’s id) and, if you gave it one, `p2.params.mode`: drop the player into that mode.

### Friends

```
// from the player's own click, on an Add friend button of yours
const { status } = await p2.friends.add(player.id);   // "sent", "already-friends" or "accepted"
await p2.friends.status([a.id, b.id]);   // { [id]: "none" | "friends" | "sent" | "received" | "unavailable" }
const { requests } = await p2.friends.requests();   // [{ id, handle, name, picture, at }], newest first
await p2.friends.accept(requests[0].id ?? requests[0].handle);   // or p2.friends.decline(...)
p2.on("friend-request", (request) => showYourCard(request));   // one came while they play
p2.on("friend-added", (friend) => cheer(friend));               // a new friend, either way
```

The player sends and answers friend requests without leaving your game, the same as on their profile page: the same limits and blocks, and the one asked hears of it the same way. Name a player by their id for your game (a `p2.scores.list` row’s `player.id`, a room player’s `id`) or their handle. `accepted` means they had asked the player already, so now the two are friends.

Call `add`, `accept` and `decline` within a second of the player’s click, tap or key (the browser’s own `navigator.userActivation`), so a game never asks or answers on its own; otherwise they reject with `no-press`. Nothing opens over your game, and no window or tab.

When a request comes in during play, PlayerTwo’s player shows its own small toast in the top right corner (Accept or Later; Later leaves it in the player’s Requests) and takes it away after a few seconds. Your game hears it as `friend-request` within about 15 seconds while it listens and its page is in view; requests waiting from before you listened are in `requests()`.

Your game learns nothing a profile page doesn’t show. A request’s `id` is the sender’s for your game only if they have played it and don’t keep their activity private; otherwise it is null, and you answer by `handle`. An id of a player who keeps their activity private says nothing: `status` is `unavailable`, and `add` rejects with `private`, as it does for a player who blocked yours. In test mode and on localhost, a made-up player answers (on localhost they ask five seconds after your first look) and nothing is sent to anyone.

Friends work in PlayerTwo’s player on the web and in the iPhone app. The app on a computer has them from its next version; until then, and in Discord, they reject with `no-friends`. Guests reject with `guest`.

_Codes friends' calls reject with_

| Code | Status | What it means |
| --- | --- | --- |
| `guest` | 403 | A guest: friends are for players signed in to PlayerTwo. |
| `no-friends` | 409 | Where PlayerTwo doesn't take them: the app on a computer before its next version, Discord. |
| `no-press` | 409 | add, accept or decline without a press of the player's in the last second. |
| `busy` | 409 | add while another add is on its way. |
| `unknown-player` | 404 | No player has that id in your game, or that handle. |
| `self` | 409 | The player themselves. |
| `blocked` | 409 | A player the player blocked. |
| `private` | 409 | They don't take requests from here: an id of a player whose activity is private, or a player who blocked yours (never told apart). |
| `too-many` | 409 | The player has 500 friends already, or 100 requests waiting. |
| `no-request` | 404 | accept or decline: no request from them. |
| `rate-limited` | 429 | Too many at once: 30 requests a session an hour and 5 a minute, 40 a player a day, and 3 to the same player in 30 days. |

### Loading and gameplay

```
p2.loading.progress(0.4); // optional: how far your loading is, 0 to 1
p2.loading.done();     // the game is ready to play
p2.gameplay.start();   // a round, a level, a run begins
p2.gameplay.stop();    // ... and ends, or the game pauses
```

PlayerTwo’s player and its app use these for what they show over the game, and your [analytics](https://playertwo.plus/docs/sdk#analytics) keep them (from Nov 22, 2026): how many visits got to loading done and to play, the time from PlayerTwo opening your game to `loading.done()` (its time to ready), and each play from `start()` to `stop()`. Call `loading.done()` once, when a player can play; `start()` and `stop()` around each round.

**The loading watch** (from Dec 7, 2026). While your game loads, from its frame opening until it says `loading.done()`, `gameplay.start()` or `loading.progress(1)`, the SDK watches the files your page loads (what the browser itself lists, and your own `fetch` and `XMLHttpRequest` GETs of a file with an extension: not your API calls) and tells PlayerTwo’s player with each answer to its [freeze watch](https://playertwo.plus/docs/sdk#bug-reports)’s ping. Counted in the time the tab is in view, the player is told plainly, with Reload, Report a bug and Keep waiting (the game keeps loading behind it):

- **It seems stuck**, from 20 seconds on: nothing more of a file has arrived for 20 seconds (an `XMLHttpRequest`’s bytes; a `fetch`’s answer, which can’t be followed once its headers come), your `loading.progress` hasn’t moved for 20 seconds, or a file from your game’s own address failed (an HTTP error, or no answer) and nothing loaded for 10 seconds after.
- **It is taking a while**, from 60 seconds on, before the player has pressed anything: its page is still loading, a file is still coming, or your progress is short of 1.
- Once a frame load, and never after 10 minutes. A stall (and a slow load the player reloads) is kept, for a player signed in, as the freeze watch’s own report with where it was: the file’s name (never its address), its HTTP status and size, how long, the files and MB loaded, and the progress. Your studio’s Bug reports says “Loading stalled at `level3.pck` (352 MB) after 41 s” rather than a bare freeze, and Analytics counts the visits.
- `loading.progress(fraction)` is kept on the page, never sent: call it as often as you like. A game that loads in steps it can measure (a `.pck`, a `.data`, levels) gets the most from it. A game without the SDK can only be told slow while its page loads.

**Your first screen is the first thing players see** (from Dec 17, 2026). PlayerTwo’s player puts no cover of its own over your game while it starts: your frame shows from the moment Play is pressed, on black until your page draws, and then whatever your page draws first, while the rest of it is still loading. So draw a loading screen early, in your page’s HTML and CSS rather than from a script that runs after a big download: a page that draws nothing until its scripts have run shows black until then. The SDK still tells PlayerTwo when your page first draws something (its first contentful paint: text, a picture, or a canvas drawn on), which is how long players waited to see your game. Nothing of your page is changed, and nothing reaches your code.

```
p2.gameplay.won();            // the player won: a match, a level, a run
p2.gameplay.made("character"); // they made something of their own (a character, a level, a car)
```

**Keep it** (from Dec 13, 2026). A guest (`p2.guest`: playing without an account) is asked by PlayerTwo’s small card beside the game to sign up and keep what they just earned: a trophy, a new best, a first win (`won()`), something they made (`made(what)`: up to 24 characters, “character” when unsaid), or the players a room had with them for a minute or more (no call: the SDK says so as the room closes; bots don’t count). The card comes once a session, whichever is first, never covers the game, and goes by itself; its Continue signs them in with their play, saves, trophies and bests. In PlayerTwo’s iPhone app (from Dec 15, 2026) it comes as a small card over the top of the game, for all of these. Both calls are fire and forget, do nothing for a player with an account or in a test, and are kept on the page: nothing is sent to your analytics.

**Play begun, without `start()`** (from Dec 7, 2026). When your game never calls `gameplay.start()`, the SDK counts the player’s first press once your game is in its frame (a key, a pointer or a touch going down, a gamepad button) as play begun, once a frame load, so your funnel doesn’t stop at opened. Analytics keeps it as `p2.play` marked `inferred: 1` (with `k`: key, pointer, touch or pad) and says how many of the visits that began play were counted this way. Once your game calls `start()` itself, nothing more is inferred in that load, and a visit is never counted twice. A game that has called `start()` itself in the last 30 days counts only its own starts in Analytics, its funnels and its SDK checklist, so a press in a menu followed by leaving isn’t counted as play (from Dec 7, 2026). Call `start()` for the real moment: a press on your title screen counts as play begun when it is inferred.

### The overlay

```
const off = p2.on("overlay", (open) => (open ? pause() : resume()));
// on the web: PlayerTwo's bar or one of its cards over the game (a purchase, On your phone); in the app: its window over the game
```

### On air in the Plaza

```
p2.onAir  // true while a small live picture of the game goes to the Plaza's screens
```

While an online game is played in PlayerTwo’s player on a computer, its screen in [the Plaza](https://playertwo.plus/plaza) can show it live: your game’s biggest canvas, scaled down to about 480 lines at up to 15 frames a second, so passers-by see it being played before they walk in. PlayerTwo does it, with nothing to add to your game: nothing of the game is read (the browser encodes what the canvas already shows), nothing is recorded, it starts a few seconds into play and pauses while the tab is hidden. Never on a phone, in a test, or for a player who keeps their activity private or turned it off; the player’s On air mark stops it. `p2.onAir` says whether this play may go on air, should your game want to say so itself.

### Moments on your results screen

```
// once your results screen is showing (never during play)
const { offered, shared } = await p2.moments.offer();
// offered: PlayerTwo's share sheet opened over your game; shared: the player shared it before closing it
```

When a player does something worth bragging about (a new best near the top of one of your boards or past a friend, an Epic or rarer trophy, the completion, a level, hours in your game), PlayerTwo offers it to them as a picture or a short video sized for their stories, their feed and X, with their invite link on it. Without a word from you it is offered as they close your game. Call `p2.moments.offer()` once your own results screen is showing and it is offered there instead, while the win is still on the screen: PlayerTwo’s share sheet opens over your game (it goes on running under it), with **Not now** and **Stop offering these** at its foot, and the call resolves once the player closes it.

You never say what the moment is: PlayerTwo picks the best of what this session sent it (`p2.scores.submit`, `p2.trophies.unlock`) from its own records, so send the score before you call. It resolves `{ offered: false, shared: false }` at once when nothing is worth sharing, the player turned the offers off, they play as a guest or in a test, outside PlayerTwo’s player, while another of PlayerTwo’s sheets is open, or when the session has already been offered one. It never rejects. One ask a session: offered on your results screen, closing the game asks nothing more. With [Clip it](https://playertwo.plus/docs/sdk#clips) on, the sheet gets a Clip of the play itself once it is ready (a second or two after the best).

### Clip it: clips with sound, and the players they bring

```
// once: how your clips are made (all optional)
await p2.clips.setup({ seconds: 25, auto: true, audio: true });

// the moment it happens: keep the last 25 seconds, and 2 more after it
if (p2.clips.available()) await p2.clips.mark("heroic-kill", { title: "Heroic kill" });

// on your results screen (never during play): the share sheet for the clip
const { offered, shared } = await p2.clips.offer();
```

Turn on **Clip it** in your game’s listing (its editor, or `clips: true` in the listing an agent sends) and players can share clips of the play itself. While a signed-in player plays your game in PlayerTwo’s player, the SDK records your game’s biggest canvas as it is drawn, with its sound (the browser’s own video encoder, 30 frames a second, at most 1,920 pixels along its longest side: a bigger canvas, a 4K one, is recorded as a smaller copy made as your game draws, the way [the replay](https://playertwo.plus/docs/sdk#bug-reports) is), and keeps only the last 40 to 80 seconds, on the player’s device. When they set a new best on one of your boards or earn an Epic or rarer trophy (or the completion), PlayerTwo keeps the seconds before it on its own; your game keeps its own moments with `p2.clips.mark`. Their share sheet gets a **Clip**: those seconds across a story, melting into your game’s art, with the moment over and under them, and the clip’s own address (`PlayerTwo.plus/moment/<player>/<id>`) on the video, since Instagram and TikTok take no links. Nothing leaves the device until the player shares it.

- **`p2.clips.setup(options)`**: `seconds` how long a clip runs (15 to 30, 20 at first), `auto` whether PlayerTwo also keeps one on its own for a best or a rare trophy (true at first), `audio` whether your sound is in it (true at first). Call it any time; it resolves to what is set now.
- **`p2.clips.mark(label, options)`**: the moment it happens. `label` names the moment (letters, digits, `-` and `_`, 40 at most; anything else rejects with `bad-input`); `title` is what its video and page say (60 characters; the label at first); `seconds` this clip’s length (15 to 30); `after` the seconds of play to take past the moment (0 to 5, 2 at first), so it ends just after it. It resolves `{ kept: true }` once the clip is kept, or `{ kept: false, why }`: `off` (no clips here: outside PlayerTwo’s player, a guest, a test, Clip it off, a device that can’t record), `hidden` (the tab is hidden), `soon` (one each 5 seconds), `limit` (a dozen a session) or `short` (under 3 seconds recorded yet).
- **`p2.clips.offer(label)`**: on your results screen, PlayerTwo’s share sheet for the clip your game kept last (or the one with that label), resolving once it closes with `{ offered, shared }`. Nothing kept, a guest, a player who turned the offers off, or a second ask this session: `{ offered: false, shared: false }` at once. It never rejects. Without it, the clip is offered as the game closes, as `p2.moments.offer`’s moments are; one ask a session between the two.
- **`p2.clips.available()`**: whether clips are kept here now (true or false, at once).
- **`p2.clips.audio(source)`**: the SDK hears the Web Audio your game plays (any node connected to its context’s destination after the SDK loaded). Sound it can’t hear on its own (a node made before the SDK’s script, an `<audio>` element): pass the last `AudioNode` it goes through, or a `MediaStream` (the element’s `captureStream()`). Anything else throws `bad-input`. Your players hear nothing different.

Keep the moment on screen for a second or two after it: the clip ends `after` seconds past it. It records the canvas that takes up the most of the screen, 320 by 180 pixels or more (of several about as large, the one with the most pixels); a game drawn without a canvas gets no clips. It stops while the tab is hidden and while one of PlayerTwo’s pay cards or panels is open over your game (a purchase, the shop screen, a donation: what it had kept is let go, so a clip never jumps over that time and a phone has the memory paying needs; it begins again a moment and a half after it closes), never runs for a guest, a test session or a player who turned the moments’ offers off, and is skipped on a device the browser says has under 4 GB of memory, and on a phone of 4 GB (since 2026-12-19: taps there waited over a second while it ran). It begins only once your game has loaded: `p2.loading.done()`, `p2.gameplay.start()` or `p2.loading.progress(1)`, or 20 seconds after the SDK found PlayerTwo if your game says none of them. The encoder runs while your game plays, so keep an eye on your frame rate in your analytics after you turn it on.

**Shared clips go up to PlayerTwo.** The first time a player shares a clip (any way out of the sheet: X, Instagram, TikTok, Save or Copy link), its video (MP4 or WebM, 40 MB at most) and a picture go up to PlayerTwo’s file store, and the clip has a page at the address on the video: the clip playing, who clipped it, and a **Play** button to your game. It is kept 90 days, then its page says it’s gone; its player can take it down sooner. A player shares 20 clips a day at most. It is also in PlayerTwo’s clips feed ([`PlayerTwo.plus/clips`](https://playertwo.plus/clips) and the iPhone app’s Lobby), with your game’s cover and a **Play** or **Buy** on it: MP4 only, and not while your game is unlisted, private or archived, its player keeps their activity private, or they hid your game in their library. `PlayerTwo.plus/moment/<player>` alone is the player’s creator code: their page, with their referral.

For longer videos the player makes on purpose (16:9 or 9:16, a hook line, their face cam and mic), Clip it also gives your game PlayerTwo’s [creator recorder](https://playertwo.plus/docs/sdk#creator). And any player can record, or save the last moments, from [the bar above your game](https://playertwo.plus/docs/sdk#record). Before sharing, a player can cut the start and end of a clip (**Trim**) and turn its sound off.

### Clip rewards: the players a clip brings

A player who comes to your game through someone’s shared clip, or a link to your game carrying their `?ref=`, and has **never played your game**, is counted as brought by them (the first link wins; never themselves). Once the brought player reaches your goal, the sharer is given your reward, one of your products, free: it costs you nothing and PlayerTwo takes no cut. Set both in your game’s listing under **Clip rewards** (shown once Clip it is on), or `clipRewards` in the listing an agent sends:

```
"clipRewards": {
  "goal": { "kind": "play", "minutes": 10 },   // or { "kind": "trophy", "key": "first-win" }
                                               // or { "kind": "score", "board": "high", "value": 5000 }
                                               // or { "kind": "buy", "product": "starter-pack" } (product optional)
                                               // or { "kind": "server" }: your server says so
  "product": "golden-skin",                    // the reward: one of your products, by its key (none: nothing given)
  "days": 30,                                  // the days after arriving the goal still counts (1 to 90)
  "weekly": 10                                 // the most players one sharer is rewarded for in a week (1 to 100)
}
```

- **Real play**: every goal also needs 2 minutes of real play (the player’s input in your game: a key, a press, a touch, a gamepad; a tab left open doesn’t count). The SDK notices that there was input, never what it was, and the player’s page counts each minute with some. (Fixed Dec 14, 2026: until then a `presence.set` lost the real play since the minute before, so a game that sets its line often counted much less than was played.) Play as a guest doesn’t count: a player brought while signed out is kept in their browser until they sign in, and their play counts from then.
- **Not counted**: a player who had played your game before arriving; two accounts ever signed in on the same browser (`same-device`); past the sharer’s weekly number (`capped`); past the days (`lapsed`). Only what happens after they arrived counts: an older trophy or score doesn’t.
- **When**: PlayerTwo looks every few minutes. The sharer gets a notice (“Golden Skin is yours in Skyhold”) and the product is theirs at once, as a purchase’s would be: `p2.store.owned`, your server’s receipts and a room’s owned list all show it. A product they already own (not a consumable) isn’t given twice.
- **Your webhook** hears `referral` for each one rewarded: the game, `player` (the brought player’s id for your game), `by` (the sharer’s), `byHandle`, `via` (`clip` or `link`), `clip`, `goal`, `reward` (the product’s key, or null) and `arrived`: reward them in your own way too.
- **Your numbers**: your game’s Analytics shows clips shared, their views, players brought, goals reached, rewards given, what wasn’t counted and why, and the sharers who brought the most. Your agent reads them a day at a time, by moment, in [`get_game_analytics`](https://playertwo.plus/docs/sdk#analytics)’s `clips`, and each one in the event export (`p2.clip`, `p2.brought`), from Dec 14, 2026.

```
# your goal, by your server's word (goal { "kind": "server" }): this player reached it
curl https://playertwo.plus/api/v1/sdk/server/goals \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<their id for your game>" }'
# → { "counted": true, "state": "met" } (state: none, open, met, capped, same-device, lapsed)

# give a player one of your products free (a reward of your own, a campaign's)
curl https://playertwo.plus/api/v1/sdk/server/grants \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<their id>", "product": "golden-skin", "note": "For bringing a friend" }'
# → { "given": true, "product": "golden-skin", "test": false }
```

`sdk/server/goals` answers `409` `not-server-goal` unless your goal is `server`; a player nobody brought answers `{ counted: false, state: "none" }`, one without the real play yet `{ counted: false, state: "open", why: "real-play" }` (ask again later). `sdk/server/grants` gives any of your products to anyone who has played your game (`404` `unknown-player` otherwise, `unknown-product` for a key you don’t have, `403` `demo` for a demo-only player), with a notice saying your `note` (140 characters); 2,000 an hour per game. A test player’s grant is a test, with no notice.

### Brought by a friend: welcome them

```
const p2 = await PlayerTwo.init();
if (p2.brought) {
  const { by, via, reward } = p2.brought;   // via: "clip" or "link"
  welcome(`${by.name} brought you here`);
  if (reward === "waiting") hint(`Finish your first match and ${by.name} gets the Golden Skin`);
  if (reward === "sign-up") hint(`Sign up and finish a match, and ${by.name} gets the Golden Skin`);
}
```

`p2.brought` says who brought the player to your game, or `null`: a player who had **never played your game** and came through a friend’s clip (its page, or its **Play** button) or a friend’s link to your game carrying their `?ref=`, exactly as [Clip rewards](https://playertwo.plus/docs/sdk#clip-rewards) counts them. It is there as the game starts, from their first session on, guests included (a guest’s is kept in their browser), and on every session after: welcome them once by keeping that you did in your saves.

- **`by`**: the friend, `{ id, handle, name }`; `id` as your game knows players (their `p2.me()` id in your game, the `by` of your `referral` webhook).
- **`via`**: `"clip"` or `"link"`; `clip`, the clip’s id (its page is `playertwo.plus/moment/<handle>/<clip>`), or null; `at`, when they arrived (ms since 1970).
- **`reward`**, where the friend’s reward stands: `"waiting"` (theirs once this player reaches your Clip rewards goal, with the 2 minutes of real play every goal needs), `"sign-up"` (a guest: play as a guest doesn’t count, so it waits until they sign up, then their goal counts), `"given"`, or `"none"` (your days passed, the friend reached your weekly number, or the two share a browser). It is read as the session opens: `"waiting"` can still end as `none` when the goal is reached (a shared browser or the friend’s week is checked then), and a guest who signs up from your game ([p2.signUp](https://playertwo.plus/docs/sdk#sign-up)) gets a new session, with `"waiting"`.
- **Where**: in PlayerTwo’s player on the web and PlayerTwo’s iPhone app. Not in a studio’s test player, the desktop app, or a card on X (null there). Your own links carry what you put in them as [p2.params](https://playertwo.plus/docs/sdk#call-identity); a friend’s link to your game page counts with `?ref=<their handle>`.
- **On localhost**: `PlayerTwo.init({ local: { brought: true } })`, or some of its fields (`{ brought: { via: "link", reward: "sign-up" } }`), and the stand-in answers as a friend’s clip would.
- **Counting them**: your agent reads the players brought a day at a time (by a clip or a link, and the browsers that arrived signed out) in [`get_game_analytics`](https://playertwo.plus/docs/sdk#analytics)’s `clips`, and each arrival in the event export as `p2.brought` (`what: "brought"`, with its visit, so you can follow their first sessions), then `goal` and `reward` as they come.

### Notifications from your game

```
// after something worth coming back for, from a press of the player's
const { allowed } = await p2.notify.ask({ why: "to tell you when your crops are ready" });
await p2.notify.allowed(); // true once they said yes

// later, from your server, with your game's key
curl https://playertwo.plus/api/v1/sdk/server/notify \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<their id for your game>", "title": "Your crops are ready", "join": { "farm": "north" } }'
```

Your game can bring a player back with a line of its own (“Skyhold: Your energy is full”), in their PlayerTwo notifications and, where they turned push on, on their phone or computer. Only a player who said yes hears from your game: `p2.notify.ask` shows PlayerTwo’s own card over your game with your reason (`why`, up to 120 characters), Allow or Not now. It resolves `{ allowed, asked }`: `asked` is false, and nothing shows, when they said yes already, when a card was shown this session, or when they said not now in the last week. `p2.notify.allowed` says whether they let you, without asking. Ask after a moment that makes the reason plain, from a press of theirs, never as the game opens.

- **Sending** (`POST /api/v1/sdk/server/notify`, your game key): `player` (their id for your game, the `player.id` your game is told), `title` (up to 60 characters, after your game’s name), `body` (a line more, up to 160) and `join` (params your game hears as it opens from the notification, as an invite’s: [p2.params](https://playertwo.plus/docs/sdk#call-identity)). Pressed, it opens your game on PlayerTwo.
- **Limits**: one an hour and three a day to a player from your game; 20,000 a day in all. Past them, `429` with code `too-soon` or `too-many`. A player who never said yes, or took it back: `403` `not-allowed`. Never emailed.
- **The player decides**: they stop your game, or every game, in their profile’s Notifications. A guest (no account) can’t be asked: `p2.notify.ask` rejects with code `guest`.

### The device

```
const d = await p2.device.get();
// { tier: "low" | "mid" | "high", phone, touch, memory, cores, gpu, software,
//   screen: { w, h, dpr }, saveData, reducedMotion, fps }
setQuality(d.tier === "low" ? "low" : d.tier === "high" ? "ultra" : "medium");
```

So your game can pick its own settings before a player has to: worked out in your game’s page once, nothing sent anywhere. `tier` is a starting point: `low` for a GPU drawn by the processor (`software`) or under 30 frames a second; on a phone, `low` with 3 GB or less or four cores or fewer, else `mid`; on a computer, `low` with 4 GB or less, two cores or fewer or under 40 frames, `high` with eight cores or more, 8 GB or more, 55 frames or more and a GPU of its own, else `mid`. `memory` (GB) is `null` where the browser won’t say (Safari, Firefox); `fps` is measured over half a second as it’s asked (`null` while the page is hidden), so ask early, before your heaviest loading. The slowest tenth of frames on phones on PlayerTwo runs at 25 frames a second: a phone that reads `low` is worth your lightest settings.

### The whole screen on a phone

```
const { edges, insets } = await p2.screen.edges(true);
// insets: { top, right, bottom, left }, CSS pixels of your frame's sides under the notch, the corners and the home bar
hud.style.padding = `${insets.top}px ${insets.right}px ${insets.bottom}px ${insets.left}px`;
addEventListener("resize", async () => { const s = await p2.screen.edges(true); /* pad again */ });
```

On a phone, PlayerTwo’s player keeps games inside the screen’s safe area by default: an iPhone held sideways gives a page 734 of its 852 px, with black at the sides and under it. A game that keeps its own buttons clear of the notch, the rounded corners and the home bar can take the whole screen: `p2.screen.edges(true)` draws it under them (from 2026-12-07), keeps PlayerTwo’s own bar and notes clear of them, and resolves `{ edges, insets }`, how many CSS pixels of each side of your frame are under them. A frame can’t read the screen’s safe area itself (`env(safe-area-inset-*)` is 0 in a frame), which is why it is never on unless your game asks, and why the insets come from here. When the Player turns your game a quarter for an upright phone, the insets are already turned with it: `left` is your frame’s left, wherever the notch is. Ask again when your page resizes (the phone turned) for the new ones. `p2.screen.edges(false)` gives the safe area back. On a computer, a tablet, or outside PlayerTwo’s player it changes nothing: `{ edges: false }`, every inset 0.

In PlayerTwo’s iPhone app (`p2.app === "ios"`) every game has the whole screen, always: `edges` is true and `insets` are the phone’s own, asked for or not, so pad your buttons there from the first frame. `requestFullscreen()` resolves at once and changes nothing, and `document.fullscreenElement` is set from the start, so a “Full screen” button can stay hidden. Leaving the game is a swipe from the screen’s left edge: keep small targets off its first 20 px. There is no pointer lock on an iPhone, so don’t wait for it to start. While the keyboard is up your frame gets shorter on a phone held upright (your page hears `resize`); on one held sideways it slides up until the field being typed in shows.

### The creator recorder

```
// your Record button, only where the recorder is offered
recordButton.hidden = !p2.creator.available();

recordButton.onclick = async () => {
  const r = await p2.creator.open({ layout: "9:16", hook: "Watch me clutch this", camera: "frame", mic: true });
  // r: { recorded: true, shared, seconds } or { recorded: false, shared: false, reason }
};

// hide your own buttons while it records (the recording is your canvas, not your page)
p2.creator.on("start", () => hud.classList.add("recording"));
p2.creator.on("stop", () => hud.classList.remove("recording"));
```

PlayerTwo’s own recorder, so your players can make a video of their play for YouTube, Reels, TikTok and Shorts without you building one. `p2.creator.open()` opens its panel over your game, live: your game shrinks into the exact shape the video posts in (**16:9** or **9:16**, switched at the top), the rest blurred. The player types the hook on the picture, where viewers will read it over the first two seconds (or presses **Suggest**), picks their camera (**Off**, a face cam in a **Frame**, or **Cut out**: the player without their room) and mic in the dock, and presses the red shutter: 3, 2, 1 on it, then they play on, with only faint corner marks for what is in the shot, a small REC pill and the shutter as Stop; none of it is in the video. **Esc** or Stop ends it (your game doesn’t hear that Esc); at its length it stops itself. The video ends on a two-second card, **Play** your game and the video’s own address, and PlayerTwo’s share sheet opens over your game with it (Save, X, Instagram, TikTok, Copy link, and **Record another**, which opens the panel again). The call resolves once the player is done. It never rejects.

- **`p2.creator.available()`**: whether it is offered here now (true or false, at once). True in PlayerTwo’s player for a signed-in player when your listing has **Clip it** on, in a browser that can record a canvas, and on `localhost`. False for a guest, in a test session, in PlayerTwo’s desktop app and anywhere else.
- **`p2.creator.open(options)`**: from a press on your own button. Every option is where the panel starts the first time; the player can change it, and from then on it opens with their own last format, camera and mic (kept in your game’s localStorage as `p2-creator-picks`, a few bytes; with saves in auto mode they go with the player’s saves to their other devices), so the next recording is one press. `layout` `"9:16"` (at first) or `"16:9"`; `hook` the first two seconds’ line (60 characters); `ideas` up to 12 lines for its Suggest button (60 characters each; PlayerTwo’s own when none, some with your game’s title); `camera` `"off"` (at first), `"frame"` or `"cutout"`; `mic` (false at first); `seconds` the longest it records (10 to 180, 60 at first); `countdown` (0 to 5 seconds, 3 at first); `corner` where a framed face cam sits when the layout leaves no room beside your game (`"bottom-right"` at first); `audio` your game’s sound in it (true at first). A value out of range takes the nearest one; one it doesn’t know, what is set at first. Resolves `{ recorded: true, shared, seconds }` (`shared`: the player shared or saved it from the sheet; `seconds` without the end card; after **Record another**, for them all: recorded if any was, shared if any was, the last one’s seconds), or `{ recorded: false, shared: false, reason }`: `off` (not offered here), `busy` (it is open already), `no-canvas` (no canvas of 320 by 180 or more on the page), `cant` (this browser can’t record it), `closed` (the player closed the panel or pressed Esc, or you called stop() before it started), `short` (under 3 seconds recorded: nothing kept) or `error`.
- **`p2.creator.stop()`**: stops it now, as the player’s Stop does: for a game that ends the run itself. Before it records, it closes the panel.
- **`p2.creator.on(type, fn)`**: `"start"` as it begins recording (the panel has gone: play on), `"stop"` as it ends. Returns how to stop listening. Anything else throws `bad-handler`.

**What it records.** Your game’s largest canvas on screen, 320 by 180 or more (as [Clip it](https://playertwo.plus/docs/sdk#clips) does; a game drawn without a canvas gets `no-canvas`), whole, on a blurred copy of itself where the layout leaves room. In 9:16, a landscape game runs across the middle, the hook line above it and the camera under it; in 16:9, the line is over the top of your game and a framed face cam sits in `corner`; a cut-out always stands on the bottom edge. Your page’s other elements (HTML menus, a HUD made of elements) are not in it: draw what you want seen into the canvas. 30 frames a second: 1920 by 1080 (or 1080 by 1920) at 4.5 Mbps on a computer or tablet, 1280 by 720 (or 720 by 1280) at 2.5 Mbps on a phone or a device the browser says has under 8 GB of memory. An MP4 (H.264, AAC) where the browser makes one (Chrome, Edge, Safari on a Mac, iPhone and iPad), else WebM (Firefox). It stops itself at its length or at 110 MB, whichever comes first; a device with under 4 GB of memory records 60 seconds at most.

**Sound.** Your game’s Web Audio as the SDK hears it (as clips hear it: `p2.clips.audio` for sound it can’t hear on its own; `audio: false` leaves it out) and the player’s mic, with the browser’s echo cancellation, mixed into one track at 128 kbps. The browser asks the player for the mic the first time they turn it on; a no turns it off and the panel says so.

**The camera.** Only with [Camera](https://playertwo.plus/docs/sdk#camera) on in your listing: without it the panel shows no camera choice at all, whatever `camera` says. What the camera sees stays in your game’s frame; PlayerTwo’s page never gets it. **Cut out** runs MediaPipe’s selfie segmentation (Apache 2.0) on the player’s device, at most 15 times a second, loaded from PlayerTwo only when the player picks it (about 10 MB the first time, then kept by their browser). A device without WebAssembly SIMD, with under 4 GB of memory, or too slow for it (over 90 ms a frame) gets the face cam in a Frame instead, and the panel says so. It costs frame rate: watch your game’s in your analytics.

**While it records** your game runs and is played as ever; the recorder’s panel takes presses and keys only while it is open (none reach your game then, the countdown too), and gives the keys back to your canvas as it starts; then it takes only Esc, and a press on its Stop. The panel is set in PlayerTwo’s own type, loaded from PlayerTwo with it, with your listing’s colour for its accents. The recording pauses, and goes on where it was, while the tab is hidden and while one of PlayerTwo’s pay cards or panels is over your game. Clip it’s own recording stops meanwhile (two encoders at once is one too many on a phone) and begins again after. Compositing and encoding cost frame rate too: a game that drops frames on phones may want a lighter setting while `"start"` holds.

**Shared, it goes up to PlayerTwo as a clip does.** The video’s page (`PlayerTwo.plus/moment/<player>/<id>`, the address on its end card) is made as the recorder stops; the video goes up the first time the player shares it, any way out of the sheet (120 MB at most; ten recordings a day a player, within the 20 clips), and plays on its page (wide for 16:9) with a **Play** button to your game, kept 90 days. It is in the clips feed as other clips are. Players it brings count toward [your clip reward](https://playertwo.plus/docs/sdk#clip-rewards). Nothing leaves the device until the player shares it.

**On your computer** (`localhost`) it works the same, Cut out too, without a page or a share sheet: the finished video shows in the recorder’s own card with **Save video** and **Record another**. PlayerTwo’s player does the same when its share sheet can’t open (another of its sheets is open).

### Record and instant replay, in PlayerTwo's bar

Every web game in PlayerTwo’s player with the SDK in it has **Record** in the bar above it, with nothing for you to add: every build PlayerTwo hosts, and a game on its own site with [Connect](https://playertwo.plus/docs/sdk/connect). A signed-in player can press:

- **Record** (Alt+Shift+R, Option+Shift+R on a Mac): opens the [creator recorder](https://playertwo.plus/docs/sdk#creator) over your game, the same one `p2.creator.open()` opens, with all its limits, whether or not your listing has Clip it on. It offers the camera only with [Camera](https://playertwo.plus/docs/sdk#camera) on. Your `p2.creator.on("start")` and `"stop"` hear it too, so buttons you hide for a recording hide for this one. A game that pauses by drawing nothing has no picture to record: the recording waits, **PAUSED**, for your next frame.
- **Save the last 30 seconds** (Alt+Shift+S): instant replay. Off until the player turns it on in that menu, for 15, 30 or 60 seconds, remembered on that device for every game. While it is on, the SDK keeps your game’s last moments in the player’s browser, and saving makes a clip of them.

**What it keeps.** Your largest canvas on screen, 320 by 180 or more, and your game’s Web Audio, as [Clip it](https://playertwo.plus/docs/sdk#clips) does (`p2.clips.audio` for sound it can’t hear on its own; with Clip it on, `p2.clips.setup({ audio: false })` holds here too): 30 frames a second, at most 1,280 pixels along its longest side (1,920 with Clip it on). Never the page around your game, chat, a pay card or anyone’s voice. It is one recording: with instant replay on, [the bug replay](https://playertwo.plus/docs/sdk#bug-reports) and your clips are cut from the same one, never a second encoder. It keeps up to 90 seconds on the device, lets go of them while the tab is hidden, while one of PlayerTwo’s pay cards or panels is open and while the recorder records, and begins again a second and a half after. Nothing is kept while your game loads: it begins at `p2.loading.done()`, or 20 seconds in if your game never calls it. `PlayerTwo.init({ replay: false })` keeps the bug replay off your game, not a replay the player asked for.

**Where it can’t.** A game drawn without a canvas, or whose canvas holds pictures from another site without CORS, can’t be recorded, and the menu says so. Instant replay isn’t offered on a device the browser says has under 4 GB of memory, on a phone unless its browser says it has more than 4 GB (iPhones don’t say), in a test session, or to a guest, who is asked to sign up.

**Sharing.** The player cuts the start and end of it and turns its sound on or off, then PlayerTwo’s share sheet opens. Shared, a replay is a clip like any other: its page, 90 days, 40 MB, within the player’s 20 a day, and the players it brings count toward [your clip reward](https://playertwo.plus/docs/sdk#clip-rewards). In your analytics both are `kind` `player`. Up to three replays saved with the keys wait in the menu until your game closes; the newest is offered then. Nothing leaves the device until the player shares it. While a clip’s video is made (any clip’s, with your game still open behind the sheet) your game is out of sight and `requestAnimationFrame` stops, as in a hidden tab; its size, sound and timers stay as they were. A game in an online room ([p2.rooms](https://playertwo.plus/docs/sdk#rooms)) goes on drawing.

**The two shortcuts are yours if you use them.** The SDK only looks at them after your own listeners have: call `preventDefault()` on the key and PlayerTwo leaves it to your game from then on.

**To turn it off for your game**: **Record** in its editor, beside Clip it (`record: false` in the listing an agent sends). On unless you do. It takes the button off the bar; Clip it and `p2.creator` go by their own switch.

### Music: radio, songs, their files, their YouTube links

```
// your Music button, only where there is music: PlayerTwo's own panel does the rest
musicButton.hidden = !(await p2.music.available());
musicButton.onclick = () => p2.music.open();

// or your own radio in the car
const { items } = await p2.music.stations({ tag: "jazz" });   // up to 30: { id, source, title, by, link }
dial.onclick = async () => {
  const r = await p2.music.play(items[0]);                    // or { tag: "jazz" }, an id you kept, or nothing: the last one
  if (!r.playing && r.reason === "press") p2.music.open();    // the browser wants a press on PlayerTwo's page first
};
p2.music.on("change", (now) => showOnDash(now.item ? now.item.title : ""));

// a voice line: the music down to 30% for 4 seconds
p2.music.duck(0.3, 4000);
```

Your players’ own music, without you building a player. **PlayerTwo’s page plays it, not your game**: it goes on between your levels and through a reload of your game, and stops when the game closes. A game that never calls `p2.music` loads nothing of it. There are two ways in, and you can mix them: `open()`, PlayerTwo’s ready-made panel, and the calls for one of your own.

- **`music.available()`**: whether there is music here, true or false. It loads nothing.
- **`music.open({ tab })`**: the panel, from a press on your button (`tab`: `"radio"`, `"songs"`, `"files"` or `"youtube"`; the player’s last one when you leave it out). Your game hears [`overlay`](https://playertwo.plus/docs/sdk#call-overlay) while it is open: pause, and take no keys or controller presses. Resolves as it closes: `{ ok: true, now }`. It didn’t open: `{ ok: false, reason, now }`, with `off` (no music here), `busy` (another of PlayerTwo’s sheets is open) or `too-soon` (asked without a press within 10 seconds of the last one closing; a controller’s button isn’t a press to a browser).
- **`music.now()`** and **`music.on("change", fn)`**: what is playing, `{ state, playing, item, volume, live }`. `state` is `off`, `loading`, `playing`, `paused`, `press` or `failed`. `on` tells of changes only (the player’s in the panel too): ask `now()` as you start, since music may be on from before your reload.
- **`music.play(what)`**: a row or its `id`, `{ tag }` for the most listened to station of a kind (the panel’s Radio then opens at that kind), or nothing for what was on last. `{ playing: true, now }`, or `{ playing: false, reason, now }`: `press`, `nothing` (nothing was ever on: open the panel), `unknown` (no such id or kind), `failed` (it didn’t begin in 8 seconds), `held` (paused meanwhile, or an ad or a recording holds it: it goes on by itself after) or `off`. Asked for by `tag`, or by `next()`, one that doesn’t answer is passed over, up to three times.
- **`music.pause()`**, **`music.next()`**, **`music.previous()`** (of the list it came from, going round), **`music.stop()`** (lets go of it).
- **`music.volume(level)`**: the player’s one level for music, 0 to 1 (0.5 at first), kept on their device and the same in every game: set it from your slider only. For your own quiet moments use **`music.duck(level, ms)`**: down to `level` of it (0.3 at first), for `ms` or until `duck(1)`, 60 seconds at most, then back by itself.
- **`music.stations({ q, tag })`**, **`music.search(words)`** (songs), **`music.favourites()`**: `{ ok: true, items }`, 30 at most (favourites 60), or `{ ok: false, items: [], reason }` with `off` or `failed`. **`music.favourite(row, on)`** adds one or takes it away.

No call rejects. Outside PlayerTwo’s player they answer `off`. Asking PlayerTwo for stations and songs is limited to 120 lists every 10 minutes for each internet address, and an answer is kept 10 minutes: ask as a menu opens, not every frame.

**Where it comes from, and what to show.** **World radio** is [radio-browser.info](https://www.radio-browser.info)’s open directory: only stations that stream over https and that it found working, no HLS. **Songs** are [Audius](https://audius.co)’s, those any app may play, under the [Open Music License](https://openaudiofoundation.org/open-music-license.pdf): it asks for the artist’s name, a copyright notice, a word about the license and a link to the track. PlayerTwo’s panel shows all of it. In a list of your own, show `by` beside the title, make `link` a link (it opens a new tab), and write “Songs © their artists, on Audius under the Open Music License”. **Files** stay on the player’s device (200 files, 60 MB each): nothing of them is sent anywhere. **A link** is a stream the player pastes, https only; an `.m3u` or `.pls` is read when its site lets a browser. Their files, links and YouTube play from the panel alone, and your game hears only which of the three is on, never what: `item.id` is null and `item.title` a general word.

**One search for everything.** The panel has one line to type in. It looks through the player’s own things, Songs, World radio and music videos at once, and its first row opens YouTube’s own results for the same words in a new tab. Music videos (5 at most) are well-known songs whose video [Wikidata](https://www.wikidata.org) names: most chart songs are there, small artists mostly aren’t.

**YouTube is what the player brings.** No account, on PlayerTwo or YouTube, and guests have it too. They paste a link (a video, a Short, a live stream or a playlist, with its start time when it has one), drop it on the panel, or press **Paste a YouTube link** or, back from YouTube’s results, **Play the link you copied**: the clipboard is read on that press alone, and anything but a YouTube link is dropped. Each one joins the player’s own list: 100 links, theirs to name, order and remove, kept on their device and nowhere else, so it isn’t on their other devices. Not playable here: a private playlist, Liked videos, Watch later, YouTube’s mixes, and videos whose owner keeps them on YouTube or that ask for an age. The panel says so and goes on to the next. Nothing of YouTube loads before the player pastes a link or presses a video.

YouTube’s rules keep its player on the screen: while a video is on, it sits in a corner of your game (356 by 200 pixels, 200 by 200 on a phone on its side, never smaller), with nothing over it, and the player can move it to any corner. **Leave a corner of your screen quiet.** It pauses while it can’t be seen: the tab hidden, one of PlayerTwo’s sheets open, or your game’s own frame full screen (PlayerTwo’s own Full screen button keeps it in view). It is YouTube’s privacy-enhanced player: it may show ads, and it is never signed in, so a player’s Premium doesn’t count in it.

**When it is quiet.**

- **The first play** may need a press: a browser lets a page make sound once the player has pressed something on it. In Chrome and Edge a press inside your game counts, and so does the press that opened it. Safari may want one on PlayerTwo’s own page: then `play()` says `press`, and opening the panel gives the player one.
- **One thing at a time.** The Plaza’s music and the trailers rest while a game is open, music in another PlayerTwo tab pauses as this one’s starts, and an ad pauses it until it ends.
- **A hidden tab**: on a computer, radio, songs and files go on; on a phone or a tablet they pause until the player is back.
- **Phones**: the panel is a sheet at the bottom. iPhones and iPads leave the level to their own buttons, so there `volume()` and `duck()` do nothing but at 0, which mutes.
- **Your own sound** isn’t touched, and the player’s Game level in the party pane isn’t the music’s: turn your soundtrack down yourself while `now().playing`.
- **Cross-origin isolation** (your build’s switch) changes nothing: the sound never enters your frame.

**Streaming and recordings.** Music can bring a streamer or a video maker copyright claims, the radio and YouTube above all. So **never start it by yourself**: let the player press. [The creator recorder](https://playertwo.plus/docs/sdk#creator), [clips](https://playertwo.plus/docs/sdk#clips) and bug replays take only your game’s own sound, so this music is never in them, and **Off while recording** in the panel (on at first) also pauses it while the creator recorder records, so the player’s microphone doesn’t hear it. A recorder of the player’s own (OBS, a console’s) hears the whole computer: PlayerTwo can’t know of it.

**Where it works**: in PlayerTwo’s player on the web, guests too, and in PlayerTwo’s desktop app, which shows the same page. **Not** in PlayerTwo’s iPhone app, a card on X, a desktop game of its own, or on your own site: `available()` is false there, so your button stays hidden. On `localhost` the stand-in plays a quiet test tone for three made-up rows (two stations and a song), and `open()` starts it instead of showing the panel.

### The camera

```
// your recorder's face cam: offer it only where it can work
if (await p2.camera.available()) showFaceCamOption();

// once the player picks it
try {
  const cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
  faceCam.srcObject = cam;
} catch { /* the player said no, or there is no camera: record without it */ }
```

Turn on **Camera** in your game’s listing (its editor, or `camera: true` in the listing an agent sends) and its frame in PlayerTwo’s player may ask for the camera, with the browser’s own `getUserMedia`: for a face cam in your own recorder, say. Off unless you turn it on, and nothing is asked until your game asks.

- **`p2.camera.available()`**: whether your frame may ask for the camera here (true or false): true in PlayerTwo’s player with Camera on, and on `localhost`.
- **The browser asks the player first**, every time it would for any site, and says it as PlayerTwo’s address (the page your frame is in). A browser keeps the player’s yes for that address, so only games with Camera on get a frame that may ask. Ask only after the player picks the camera in your game, and handle a no (or no camera at all): keep going without it.
- **What the camera sees is your game’s alone**, in its own frame: PlayerTwo’s page never gets it. A clip the player records with it is yours to save or share as your game does (p2.clips keeps only your game’s biggest canvas, so a face cam drawn into it is in those clips). Or use PlayerTwo’s own recorder, with its face cam and cut-out: [p2.creator](https://playertwo.plus/docs/sdk#creator).
- **Not in PlayerTwo’s desktop app**, which allows the microphone only: there `getUserMedia` with video is refused.
- **Not in PlayerTwo’s iPhone app**: there `p2.camera.available()` is false.

### Touch controls

```
// a keyboard game, playable on a phone: the stick presses the arrow keys, the buttons Space and X
p2.touch.controls({ stick: "arrows", buttons: [{ label: "Jump", key: "Space" }, { label: "Fire", key: "x" }] });

// or read them yourself
const pad = p2.touch.controls({ stick: { side: "left" }, buttons: [{ id: "shoot", label: "A" }, { id: "dash", label: "B" }] });
const { x, y, active } = pad.stick();   // -1 to 1 each, right and down positive
if (pad.pressed("shoot")) fire();
pad.on("down", (id) => id === "dash" && dash());
pad.on("show", (shown) => hint.hidden = shown); // drop "press Space" hints while they show
pad.hide(); pad.show();                  // a menu, then play again
p2.touch.device()                        // true on a phone or a tablet
```

About a third of the games played on PlayerTwo are played on a phone or a tablet (over half of Hoop It’s). `p2.touch.controls(options)` (from 2026-12-07) draws a stick and buttons over your game, inside your own frame, and gives you the pad. With keys mapped to them the SDK sends your page real `keydown` and `keyup` events as they are pressed and let go, so a game that reads only the keyboard plays on a phone with that one line. `p2.touch.device()` says whether this is a touch device: its main pointer a finger (a phone or a tablet, not a laptop with a touch screen).

- **When they show.** By default (`show: "touch"`) on a touch device only, or once the player touches the screen; a key pressed on a real keyboard hides them again (an iPad with its keyboard). `show: "always"` shows them everywhere, a computer too; `hidden: true` starts them hidden until `pad.show()`. `pad.hide()` keeps them hidden until `pad.show()`, and lets go of whatever was held. `pad.visible` says whether they are on screen, and `"show"` tells you as it changes.
- **The stick.** `stick: true` (the default) is a stick on the left; `"wasd"`, `"arrows"` or any four keys in the order up, left, down, right (`"ijkl"`) press those keys as it leans; `{ side: "right", keys, dead }` says more; `false` has none. `pad.stick()` is `{ x, y, active }`, -1 to 1 each way (right and down positive), 0 inside its dead zone (`dead`, 0.15 of its reach, 0 to 0.9). A direction’s key goes down past half way and comes up under a third, so a thumb resting near the line doesn’t flicker it; two at once make a diagonal. `"stick"` hears `(x, y)` as it moves. Its touch area is half again as wide as the stick, so a thumb a little off still takes it.
- **Buttons.** Up to 8: each `{ id, label, key, side }`, or just a key’s name (`buttons: ["Space", "x"]`). `key` is the key it holds down while pressed; `label` its text (up to 8 characters; the key’s when left out); `id` what `pad.pressed(id)`, `"down"` and `"up"` call it (the key’s code, `KeyX`, when left out). They sit on the side away from the stick (`side` for each, or `options.side` for all), from the bottom corner, three a row, each a little higher than the one before as a thumb sweeps; on the stick’s side they go above it. A button pressed buzzes briefly where the phone can (`haptics: false` for none).
- **Keys.** A key is named as a `KeyboardEvent`’s `key` or `code` says it (`"w"`, `"KeyW"`, `"Space"` or `" "`, `"ArrowUp"`, `"Enter"`, `"Escape"`, `"Shift"`, `"1"`, `"F1"`, `","`), or given whole: `{ key, code, keyCode }`. Each event has `key`, `code`, and the old `keyCode` and `which` many games still read; it is sent to the element that has the focus, or else your page’s first `canvas` (else its body), and bubbles up to `document` and `window`, where most games listen. A text field that has the focus gets them as typing. Two controls on one key send one `keydown`, and its `keyup` once both let go. They are not the browser’s own: `event.isTrusted` is false (a game that checks it ignores them), there is no `keypress` and no auto-repeat (a key held is one `keydown`).
- **Fingers.** Every control follows its own finger, so a thumb on the stick and another on a button work at once, and a finger that slides off a button holds it until it lifts. A touch on a control is the control’s alone: your game hears no pointer, touch, mouse or click event from it. Every touch elsewhere reaches your game as always, so your own touch handling keeps working around them. Everything held is let go as the controls hide, the page is hidden, or the frame loses focus.
- **The screen’s edges.** They keep `margin` CSS pixels (16; 0 to 200) clear of the frame’s edges, past the safe area: in PlayerTwo’s player that is the insets [`p2.screen.edges()`](https://playertwo.plus/docs/sdk#screen-edges) said last (they follow by themselves when you ask it again on a resize), and on your own page `env(safe-area-inset-*)`. `pad.insets({ top, right, bottom, left })` keeps more room clear for your own bars.
- **The look.** Plain translucent circles with a thin white ring, the stick’s knob following the thumb. `size` 0.5 to 2 (1: a stick 128 px across, buttons 66 px); `opacity` 0.1 to 1 (0.6). They sit above everything in your page, in a layer of their own (a shadow root, so your CSS doesn’t reach them and theirs doesn’t reach your game). `pad.remove()` takes them off for good.

A Unity or Godot game reads the same key events with its own input (C# `P2.Touch.Controls(options)`, GDScript `P2.touch_controls(options)`: [Unity and Godot](https://playertwo.plus/docs/sdk/engines)). On localhost they work the same with the stand-in: open your game in your browser’s phone view (Chrome’s device toolbar) to see them, or pass `show: "always"`.

### Haptics

```
p2.haptics.tap();            // a short tap (10 ms): a button pressed, a pickup
p2.haptics.pulse(60);        // a longer buzz, 1 to 1000 ms (40 when none)
p2.haptics.pulse([30, 40, 30]); // a pattern: on, off, on, ... (up to 10 steps)
p2.haptics.stop();
p2.haptics.supported         // false on iPhone and iPad
```

`p2.haptics` (from 2026-12-07) is the phone’s vibration, through the browser’s `navigator.vibrate`: Chrome, Firefox and Samsung Internet on Android have it. **iPhones and iPads have no vibration a web page can reach** (Safari has no `navigator.vibrate`, and neither does any browser there): on them, and on most computers, `haptics.supported` is false and every call quietly does nothing, so you can call it everywhere without checking. Each call says whether the browser took it (`true` or `false`). A frame’s first vibration waits for the player to have touched it (the browser’s rule: a buzz before any touch does nothing), and a phone set to silent or with vibration off may not buzz at all. Keep it for moments that matter (a hit taken, a goal): a buzz on every frame drains the battery and numbs the hand. The touch controls’ buttons give their own short tap as they go down.

### Which build is live

```
p2.build.id                       // the build this page loaded: "65f1c0d2a9b84e3f17c2d0aa", or null
await p2.build.live()             // { id: "7a03...", version: "1.4.2", newer: true }

// told once for each newer build that goes live while the page is open
const stop = p2.build.onNewer(({ id, version }) => {
  if (inMenu) p2.reload(); else reloadAtMenu = true;
});
```

A page left open doesn’t know on its own that you released a new build. `p2.build` (from 2026-12-08) asks PlayerTwo. `p2.build.id` is the build this page loaded from PlayerTwo. `p2.build.live()` resolves `{ id, version, newer }`: the build a reload gives this player (your live build; your testers’ build for one of your testers, as their play link opens it), its `version` (the name you sent it with, or its number in your builds), and `newer`, whether it is newer than this page’s. It never rejects: offline, or with an ended session, it says `newer: false`.

`p2.build.onNewer(fn)` calls `fn({ id, version })` once for each newer build that goes live while the page is open, and returns a function that stops it. PlayerTwo is asked when you add the first handler, every five minutes while the page is seen, as it comes back into view (once a minute at most), and at once when a match is refused with `old-build` ([Releases](https://playertwo.plus/docs/sdk#rooms-releases)). Then [`p2.reload()`](https://playertwo.plus/docs/sdk#reload) at a safe moment: your menu, between matches, a hidden tab.

Only builds PlayerTwo keeps have one. On your own site, in the desktop app (a new version there is an update) and on localhost, `p2.build.id` is `null`, `live()` resolves `{ id: null, version: null, newer: false }`, and `onNewer` never calls. A game on its own site that PlayerTwo follows has no build of PlayerTwo’s either. The calls aren’t in the Unity and Godot wrappers yet; a Unity or Godot web build reaches them from its own JavaScript, as `PlayerTwo.ready.then((p2) => p2.build.onNewer(fn))`.

### Reload to the live build

```
p2.build.onNewer(() => {
  if (inMenu) p2.reload(); // its saves go first, then it opens again on the live build
  else reloadAtMenu = true;
});
// p2.reload(): { reloading: true }, or { reloading: false, reason: "too-soon" } within two minutes of the last
```

Your game’s page on PlayerTwo has an address signed for the build it loaded, so `location.reload()` gives the same build again. A page left open for days (a tab, a phone’s Home Screen app) stays on its build, and its players can only be seated with pages whose rooms run the same room code. `p2.reload()` (from 2026-12-07) has PlayerTwo’s player send the game’s saves, then open it again on its live build, as its own Reload does. Call it at a moment it doesn’t cut into play: in your menu, between matches, or while the tab is hidden (`document.hidden`). At most once in two minutes: a second call sooner resolves `{ reloading: false, reason: "too-soon" }` and does nothing, so a check that is wrong can’t loop. Outside PlayerTwo’s player on the web (your own site, the desktop app) it reloads the page. A public match asked for from an old build whose room code differs from the live one’s is refused with `old-build`, and the Player offers the same Reload ([Releases](https://playertwo.plus/docs/sdk#rooms-releases)). [`p2.build.onNewer`](https://playertwo.plus/docs/sdk#build) says when a newer build is live.

### Your game's own events

```
p2.track("level_start", { level: 3, mode: "ranked" });
p2.track("boss_down", { boss: "warden", secs: 184.2, flawless: false });
p2.track("tutorial_skipped");
```

The moments your game names itself: a level begun, a boss beaten, a step of your tutorial, a menu nobody opens. Each is kept with the visit in PlayerTwo’s own analytics, beside what PlayerTwo knows of it already (the game opened, loaded, played and closed, how its frames ran), and your studio’s Analytics shows them under **Events your game sends**: the 30 names sent most in the span, each with how many times, from how many visits, and a line a day. Your agent reads the same ([below](https://playertwo.plus/docs/sdk#reports-read)). It replaces the analytics a game sent to a server of its own.

- **The name**: a lowercase letter, then up to 31 lowercase letters, digits and `_` (`level_start`). Any other isn’t sent, and the console says so once.
- **The data**, optional: up to 12 keys (a letter, then up to 31 letters, digits, `_` and `-`), each text (cut to 120 characters), a finite number or `true`/`false`. Keys past the 12th, other keys and other values (objects, lists, null) are left out. Never put anything that names a player in it: their id for your game is all you need, and you have it in `p2.player.id`.
- **Fire and forget**: it never throws, never waits, and answers nothing. 200 a page load; past that they are dropped.
- Only in PlayerTwo’s player on the web (in the PlayerTwo app on a computer they are dropped for now). A browser whose player turned counting off on PlayerTwo’s privacy page, or one driven by a script (a scraper’s, a test’s), sends none, so the figures are most of your players, not every one. Kept 13 months, as PlayerTwo’s analytics are.

### Your game's errors

```
// nothing to add: from the moment the SDK loads, the page's uncaught errors and
// unhandled rejections are reported by themselves
try { openShop(); } catch (err) { p2.errors.report(err, "shop"); }  // one you caught, and where
p2.errors.off();  // stop catching them for this page (report still sends)
```

Your game’s errors, as players meet them, in your studio’s Analytics under **Errors**: the 20 seen most in the span, grouped by message and the place they were thrown, each with how many times, from how many visits, when last, the builds they were seen on (by version), the latest one’s stack and your own words for where. Errors caught before `init` settles wait for it, and go nowhere if PlayerTwo isn’t found.

- **Each report**: its message, with its kind (`TypeError: ...`; an unhandled rejection of something that isn’t an Error is `Unhandled rejection: ...`), up to 200 characters; `at`, the file’s name and `line:col` it was thrown at (`game.js:120:14`); up to 8 lines of its stack, 1 KB in all; `where`, up to 40 characters of your own (`p2.errors.report`’s second argument); and the build PlayerTwo’s player played. Every address in it is said as a file’s name: no host, folders or query, so no player’s play token or anything in an address goes with it. Don’t put what names a player in an error’s message.
- **10 a page load**, each message and place once: an error thrown every frame is one report. A refusal of a PlayerTwo call your game didn’t handle (an unlock’s `too-soon`, say) is an unhandled rejection like any other, and is reported; an error in the SDK’s own code or a browser extension’s isn’t, and a report never makes another.
- **When they jump**, your studio is told, by email, push and webhook: far more visits than usual hitting an error in an hour, or a new error after a new build. How it is judged: [Your studio, When errors jump](https://playertwo.plus/docs#dev-errors).
- `p2.errors.report(error, where?)` takes an Error, or a message as text, and answers nothing; `off()` stops only the catching. Cross-origin scripts show as `Script error.` with no place: load them with `crossorigin` to see theirs.
- **A graphics error at the start** (from Dec 7, 2026): when one of these reports says the device couldn’t give your game its graphics (“Error creating WebGL context”, `GraphicsUnavailable`, “WebGL not supported”, “no WebGPU adapter”, an adapter or a context that couldn’t be created, in the words of three.js, Unity, Babylon.js, PlayCanvas, Godot and others) in its first 3 minutes and before `gameplay.start()`, PlayerTwo’s player closes the frame and tells the player plainly what is missing and what to try, with Try again, rather than leaving them on a black or frozen screen. Your listing’s [Graphics it needs](https://playertwo.plus/docs#dev-graphics) lets the player hear it before your game even loads.
- As with events: PlayerTwo’s player on the web only, nothing from a browser that turned counting off, kept 13 months.

### Bug reports and the freeze watch

Nothing to add. A player signed in can press **Report a bug** in PlayerTwo’s bar over your game: the SDK in your page then takes one frame of your largest canvas on the screen (a 2D canvas as it is; a WebGL one, whose picture is gone once shown, through a captured stream: the next frame your game draws), makes it a JPEG 1,280 pixels at most along its longest side, and hands it with `p2.device` and your page’s path to PlayerTwo’s card, which shows it to the player before anything is sent. Never at any other moment, and never sent anywhere else. A canvas with another site’s pictures drawn on it can’t be read: the report goes without a picture, as it does for a game without the SDK or one that doesn’t answer within 1.5 seconds. The report carries your game’s last 10 errors this session ([Your game’s errors](https://playertwo.plus/docs/sdk#call-crashes)), its build and the player’s session. What it looks like in your studio, the email and the limits: [Your studio, Bug reports](https://playertwo.plus/docs#dev-bugs).

**The black box** (nothing to add either). In PlayerTwo’s player the SDK keeps your game’s last moments on the device, in small rings, and hands them over only with a report, whose card says so before it is sent: your console’s last 80 lines (20 a second at most, each 300 characters; an object as its first six keys), the last 20 files and requests that failed to load (an element’s, `fetch`’s, `XMLHttpRequest`’s and the browser’s own list: the address without its query, the status), your frames for each of the last 60 seconds (drawn, the slowest, long tasks, and memory where the browser says), what happened around it (the tab hidden and shown, focus, resizes, full screen, the connection, WebGL’s context lost and back, a gamepad, the screen turned, keys, mouse, touch or pen), the SDK calls your game made (their names and whether PlayerTwo said yes, never what they carried) and your audio contexts’ state. Each costs a comparison or two as it happens. Your console still shows every line: in PlayerTwo’s player its lines point at the SDK’s file rather than yours.

**Where the player is**: `p2.bugs.context(values)` says it in your game’s own words, and goes with every report: up to 30 keys, each a string of up to 200 characters, a number or `true`/`false`; `null` takes a key away, `p2.bugs.context(null)` all of them. Call it as it changes (a new level, a new mode): it is kept on the device and sent only with a report.

```
p2.bugs.context({ level: 3, mode: "duo", seed: 81723, character: "Mira" });
p2.bugs.context({ boss: "Warden" });   // added to the rest
p2.bugs.context({ boss: null });       // taken away
```

**The replay**: on a computer or a tablet, the SDK records your largest canvas as it is drawn (the browser’s own video encoder, 15 frames a second, at most 1,280 pixels along its longest side; the picture only, no sound; pieces of 25 seconds, the one before kept; at 30 with your game’s sound for a player who turned [instant replay](https://playertwo.plus/docs/sdk#record) on), so when the player presses Report a bug their card shows the last 20 seconds of play, which go with the report unless they leave it out. Never on a phone (its battery), a device under 4 GB of memory as the browser says it, before your game has loaded (as Clip it, above), a canvas under 320 by 180, while the tab is hidden, or while one of PlayerTwo’s pay cards or panels is open over the game (what it had kept is let go then); stopped on any error. A game whose studio turned on [Clip it](https://playertwo.plus/docs/sdk#clips) shares the same recording, made as Clip it makes it (30 frames a second, 1,920 pixels at most). A canvas bigger than that is recorded as a smaller copy: a 2D canvas, or a WebGL one made with `preserveDrawingBuffer`, is copied on the SDK’s own frames; any other WebGL canvas right after your game draws a frame, since its picture is gone once the browser has shown it. To know when that is, the SDK watches for your game’s first draw call after each copy: for that moment it puts its own in front of `clear`, `drawArrays`, `drawElements` and the like on the context object itself, and one you have put your own in place of is left as it is. A frame you go on drawing after an `await`, or in a second animation-frame callback, is copied again, so the copy is of the whole frame; one finished in a later task (a second timer) may be copied part-drawn. It has to see the context made, so load the SDK before your game makes it (PlayerTwo’s hosted builds load it first). A canvas whose context it didn’t see made, or that draws only through copies of those calls taken beforehand, is recorded whole at the same frame rate, and so is a WebGL canvas made without `preserveDrawingBuffer` in Firefox, which can’t be told when a frame is ready (a copy there reads the whole picture back from the graphics card, in the middle of a frame drawn in steps). To keep your game off it, say so in `init`: `PlayerTwo.init({ replay: false })`. **Record it** on the card lets the player record the bug happening, up to 30 seconds, on any device that can (through the SDK; a game without it, on a computer, through the browser’s own screen sharing, which asks them first), and **Add** takes up to 3 pictures or videos from their device. They go to PlayerTwo’s file store as the report is sent, with the **strip**: six frames of the recording over its last 20 seconds in one picture, each marked with how long before the report it was, for the email and for an agent that reads pictures but not video.

The freeze watch asks the SDK every 2 seconds whether your page still answers, once it has answered once; a page that holds its main thread 8 seconds or more (a busy loop; 20 seconds while it is still loading, until it says `p2.loading.done()` or `p2.gameplay.start()`) is said to the player as not responding, with Wait and Restart, and kept once a session as a freeze. Break long work up across frames, or move it to a worker. The ping is answered by the SDK itself: nothing reaches your code. While your game loads, the answer also says what it is loading ([the loading watch](https://playertwo.plus/docs/sdk#call-gameplay)): a stall is kept the same way, its facts’ `load` saying where (`at`: page, file, progress or failed; `stalled`; the `file`’s name, its HTTP `status`, 0 for no answer, and `size` in bytes; `progress`; `secs`; the `files` and `mb` loaded; up to five `failed`), and any report filed while it loads carries the same. `freezes.loading` counts the 7 days’ that came while it loaded, with the three files they stalled at most often, and `freezes.builds` counts them by build, your live build marked. From Dec 7, 2026, a freeze kept on a build that is no longer your game’s live build is dismissed by PlayerTwo within the hour, with a note saying so, so the open ones are always about the build players have now.

**How its start went** (from Dec 14, 2026): every report carries `start`, the Player’s own timings in ms since your game’s frame opened: `loaded` (its page’s load event), `hello` (the first hello the Player heard from your SDK; `hellos`, how many), `ready` (its session handed to your game), `stage` (how far it got: `hello` none heard, `origin` only from an address that doesn’t speak for your game, `session` heard but its session not open, `err` its code, `ready`), `hosted` (a build PlayerTwo serves, whose page always says hello), `silent` (p2.silent was kept), `late` (the SDK found PlayerTwo after init gave up: `tries`, `after` in ms) and `nav` (your page’s request as the player’s browser timed it, Chrome, Edge and Firefox: `start` and `total`, and on PlayerTwo’s games host also `dns`, `connect`, `tls`, `wait` for its first byte, `body`, `size` in bytes, `proto` and `status`). A report from a game whose SDK never spoke to the Player has no picture, no black box (`trail` and `box` null), no `net` and the Player’s own reading of the device (`device.from` is `"player"`, not `"sdk"`): its `start` says why, and your studio and the email say it in a line (“Its page loaded in 4.2 s, but PlayerTwo’s SDK in it never said hello”).

For your agent (MCP: get_bug_reports, get_bug_report, close_bug_report, message_bug_reporter, get_bug_reporter_messages)

```
GET /api/v1/agent/games/<slug>/bugs?state=open        // open (if left out), fixed, dismissed or all
Authorization: Bearer p2_agent_...

{ "slug": "contrail", "state": "open", "counts": { "open": 3, "fixed": 12, "dismissed": 1 },
  "freezes": { "week": 4, "latest": { "id": "...", "at": 1796210000000, "state": "open", "facts": { ... } },
               "loading": { "week": 3, "files": [{ "file": "level3.pck", "n": 2 }, { "file": "music.ogg", "n": 1 }] } },
  "reports": [{ "id": "6f0c...", "kind": "looks-wrong", "label": "Looks wrong", "text": "The boost bar is under the map",
                "picture": "https://files.playertwo.plus/media/bugs-.../shot-....jpg", "marked": ".../spot-....jpg", "spot": { "x": 0.42, "y": 0.63 },
                "at": 1796209000000, "state": "open", "note": null, "mailed": true, "by": { "handle": "mira", "name": "Mira" },
                "ask": { "handle": "mira", "name": "Mira", "ok": true, "left": 3 },   // whether you can write to them now
                "facts": { "build": "5f3c...", "version": "1.4.0", "session": { "at": 1796208100000, "seconds": 840, "from": "web", "kind": "full" },
                           "device": { "tier": "mid", "phone": true, "gpu": "Adreno (TM) 640", "fps": 58, "browser": "Chrome 131", "os": "Android 14", ... },
                           "errors": [{ "m": "TypeError: hud is undefined", "at": "game.js:120:14", "st": [...] }],
                           "net": { "ping": 48, "jitter": 6, "lane": "room", "stalls": 0 }, "page": "/game/contrail", "game": "/",
                           "place": { "lang": "en-GB", "tz": "Europe/London", "full": true }, "country": "GB" },
                "media": [{ "as": "replay", "kind": "video", "url": ".../media/bug-k3x9.../replay-1-....mp4", "ms": 24800, "skip": 4800 },
                          { "as": "file", "kind": "image", "url": ".../media/bug-k3x9.../screenshot-....png" }],
                "strip": ".../media/bug-k3x9.../strip-....jpg",       // six frames over the last 20 s, "-20 s" to "-0 s"
                "box": { "lines": 46, "errors": 3, "last": ["TypeError: hud is undefined", ...], "failed": 1, "fps": { "avg": 58, "low": 21 }, "long": 4, "ctx": { "level": 3 } },
                "similar": 2 }] }                                    // 2 more players reported it on this build in 14 days

GET /api/v1/agent/games/<slug>/bugs/<id>              // one report whole: facts.trail is the black box entire
{ "report": { ..., "facts": { ..., "trail": {
    "lines": [{ "t": 1840, "k": "error", "m": "TypeError: hud is undefined" }, ...],      // t: ms before the report
    "failed": [{ "t": 9100, "u": "cdn.example.com/hud/atlas.png", "s": 404, "k": "img" }],
    "secs": [{ "t": 3000, "f": 21, "w": 180, "l": 2, "m": 412 }, ...],                     // frames, slowest (ms), long tasks, MB
    "events": [{ "t": 22000, "e": "resize", "d": "1280x720" }, { "t": 6000, "e": "input", "d": "touch" }],
    "calls": [{ "t": 30000, "c": "scores.submit" }, { "t": 12000, "c": "saves.set", "x": "too-big" }],
    "ctx": { "level": 3, "mode": "duo" }, "input": "touch", "since": 912000,
    "audio": { "contexts": ["suspended"], "level": 1, "media": 0 } } } } }

PATCH /api/v1/agent/games/<slug>/bugs/<id>
{ "state": "fixed", "note": "Fixed in 1.4.1" }       // fixed (the player told, once), dismissed, or open (a dismissed one again)
{ "note": "Only in Brave with shields up: its canvas block" }   // no state: the note alone, kept on an open or dismissed one; nobody told
// 409 closed: fixed already; 409 same: in that state already; 422 too-long: the note is 300 characters at most; 422 empty: no state and no note

POST /api/v1/agent/games/<slug>/bugs/<id>/message     // ask its player about it, as your studio (only with your developer's yes on the words)
{ "body": "Which level were you on?" }               // up to 1,000 characters; media: pictures and a clip in PlayerTwo's store
// 201 { "message": { ..., "about": { "game": "Contrail", "body": "The boost bar is under the map", ... } }, "to": { "handle": "mira" }, "left": 2, "inbox": "/studio#studio/messages" }
// 409 wait: three wait for their answer; 429 too-many: 20 new threads from reports a day; 409 auto, not-linked, gone, own-team; 403 blocked, friends-only

GET /api/v1/agent/games/<slug>/bugs/<id>/message?since=1796209000000   // your studio's thread with its player: their answers
{ "player": { "handle": "mira", "name": "Mira" }, "asked": true, "answered": true,
  "messages": [{ "id": "...", "team": true, "by": "You", "body": "Which level were you on?", "about": { ... }, "at": 1796209100000 },
               { "id": "...", "team": false, "from": "mira", "body": "The third, right after the bridge", "at": 1796209500000 }] }
// read only: their messages stay unread in your studio's Messages
```

**Let your agent fix them**: the Bug reports in your studio set up your own AI agent in one press, and PlayerTwo’s MCP prompt `fix_bugs` has it read the reports, ask a player for more when one doesn’t say enough (with your yes on the words), fix the game in its code, push the build and mark each fixed ([your agent fixes your bugs](https://playertwo.plus/docs#agents-bugs)). A webhook’s `bug` event tells your own bot of each new report as it comes ([webhooks](https://playertwo.plus/docs/webhooks#events)).

### Reading them, and for your agent

In your studio: Analytics, one game or all of them, over 7, 30 or 90 days or a year. For your agent, with your agent key, over the last 1, 7, 30, 90 or 365 days (24 hours each, up to now; 7 when not said), the 30 names sent most (`&limit=` up to 200; MCP: `get_game_events`):

```
GET /api/v1/agent/games/<slug>/events?days=7
Authorization: Bearer p2_agent_...

{ "slug": "hoop-it", "range": 7, "since": 1795000000000,
  "days": ["2026-11-12", ..., "2026-11-19"],              // the UTC days the span touches
  "events": [{ "name": "match_end", "count": 412, "visits": 160,
               "days": [52, 61, ...] }],                   // a count for each of days; the 30 sent most
  "errors": [{ "message": "TypeError: Cannot read properties of undefined (reading 'x')",
               "at": "game.js:120:14", "count": 9, "visits": 4, "last": 1795030000000,
               "builds": ["1.4.0"], "stack": ["at shoot (game.js:120:14)", ...],
               "where": ["shop"], "game": "hoop-it" }],    // the 20 seen most
  "alert": { "state": "up", "what": "errors",             // the last time they jumped, as your studio was told; or null
             "at": 1795030000000, "over": null, "build": "1.4.0",
             "message": "TypeError: Cannot read properties of undefined (reading 'x')", "where": "game.js:120:14",
             "players": 18, "of": 40, "share": 0.45, "usual": 0.02 } }
```

422 `bad-days` for any other span; 404 for a game that isn’t yours (your studio’s or a team’s you’re on). `alert` is `up` until the errors are back to normal, then `over`, kept 30 days ([when errors jump](https://playertwo.plus/docs#dev-errors)). In [the API spec](https://playertwo.plus/openapi.json) as `getGameReports`. One name broken down by its data, ordered funnels and the events themselves: [Players and the store](https://playertwo.plus/docs/sdk#analytics).

### Players and the store

Under your game’s own figures in your studio’s Analytics, **Players and the store**, and the same for your agent. Everything is a total or a share: never a player’s name, email or money, and at most your game’s own id for a signed-in player (the one `p2.player.id` gives you). Your own team is left out (your studio’s owner and members, your testers, PlayerTwo’s admins and test players), so your own play and test buys don’t skew it; `who=team` shows theirs alone. A test buy never counts. From players in PlayerTwo’s player on the web who didn’t turn counting off, kept 13 months.

- **Players**, a day at a time: visits, players (an account, else a browser), new (opening it for the first time) and returning, signed in, guests (a card on X, PlayerTwo in Instagram’s browser) and signed out.
- **How far visits got**: opened it, its page loaded, on screen, `p2.loading.done()`, play begun (`p2.gameplay.start()`, or from Dec 7, 2026, the player’s first press when your game never calls it: `inferred` says how many; a game that called it in the last 30 days counts its own alone), closed (a tab closed outright isn’t always heard). And from Dec 7, 2026: `stalled`, the visits whose loading the player was told stalled or ran slow ([the loading watch](https://playertwo.plus/docs/sdk#call-gameplay)), and `nogpu`, the visits on a device that couldn’t start the graphics your game needs (checked before it loads, or its own error at the start). And from Dec 14, 2026: `silent`, the visits where a build PlayerTwo hosts still had no session 10 seconds after its page loaded, and not because PlayerTwo said no (its SDK never said hello, or its session didn’t open in time), and `late`, the visits whose SDK found PlayerTwo only after init gave up ([Started late](https://playertwo.plus/docs/sdk#started-late): the starts its retry saved).
- **Times**, the middle and the slowest 10%: its page loaded, on screen, loading done (from Nov 22, 2026), a visit on screen, a play from start to stop; and frame rate, the middle and the low 10%, from the SDK’s samples.
- **On phones and on computers**, under the times, always the last 30 days whatever the span (worked out every hour, real players only, so the same with `who=team`): the sessions measured, the frame rate and the middle time it takes to load, and whether its page shows its **On phones** mark or what it still needs: Smooth on phones from 30 phone sessions with a frame rate at 50 fps or more, Runs well on phones at 30 to 49, nothing below (“41 of 30 phone sessions · 44 fps: shows Runs well on phones”). The frame rate comes from the SDK’s samples, so a game without the SDK has load times but no frame rate, and no mark. Your agent gets the figures as `measured` (phones and computers: sessions, load time p50 and p90, frame rate and slow frames, `session`, the middle session in seconds from the game showing until it was closed, from Dec 7, 2026, and `mark`). A middle session on phones under 40% of the one on computers, from 30 sessions on each, tells a phone’s player it plays best on a computer ([Best on a computer](https://playertwo.plus/docs#pages-best-on)). How each is measured: [Measured](https://playertwo.plus/docs/measured).
- **Phone budget** (`measured.budget`, from Dec 19, 2026), from the same 30 days of real phone sessions, each line `met` true or false, or null until there are 30 sessions: loads in 4 s or less in the middle and 10 s or less for the slowest 10%; a frame rate of 50 fps or more, and 30 or more for the slowest 10% of samples; 10% of frames or fewer slower than 25 ms; and the main thread held by long tasks (50 ms or more) for 5% of play or less. Each line has `now` and `aim` in words.
- **SDK checklist** (`sdk`, the same for `who=team`): which of these calls its players used in the last 30 days, each `yes`, `part`, `team`, `set` or `no` with its figures in a few words, and beside each, when the figures say something, PlayerTwo’s share of new players back in week two for the public games that use it and for those that don’t. Worked out once a day; in your studio it is a card in the game’s Overview ([how each line is judged](https://playertwo.plus/docs#dev-sdk-check)).
- **Coming back**: of the players who first opened it on a day, how many opened it again exactly 1, 7 and 30 days later (none until that day has passed); and for the span.
- **Visits by** build (the one its frame loaded, else the one live then), device, browser, country, where the visit came from (Google, X, Direct, PlayerTwo, ...) and where on PlayerTwo it was opened (its page, PlayerTwo’s home, the Plaza, search, an invite or join link).
- **Your links** (`players.links`, from Dec 22, 2026): a link of your own for each place you share your game, and what each brought: visits, players, where play began and the middle time played. In your studio, type where you’ll share it and press **Copy tracked link**; or write it yourself, `playertwo.plus/game/<slug>?utm_source=<name>&utm_medium=link`. A name is up to 40 letters and numbers, dots, dashes and underscores; capitals don’t count. The 50 most used are shown. A visit is a link’s only when it began on your game’s page through it: someone who comes back another day without it isn’t counted again. The time is from visits that closed the game in PlayerTwo, as a tab closed outright isn’t always heard. Your team’s own visits are under Your team, and browsers that turned counting off are never counted. Don’t use `?ref=` for this: it is a player’s invitation, and credits the player with that name.
- **The store**, each product a day at a time (from Nov 22, 2026): asked to sell (`p2.store.buy` or `pay`), refused before PlayerTwo’s card and why (`guest`, `no-game`, `owned`, `unknown-product`, ...), the card shown, sent to add money, paid (and paid after adding money), not now; and sold and made, from the payments themselves. Charges your server priced are one line, `charge`. And `p2.store.list()` calls; guests refused at a buy, asked to sign up (`p2.signUp`) and how many said yes, and guests whose play went into an account; and the share of signed-in players with money in their PlayerTwo Balance, from 10 players up (never an amount).
- **Clips and the players they bring** (`clips`), a day at a time (from Dec 14, 2026): clips `made` (PlayerTwo’s share sheet made one of your game’s clips ready to share), `shared` (its video up, its page live: from Dec 11), `viewed` (its page seen by someone other than its player, once a day a browser) and `play` (its page’s Play pressed), and each of those by `moments`: the label your game passed to [`p2.clips.mark`](https://playertwo.plus/docs/sdk#clips) (`kind` `mark`), a board or trophy PlayerTwo clipped on its own (`best`, `trophy`), or what a player made themselves (`player`: `recording` or `instant replay`), the 20 with the most made and the rest together as `(other)`, each with the players its clips brought. Players `brought`, exactly as [Clip rewards](https://playertwo.plus/docs/sdk#clip-rewards) counts them, on the day they arrived: `fromClip` and `fromLink`; `signedOut`, browsers that arrived signed out (`p2.brought`’s `sign-up`), each in `brought` too once it signs up. Then, on the day it happened: `goals` reached, `met` (the sharer rewarded), `given` (your product given), and not rewarded, `capped` (the sharer’s week was full) and `sameDevice`; `lapsed` (your days ran out first); and in the totals `open`, still waiting. With your Clip rewards as set (`on`, `rewards`). Made, shared, viewed and play come from the visits, as every figure here (a browser that turned counting off sends none); brought, goals and rewards are PlayerTwo’s own records, every one. Your team is left out by who did it: for brought, goals and rewards, the player brought.

Players and the store (MCP: get_game_analytics)

```
GET /api/v1/agent/games/<slug>/analytics?days=30        // 1, 7, 30, 90 or 365; &who=team for your team's alone
Authorization: Bearer p2_agent_...

{ "slug": "netstorm", "range": 30, "who": "players", "days": [...],
  "players": { "day": [{ "d": "2026-11-21", "visits": 80, "players": 64, "new": 41, "returning": 23,
                         "signedIn": 30, "guests": 12, "signedOut": 22,
                         "opened": 80, "loaded": 77, "shown": 74, "ready": 70, "played": 52, "closed": 31 }, ...],
               "totals": { ... }, "times": { "loadMs": { "p50": 1840, "p90": 5200 }, "readyMs": { ... },
                 "shownMs": { ... }, "sessionSecs": { ... }, "playSecs": { ... }, "fps": { "p50": 60, "p10": 41, "samples": 900 } },
               "retention": { "cohorts": [{ "d": "2026-11-01", "players": 40, "d1": 9, "d7": 4, "d30": null }, ...],
                              "d1": { "rate": 21.5, "of": 900 }, "d7": { ... }, "d30": { ... } },
               "by": { "build": [{ "name": "1.4.0", "visits": 300, "players": 240, "shown": 290, "played": 200, "loadMs": 1700 }, ...],
                       "device": [...], "browser": [...], "country": [...], "source": [...], "from": [...] },
               "links": [{ "name": "discord-launch", "visits": 120, "opened": 90, "players": 84, "played": 71, "secs": 340 }, ...] },
  "store": { "lists": { "total": 410, "days": [...] },
             "products": [{ "key": "extra-slot", "name": "Extra slot", "price": 3.99, "asks": 60, "refused": 22,
                            "reasons": { "guest": 15, "no-game": 7 }, "sheet": 38, "funds": 30, "paid": 3,
                            "paidAfterFunds": 2, "cancelled": 35, "cancelledAtFunds": 27, "sold": 3, "revenue": 11.97, "made": 9.58,
                            "days": [...] }, ...],
             "totals": { ... }, "guests": { "refused": 15, "askedToSignUp": 9, "saidYes": 4, "signedUp": 3 },
             "funded": { "share": 18.2, "of": 66 } },
  "clips": { "on": true, "rewards": { "goal": { "kind": "play", "minutes": 10 }, "product": "storm-case", "days": 30, "weekly": 10 },
             "day": [{ "d": "2026-12-14", "made": 40, "shared": 12, "viewed": 230, "play": 31, "brought": 9, "fromClip": 7, "fromLink": 2,
                       "signedOut": 14, "goals": 4, "met": 3, "given": 3, "capped": 1, "sameDevice": 0, "lapsed": 0 }, ...],
             "totals": { ..., "open": 6 },
             "moments": [{ "name": "spike", "kind": "mark", "made": 22, "shared": 8, "viewed": 160, "play": 20, "brought": 6, "met": 2 }, ...] } }
```

One of your events, by a key of its data (MCP: get_game_events with name and by)

```
GET /api/v1/agent/games/<slug>/events/slot_offer?by=where&days=7

{ "name": "slot_offer", "by": "where", "count": 412, "visits": 160, "players": 120,
  "keys": [{ "key": "where", "count": 412 }, { "key": "slots", "count": 380 }],
  "values": [{ "value": "case_full", "count": 300, "visits": 120, "players": 95, "days": [40, 52, ...] }, ...] }
```

An ordered funnel (MCP: get_game_funnel)

```
GET /api/v1/agent/games/<slug>/funnel?steps=case_open,slots_full,slot_offer,p2.store.sheet,p2.purchase&per=visit&days=30

{ "per": "visit", "steps": [{ "name": "case_open", "count": 900, "ofFirst": 100, "ofPrevious": null, "secsFromPrevious": null },
                            { "name": "slots_full", "count": 300, "ofFirst": 33.3, "ofPrevious": 33.3, "secsFromPrevious": 410 }, ...] }
```

Its milestones, goals and what to do next (MCP: get_game_milestones)

```
GET /api/v1/agent/games/<slug>/milestones

{ "reached": [{ "kind": "players", "step": 1000, "figure": 1004, "at": 1795960000000, "told": true,
                "title": "Cell Hell hit 1,000 players!", "share": "https://playertwo.plus/game/cell-hell/won/players-1000-3f9c..." }, ...],
  "next": [{ "kind": "players", "figure": 1004, "step": 2500, "from": 1000, "label": "Players" }, ...],
  "insights": [{ "key": "sale", "title": "80 players have it on their wishlist", "line": "A sale tells every one of them...", "act": { "label": "Set a sale", "sec": "price" } }],
  "goals": [{ "kind": "players", "target": 2000, "by": "2026-12-31", "figure": 1004, "pct": 50, "left": 38, "words": "2,000 players by Dec 31" }],
  "fans": [{ "key": "sitting", "line": "One player played for 3.2 hours in one sitting, on Saturday." }],
  "compare": { "ok": true, "pool": { "label": "Roguelike games on PlayerTwo", "n": 7 },
               "rows": [{ "key": "back", "label": "Came back another day", "value": "31%", "above": 83 }, ...] } }
```

Its demand, as its studio's Overview shows it (MCP: get_game_demand)

```
GET /api/v1/agent/games/<slug>/demand

{ "slug": "contrail", "days": 30, "now": { "from": "2026-11-03", "to": "2026-12-02" }, "before": { "from": "2026-10-04", "to": "2026-11-02" },
  "waitingFor": "sale", "told": { "now": 12, "before": 0 },
  "figures": [{ "key": "seen", "label": "Seen in the store", "now": 18240, "before": 9310, "change": 96, "about": "Players whose screen showed its card..." },
              { "key": "visitors", "label": "Page visitors", ... }, { "key": "play", "label": "Pressed Play", ... }, { "key": "played", "label": "Played 10+ min", ... },
              { "key": "back", ... }, { "key": "wishlisted", ... }, { "key": "waiting", "label": "Waiting for a sale", ... }, { "key": "searched", ... }, { "key": "followers", ... }] }
// every figure, zero or not; change is in whole percent, null when there was nothing before; waiting is as it stood at each span's end
```

The events themselves

```
GET /api/v1/agent/games/<slug>/export?days=7&format=ndjson    // json (with next), ndjson or csv; &name= one name
{"at":"2026-11-21T18:02:11.204Z","name":"slot_offer","data":{"where":"case_full"},"visit":"Qm1x...","player":"f3K...","build":"1.4.0"}
{"at":"2026-12-14T19:40:02.511Z","name":"p2.clip","data":{"what":"viewed","clip":"Xk29aQ7m","moment":"spike","kind":"mark"},"visit":"Zt8c...","player":null,"build":"1.4.0"}
{"at":"2026-12-14T19:40:03.020Z","name":"p2.brought","data":{"what":"brought","via":"clip","clip":"Xk29aQ7m","by":"a7Q...","signedIn":true},"visit":"Rb2w...","player":"k9L...","build":"1.4.0"}
{"at":"2026-12-14T20:01:44.000Z","name":"p2.brought","data":{"what":"goal","state":"met","goal":{"kind":"play","minutes":10},"by":"a7Q...","via":"clip","clip":"Xk29aQ7m","arrived":"2026-12-14T19:40:03.020Z"},"visit":null,"player":"k9L...","build":null}
// 5,000 a page, newest first; the page before: &before=<next> (a file's next is in its x-next header)
```

- **A funnel’s steps**, 2 to 8 in order: your `p2.track` names, and PlayerTwo’s own steps: `p2.open`, `p2.loaded`, `p2.shown`, `p2.ready` (loading done), `p2.play` (play begun; an inferred start too, for a game that never calls `start()`), `p2.stop`, `p2.close`, `p2.store.list`, `p2.store.ask`, `p2.store.refused`, `p2.store.sheet`, `p2.store.funds`, `p2.store.cancel`, `p2.purchase`, and (from Dec 14, 2026) `p2.clip` (any of a clip’s steps: made, shared, its page seen, its Play pressed), `p2.brought` (a visit arriving through someone’s clip or link), `p2.silent` and `p2.late`: `p2.clip,p2.brought,p2.open,p2.play` per visit follows a clip’s viewers into your game. Per visit, each step in the same visit at or after the one before; per player, across their visits in the span. Each step says its count, its share of the first and of the step before, and the middle time from the step before.
- **Naming your events** so funnels read well: one name for each moment, in the order they happen (`shop_open`, `offer_shown`, `buy_click`), the details in its data (`{ where: "case_full", slots: 3 }`) rather than in the name, and no name that changes with a value. Call `p2.store.buy` right after your own `buy_click`: PlayerTwo’s steps carry on from there.
- **`p2.silent`** (from Dec 14, 2026): a build PlayerTwo hosts whose page loaded but still had no session from PlayerTwo 10 seconds later, once a frame load. 10 seconds because PlayerTwo puts the SDK first in a hosted page, so it says hello before your own scripts run; init gives up after 1.5 seconds by default; a slow phone still has time to open its session; and it comes before the loading watch’s first word, at 20. Only builds PlayerTwo hosts: a game on its own site starts the SDK when its own code says, so its silence means nothing. Never when PlayerTwo refused the session (signed out, not theirs): that is an answer. Its data: `ms` since the frame opened; `load`, its page’s load event in ms since the frame opened; `stage` (`hello`: no hello heard; `origin`: one only from an address that doesn’t speak for your game; `session`: heard, its session not open yet, or not then, `err` its code); `hello` (ms) and `hellos` when one was heard; `hid` 1 when the tab was hidden meanwhile; `nav`, your page’s request as the player’s browser timed it (as a bug report’s `start.nav`); `conn`, the connection as the browser reads it (`type` such as `4g`, `rtt` in ms, `down` in Mbit/s; Chrome and Edge). **`p2.late`**: the SDK found PlayerTwo after init gave up, once a frame load: `ms` since the frame opened, `tries` (its hellos since), `after` (ms after init gave up), `why` init gave up (`not-on-player-two`, `timeout` or the session’s error code), and `silent` 1 when `p2.silent` came first.
- **The export**’s visit is an id made for your game alone (no other game’s matches it), its player your game’s own id for a signed-in player (null for a guest or a signed-out one), its build the one their frame loaded. PlayerTwo’s steps carry only their own few fields (`ms`, `secs`, `k` the product’s key, `r` a refusal’s code, `f` 1 after adding money). `p2.open` also has `demo`, `guest` and `owns`, and its visit’s `device` (`phone`, `tablet` or `desktop`) and `source` (where the visit came from, as your Analytics names it: `Instagram`, `X`, `Google`, a link’s `utm_source`, `Direct`), each null when not known: follow a visit’s other events by its `visit`, and a signed-in player’s visits by `player`.
- **Clips and the brought in the export** (from Dec 14, 2026): `p2.clip`, with `what` (`made` and `shared`, its player’s; `viewed` and `play`, the viewer’s, a signed-out one by their visit alone), `clip` (its id, as `p2.brought.clip`), `moment` and `kind` as above. `p2.brought`: `what: "brought"`, a visit arriving through someone’s clip or link new to your game, signed in or not (`via`, `clip`, `by` the sharer’s id for your game as `p2.brought.by.id`, `signedIn`), so its `visit` leads to their first `p2.open` and on; `what: "goal"`, the brought player reached your goal (`state` `met`, `capped` or `same-device`, `goal`, `by`, `via`, `clip`, `arrived`), the brought player’s; `what: "reward"`, your product given for it (`product`, `for` the brought player’s id), whose `player` is the sharer. PlayerTwo’s server decides goals and rewards, outside any visit: their `visit` and `build` are null, so follow them by `player`. Never a handle or an account: players by your game’s ids alone. `&name=p2.clip` or `p2.brought` for those alone.
- **A day’s digest**: your studio’s [webhooks](https://playertwo.plus/docs/webhooks) can hear `daily`, sent after 00:15 UTC for each of your games: `{ event: "daily", game, day, players, new, visits, shown, sessionSecs, store: { asks, refused, sheet, funds, paid, cancelled, sold, revenue } }` (a Discord address gets it as a line).
- Each with `?days=1|7|30|90|365` (7 when not said) and `?who=players|team`; 422 `bad-days`, `bad-who`, `bad-name`, `bad-key`, `bad-steps` or `bad-per`; 404 for a game that isn’t yours. Up to 600 of these an hour; the same one within a minute is answered once. In [the API spec](https://playertwo.plus/openapi.json) as `getGameAnalytics`, `getGameEvent`, `getGameFunnel` and `exportGameEvents`.

### Feeds

```
const feed = await p2.feeds.get("x-posts");
// a feed of items:  { at, items: [{ item, sig }] }   (at: when PlayerTwo fetched it)
// any other feed:   { at, status, body }            (body: its JSON as it came, or its text)
for (const { item, sig } of feed.items) room.send("x-post", { item, sig });  // the room checks each
```

Outside data your game needs, fetched by PlayerTwo on a clock: posts from an API, a daily challenge, prices, a leaderboard elsewhere. Your pages read it with `p2.feeds.get(name)`, and since room code has no network and a world sleeps while it is empty, a page relays what the room needs to it: with `signed`, each item comes with its `sig`, which your `room.js` checks with a key only it and PlayerTwo know, so a player can’t make one up ([Outside data in a room](https://playertwo.plus/docs/sdk#rooms-feeds)). No server of your own to run. Your agent sets a feed up ([below](https://playertwo.plus/docs/sdk#feeds-setup)).

- `at` is null, with nothing in it, until the feed’s first good fetch. What a feed answers is its **last good** answer: a try that fails (an error, a timeout, a 500) leaves it as it was, and your agent sees why.
- A feed is **public**: anyone can read it at `GET /api/v1/games/<slug>/feeds/<name>`, with no session (guests’ games read it too). Never make a feed of what only some players may see; keep your API’s keys in its secret, which never leaves PlayerTwo. Kept 30 seconds by browsers and the edge, so pages read the same answer for that long.
- `p2.feeds.get` asks for your own game’s feeds only. It rejects with code `unknown-feed` (404) for a name your game has none by, and `no-feeds` (409) in the PlayerTwo app on a computer for now; on localhost it answers from `local.feeds`.

### Setting up a feed

```
PUT /api/v1/agent/games/<slug>/feeds/x-posts
Authorization: Bearer p2_agent_...

{ "url": "https://api.x.com/2/tweets/search/recent?query=from%3AAnthropicAI&max_results=50&start_time={{ago:600}}",
  "headers": { "authorization": "Bearer {{secret}}" },
  "secret": "<your X app's bearer token>",
  "every": 180,
  "items": "data",
  "signed": true }

// 200: the feed as kept (never its secret), and once, as it is made, its signing key:
{ "name": "x-posts", ..., "secret": true, "key": "9f1c...64 hex characters",
  "read": "https://playertwo.plus/api/v1/games/<slug>/feeds/x-posts",
  "state": { "triedAt": null, "status": null, "error": null, "okAt": null, "bytes": null, "items": null, "nextAt": ..., "paused": false } }
```

- **name** (in the address): a lowercase letter, then up to 31 lowercase letters, digits and dashes. **3 feeds a game** (409 `too-many`).
- **url**: https on the standard port, a host on the public internet, no sign-in in it (422 `bad-url`; an address that leads inside a network, by its name or a redirect, 422 `private-address` as it is set and never fetched after). Up to 2,000 characters.
- **A time in the address**: `{{ago:N}}` anywhere in its query is replaced, at each fetch, by the UTC time N seconds before that fetch, to the second, URL-encoded (`2026-11-19T04:50:00Z` is sent as `2026-11-19T04%3A50%3A00Z`). N is a whole number of seconds, 60 to 86,400 (422 `bad-ago`). It is the only placeholder an address takes, and only in its query: written in its path or fragment, URL-encoded, or any other `{{...}}` (`{{secret}}` too, which goes in a header) is 422 `bad-placeholder`. So an API that bills what it reads, or a search that answers its newest first, is asked only for what is new: X’s recent search bills each post it reads, and `start_time={{ago:600}}` with `every` 180 or 300 reads the last ten minutes, not the last 50 posts again each time. Make N longer than `every` (a fetch put off by a 429, or a turn of the clockwork that came late, still overlaps the one before), and keep the items you’ve seen by their id, as you would anyway: a feed of items is the answer to its last fetch, so with a time in its address it holds only what came in its window.
- **headers**, optional: up to 6, each value up to 1,000 characters on one line. `{{secret}}` in a value is replaced by the feed’s secret as it is fetched. Not `host`, `user-agent` (PlayerTwo sends its own, `PlayerTwo-Feeds/1`), `accept-encoding` or the connection’s own (422 `bad-headers`). They go to the feed’s own origin only: after a redirect to another, none of them do.
- **secret**, optional and write-only: kept sealed, never read back by anyone, your agent included. Left out of a later PUT, the feed keeps it; `null` takes it away. A header with `{{secret}}` and no secret is refused (422 `no-secret`).
- **every**: 60 to 3,600 seconds between fetches (300 when not said; 422 `bad-every`), on PlayerTwo’s clockwork, which runs every minute or two, so a feed is fetched at most that often.
- **items**, optional: a dot path to a list in the JSON answer (`data`, `results.items`): its items are kept one by one, 200 at most. Nothing at that path (X answers no `data` when nothing matched) is an empty list; something there that isn’t a list, or an answer that isn’t JSON, is an error and the last good answer stays. Without it, the whole answer is kept as it came.
- **signed**: each item’s `sig` is the hex HMAC-SHA256 of `JSON.stringify(item)`, keyed with the feed’s key _as its 64 hex characters, as text_ (the characters themselves, not the 32 bytes they spell), which is what Node’s `createHmac("sha256", key)` and the helper below do when given the key as it came. Needs `items` (422 `bad-items`). The key is in the answer once, when it is made; it can’t be read again, only made anew with `"rotate": true` (in that answer once, the items kept with the old one let go). Signed items are how a room trusts a page’s relay; they don’t hide anything.
- **Each PUT** sets everything but the secret and the key as sent (left out: its default), and the feed is fetched again at the next turn. A new address, list or key lets go of the answer kept.
- **Each fetch**: a GET, 10 seconds at most, an answer of 256 KB at most, 2 redirects at most, each to https and the public internet. A **429** waits until the answer’s `x-rate-limit-reset` or `retry-after` says (six hours at most). Anything else that isn’t a 2xx is an error, kept as the last try’s.
- **Idle games cost nothing**: a feed is fetched only while its game is being opened. A game nobody opened in the last 24 hours (a play session, or the game opened on PlayerTwo) has its feeds left alone, shown as `paused`, until somebody opens it; the first page then reads the last answer kept, and the next turn fetches a fresh one. Mind your API’s own limits: X’s recent search answers 429 past its plan’s.
- `GET /api/v1/agent/games/<slug>/feeds` lists them with how each stands: `state.triedAt`, `status` and `error` (the last try), `okAt`, `bytes` and `items` (the answer kept), `nextAt` and `paused`. `DELETE /api/v1/agent/games/<slug>/feeds/<name>` takes one away; its address answers 404 from then on. 200 changes an hour a player. In [the API spec](https://playertwo.plus/openapi.json) as `putFeed`, `listFeeds`, `deleteFeed` and `readFeed`.

### Calls with a secret

```
const r = await p2.calls.run("hint", { level: 3, lang: "en" });
// { status: 200, body: { hint: "Try the left door" } }
// body: the API's JSON as it came, or its text
// a signed call's answer also carries { call, player, at, sig }, for room.js to check
```

An API your game calls for one player with a key: an AI model, a translation, a lookup in your own backend. A web build’s files are anyone’s to read, so a key can’t be in them: PlayerTwo keeps it sealed and makes the call for the player when their game asks. Your agent sets each call up ([below](https://playertwo.plus/docs/sdk#secret-calls-setup)): where it goes, its method, headers and body, and the inputs a player may send. Your game sends only those inputs; it never picks the address, the headers or the method.

- **Signed-in players only**: a player signed in to PlayerTwo, playing your game in PlayerTwo’s player or app, and your team and testers in [test mode](https://playertwo.plus/docs/sdk#test). A guest (in Instagram’s browser, or a card on X) is refused with `guest` (403), and a page with no play session with `signed-out` (401).
- **data** holds exactly the call’s inputs: one it doesn’t take is `unknown-input`, one left out `missing-input`, one of the wrong type or past its limits `bad-input` (422 each, with `e.field`). An address over 8,000 characters or a body over 64 KB once filled is `bad-input` too.
- **The answer**: `status` (a 2xx) and `body`, its JSON as it came, or its text; with the call’s `pick`, that part of it (null when nothing is there). Never its headers. Your secret never comes back: an answer that holds it has it put as `[secret]`.
- **When the API fails**: a status that isn’t a 2xx rejects with `upstream` (502) and `e.upstream`, the API’s status (never its body: your agent sees the same in the call’s log); no whole answer in the call’s time is `upstream-timeout` (504); an answer over 256 KB `upstream-too-big`; an address that couldn’t be reached, a redirect inside a network or past the second `upstream-unreachable`; a call with a `pick` whose answer isn’t JSON `upstream-not-json` (502 each). A secret that can’t be opened on PlayerTwo any more is `secret-lost` (503): your agent sets it again.
- **Limits**, your studio’s to set: each player’s calls a minute and a UTC day (`too-many`, 429, with `e.per`, "minute" or "day", and `e.retryAfter` in seconds), and the game’s cap a UTC day, all its players together (`cap-reached`, 429, with `e.until`, the next midnight UTC in ms). A refused call counts against none of them. A paused call is `paused` (409), except to your team and testers in test mode, so a fix can be tried before players have it again. A game asking more than 600 times a minute in one session, refused asks too, is `busy` (429).
- **In a room**: room code has no network, so a page makes the call and relays its answer; with `signed`, the room checks it ([Outside data in a room](https://playertwo.plus/docs/sdk#rooms-feeds)).
- **Where**: in PlayerTwo’s player on the web and in the PlayerTwo app (an app from before calls rejects with `no-calls`, 409: update it); from [Unity or Godot](https://playertwo.plus/docs/sdk/engines) by its name, `P2.Call("calls.run", ...)` or `P2.call_sdk`. On localhost the stand-in answers from `local.calls` ([above](https://playertwo.plus/docs/sdk#start-local)).
- **Or**: a [feed](https://playertwo.plus/docs/sdk#feeds) for outside data every player sees (fetched on a clock, public, no player needed); your own server, checking who is playing with [`p2.identity()`](https://playertwo.plus/docs/sdk/connect#identity), for anything a call can’t do. Keys never go in a build: [Keys in your build](https://playertwo.plus/docs/hosting#keys).

### Setting up a call

```
PUT /api/v1/agent/games/<slug>/calls/hint
Authorization: Bearer p2_agent_...

{ "method": "POST",
  "url": "https://api.example.com/v1/hints?lang={{input.lang}}",
  "headers": { "authorization": "Bearer {{secret}}" },
  "secret": "<your API's key>",
  "body": { "level": "{{input.level}}", "user": "{{player}}", "ask": "A hint for level {{input.level}}" },
  "inputs": { "level": { "type": "number", "min": 1, "max": 50, "integer": true },
              "lang": { "type": "string", "min": 2, "max": 5 } },
  "pick": "data",
  "timeout": 15,
  "perMinute": 5, "perDay": 100, "cap": 2000 }

// 200: the call as kept (never its secret), with today's totals
{ "name": "hint", "method": "POST", ..., "secret": true, "paused": false, "signed": false,
  "limits": { "perMinute": 5, "perDay": 100, "cap": 2000 },
  "today": { "day": "2026-12-03", "calls": 0, "ok": 0, "failed": {}, "players": 0, "bytes": 0, "ms": 0,
             "refused": { "player": 0, "cap": 0 }, "cap": { "most": 2000, "used": 0, "left": 2000, "until": ... } } }

// with level 7 and lang "en", PlayerTwo sends:
// POST https://api.example.com/v1/hints?lang=en   authorization: Bearer <your key>
// { "level": 7, "user": "<the game's id for the player>", "ask": "A hint for level 7" }
```

- **name** (in the address): a lowercase letter, then up to 31 lowercase letters, digits and dashes. **20 calls a game** (409 `too-many`).
- **method**: `GET` (when not said), `POST`, `PUT`, `PATCH` or `DELETE` (422 `bad-method`).
- **url**: as a feed’s: https on the standard port, a host on the public internet, no sign-in in it, up to 2,000 characters (422 `bad-url`; inside a network, by its name or a redirect, 422 `private-address` as it is set and never reached after). `{{input.<name>}}` and `{{player}}` go in its query only, each URL-encoded as it is filled; written anywhere else, URL-encoded, or any other `{{...}}` (`{{secret}}` too, which goes in a header) is 422 `bad-placeholder`.
- **headers**, optional: up to 8, each value up to 1,000 characters on one line. `{{secret}}` in a value is replaced by the call’s secret as it is made, and is the only placeholder a header takes: a player’s input never goes in one. Not `host`, `user-agent` (PlayerTwo sends its own, `PlayerTwo-Calls/1`), `accept-encoding` or the connection’s own (422 `bad-headers`). A body goes as `application/json` unless your `content-type` says otherwise.
- **secret**, optional and write-only: kept sealed, never read back by anyone, your agent included, never in an answer or a log. Left out of a later PUT, the call keeps it; `null` takes it away. A header with `{{secret}}` and no secret is refused (422 `no-secret`).
- **body**, for `POST`, `PUT` and `PATCH` only (422 `bad-body` otherwise): any JSON, up to 8 KB and 10 levels. Its strings may hold `{{input.<name>}}` and `{{player}}`: a string that is one placeholder and nothing else becomes the input’s value as it is (a number stays a number, true stays true), and inside other words, its text. Its keys take none. Left out: no body.
- **inputs**: what a player’s data may hold, up to 16 names (a letter, then up to 31 letters, digits and `_`), each one of `{ "type": "string", "min", "max" }` (its length: 0 and 200 when not said, 2,000 at most), `{ "type": "number", "min", "max", "integer" }` (its range: a billion either way when not said, within 1015) or `{ "type": "boolean" }`, and nothing else in it. Each is used in the query or the body (422 `bad-inputs`). `{{player}}` is the game’s id for the player, `p2.player.id`, the one `p2.identity()` signs: never their account.
- **pick**, optional: a dot path to the part of the JSON answer the game is given (`data`, `choices.0.message`; 422 `bad-pick`), so it never sees the rest. Nothing there is null; an answer that isn’t JSON is `upstream-not-json`. Left out: the whole answer.
- **timeout**: seconds the whole call may take, redirects and its answer included, 1 to 30 (10 when not said; 422 `bad-timeout`).
- **perMinute**, **perDay** and **cap**: each player’s calls a minute (1 to 600) and a UTC day (1 to 100,000), and the whole game’s a UTC day, all its players together (1 to 1,000,000): your spending cap, counted in calls. A new call has 10, 200 and 1,000, low on purpose: a call just set up can’t run up more than 1,000 requests a day on your key, nor one player more than 200, until you raise them for what it costs you (422 `bad-per-minute`, `bad-per-day`, `bad-cap`). Reached, the cap answers `cap-reached` until midnight UTC. Counted before each call goes; a refused one counts against none of them.
- **paused**: `true`, and players’ calls answer `paused`; your team and testers still make it, in test mode.
- **signed**: each answer carries `call`, `player` and `at` (ms) after `status` and `body`, and `sig`, the hex HMAC-SHA256 of the answer without `sig` as JSON, keyed with the call’s key as its 64 hex characters, as a feed’s items are. The key is in the answer once, when it is made; `"rotate": true` makes a new one, shown once (422 `not-signed` for a call that isn’t signed).
- **Each PUT** sets the method, address, headers, body, inputs, pick, timeout and signing as sent (left out: their defaults). The secret, the limits and `paused` stay as they were unless sent (a new call: the defaults above, not paused), and so does the key unless rotated. `PATCH .../calls/<name>` with `{ paused, perMinute, perDay, cap }` changes only those.
- **Each call**: one request, its timeout for all of it, an answer of 256 KB at most, 2 redirects at most, each to https and the public internet. A `303`, or a `POST`’s `301` or `302`, goes on as a `GET` without its body; a `307` or `308` as it was asked. The headers go to the call’s own origin only, never after a redirect elsewhere, and a body never leaves it: a redirect that would carry one to another origin is `upstream-unreachable`.
- `GET /api/v1/agent/games/<slug>/calls` lists them, `GET .../calls/<name>` reads one, each with today’s totals, and `DELETE .../calls/<name>` takes one away with its log (the game’s `p2.calls.run` of it is `no-such-call`, 404, from then on). 200 changes an hour a player, with trophies, boards and feeds. In [the API spec](https://playertwo.plus/openapi.json) as `listCalls`, `getCall`, `putCall`, `changeCall`, `deleteCall`, `callLog` and `sdkCall`.
- **The log**: `GET .../calls/<name>/log` (`?limit=` up to 1,000, 100 when not said; `?before=` an entry’s `id` for the page after it): today’s totals (calls made, answered, failed by code, players, bytes, the mean time, asks refused for the players’ limits and for the cap, and what’s left of the cap), then each call made, newest first: `at`, `player` (the game’s id for them), `test`, the API’s `status` (null when none came), the `code` the game was answered with when it wasn’t the answer and a few words why, `ms` and `bytes`. Kept 30 days. Never what a player sent or the API answered: PlayerTwo keeps neither.

### When a call is refused

_Codes a refusal carries_

| Code | Status | What it means |
| --- | --- | --- |
| `not-on-player-two` |  | init only: no PlayerTwo around the game. |
| `signed-out` | 401 | The player isn't signed in (a demo played signed out): play on without services. |
| `too-soon` | 409 | Nothing is earned in a session's first ten seconds. |
| `unknown-trophy` | 404 | No trophy by that key, or it is retired. |
| `server-only` | 403 | Only your server gives this trophy. |
| `demo` | 403 | Trophies come with the full game. |
| `revoked` | 403 | PlayerTwo took this trophy back from this player. |
| `read-first` | 409 | Read the slot before saving over it. |
| `version` | 409 | Another device saved in between; e.version is the one there now. |
| `conflict` | 409 | A studio save another game or tab wrote in between (p2.studio.saves.set with { rev }); e.rev is the one there now. |
| `full` | 409 | Eight save slots (or 200 stats) already. |
| `too-big` | 413 | A save is up to 1 MB. |
| `out-of-range` | 422 | A score outside the board's bounds. |
| `cooldown` | 429 | Too soon after this player's last score on this board. |
| `trusted` | 403 | Only your server sends this board's scores. |
| `unknown-stat`, `bad-stat` | 422 | Test sessions only: a figure the board doesn't show, or one that isn't a number it takes. For a player it is left out. |
| `unknown-tag` | 422 | Test sessions only: a split, or a value of one, the board doesn't have. For a player it is left out. |
| `no-runs` | 409 | Test sessions only: scores.runs on a board that keeps no past runs. |
| `not-connected` | 409 | init only: a game on its own site whose developer hasn't turned on Connect. |
| `trial-over` | 402 | A free trial's time is used up: PlayerTwo's player closes the game with Buy, and what was saved carries on if they buy it. |
| `trial-paused` | 409 | A free trial's time isn't being counted (the player's page stopped checking in): PlayerTwo's player stops the game. Play on without services. |
| `unknown-feed` | 404 | feeds.get: your game has no feed by that name. |
| `no-feeds` | 409 | feeds.get in the PlayerTwo app on a computer: feeds are read in PlayerTwo's player on the web for now. |
| `offline` | 0 | PlayerTwo couldn't be reached. In a copy its owner kept in their browser and plays with no connection (Hosting, Offline copies), every call but me() and the copy of its storage answers this: play on, and try again later. |
| `guest` | 403 | A guest asked for what's for players signed in to PlayerTwo (calls.run, the store). |
| `no-such-call` | 404 | calls.run: your game has no call by that name. |
| `paused` | 409 | calls.run: its studio paused the call (it still runs in test mode). |
| `unknown-input · missing-input · bad-input` | 422 | calls.run: the data isn't the call's inputs exactly (e.field says which). |
| `too-many` | 429 | calls.run: past the player's own limit for the call (e.per: minute or day; e.retryAfter: seconds). |
| `cap-reached` | 429 | calls.run: the game reached the call's cap for the UTC day (e.until: when it opens again). |
| `busy` | 429 | calls.run: over 600 asks a minute in one session. |
| `upstream` | 502 | calls.run: the API answered a status that isn't a 2xx (e.upstream). |
| `upstream-timeout · upstream-too-big · upstream-unreachable · upstream-not-json` | 504 · 502 | calls.run: no whole answer in the call's time, an answer over 256 KB, an address it couldn't reach, or a pick of an answer that isn't JSON. |
| `secret-lost` | 503 | calls.run: the call's secret can't be opened on PlayerTwo any more; its studio sets it again. |
| `no-calls` | 409 | calls.run in a PlayerTwo app from before calls: update it. |

## The rules

### Trophies

- 1 to 100 a game. Keys are lowercase letters, numbers and dashes, up to 40; names up to 40 characters; how to earn one up to 120.
- Tiers 1 to 4 are worth 10, 25, 50 and 100 XP, and a game’s add up to 1,000 XP at most. PlayerTwo adds the completion trophy (key `complete`, 200 XP) once a game has one: it is earned by holding every other trophy that isn’t retired.
- An unlock needs a live session at least ten seconds old, and a session earns twenty a minute at most. Demos earn none.
- Every trophy is a relic, a small sculpture of cubes built from its sign: up to 16 by 16 cells you draw in the studio (or pick), sent by an agent as rows of `#` and `.` (`..#../.###./#####`). Without one, PlayerTwo picks one by its key; the completion trophy is a crown until you give it your game’s own sign. Its cubes are cut from the finish of how rare it turns out to be, from titanium for Common to pearl mended with gold for Divine.
- Once a player has earned a trophy, its key, tier, stat, target and server-only setting stay; its name, how to earn it, sign and whether it is hidden can change. It can be retired (nobody earns it from then on; those who have it keep it), never deleted.
- The first player to earn a trophy is No. 1, and every unlock keeps its number.

### XP and levels

A player’s level comes from the XP of every trophy they hold, from every game that counts, and from PlayerTwo’s own trophies. XP from level n to n+1 is 100 × n/10 rounded up: 100 a level up to 11, 200 a level up to 21, and so on.

A game’s trophies count toward levels once it is listed and 20 players have played it ten minutes or more each, or once PlayerTwo says so. Until then they are earned and shown, and their XP waits; it arrives when the game starts counting. PlayerTwo can take a game’s trophies out of levels (an XP farm, say), and take back what a cheating player earned.

### Rarity

Each trophy’s share of the game’s players (everyone who has played it, not counting tests) is worked out daily, in hundredths of a percent (`share: 425` is 4.25%), and named from PlayerTwo’s ladder: Common at 50% and over, Rare 20%, Epic 10%, Legendary 5%, Mythic 1%, and Divine under 1%. Until a game has 10 players, every trophy is New.

### Limits

_What a game, a session and a player may do_

| What | Limit |
| --- | --- |
| Trophies | 100 a game, 1,000 XP of tiers 1 to 4 |
| Unlocks | 20 a minute per session |
| Stats | 200 per player per game, 20 in one call, 120 calls a minute; whole numbers |
| Leaderboards | 20 a game; 60 scores a minute per session, and each board's own wait |
| Saves | 8 slots per player per game, 1 MB each; 60 saves a minute per session |
| Progress from before PlayerTwo | 1 MB a transfer, kept 7 days; 20 an hour from one address, 3,000 from your server; 10 codes tried in 10 minutes a session |
| Reading | 240 reads a minute per session (trophies, stats, scores, saves) |
| A game key | 1,200 requests a minute |
| Your own events (p2.track) | 200 a page load; 12 keys of data, text cut to 120 |
| Error reports | 10 a page load, each message and place once; 8 stack lines, 1 KB |
| Feeds | 3 a game; every 60 s to an hour; 10 s and 256 KB a fetch; 200 items |
| Calls with a secret | 20 a game; 1 to 30 s and 256 KB a call; each player 10 a minute and 200 a day, the game 1,000 a day, until its studio says otherwise; 600 asks a minute a session; the log kept 30 days |

## Test mode

You play your own game in test mode, and so do PlayerTwo’s admins, and so do your playtesters before it’s out (a game kept private, or set to come out on a day: you invite them in your studio, or say yes to players who ask from its page): `p2.test` is true. Once it’s out, you and your team play it for real, as any player does, as soon as it’s in your library (its shop charges you, what you earn counts); without it in your library, or while a build is out to your testers first, you’re still in test mode. Rooms, voice, saves and every call work for them on PlayerTwo’s own servers, free. A [call with a secret](https://playertwo.plus/docs/sdk#secret-calls) is made for real for them (your API is called, and it counts against the call’s limits and cap, marked `test` in its log), even while it is paused. What you earn is kept apart, unnumbered and without XP; your scores show only to you. In your studio, each game’s Testing section wipes your test unlocks, stats and scores, so you can play it again as a new player would. For automated tests with nobody signed in (a release check in headless browsers), your agent key hands out [test players](https://playertwo.plus/docs#dev-test-players): links that open the game as up to eight different players, all in test mode.

## Rooms

Multiplayer with no server of your own, for games hosted on PlayerTwo: PlayerTwo seats your players in rooms, near them, and your game's pages talk through the room. For games where cheating matters, the room runs your own code.

### Joining

```
const room = await p2.rooms.join({ mode: "duel", size: 2 });   // a match: the fullest open room near you, or a new one
const mine = await p2.rooms.create({ mode: "duel", size: 4 });  // a private room; friends join it by mine.code
const theirs = await p2.rooms.join({ code: "K7Q2PX" });
const party = await p2.rooms.party();                           // the player's party, and only them
const friends = await p2.rooms.join({ room: friendsRoomId });   // a friend's room by its id (from presence or a message)

room.id; room.code; room.mode; room.size  // its name (join({ room: room.id }) comes back to it), a private one's code, its mode and size
room.me; room.host                        // your id in it, and the host's
room.leave();                             // out of it: your seat goes to someone else
```

Rooms are for games hosted on PlayerTwo (a build you push, or your site served through PlayerTwo), with PlayerTwo rooms picked as the game’s multiplayer (the default). A match puts the player in the fullest open room of that mode and size near them (anywhere when none is near), so rooms fill before more open and players meet those nearest first; a room runs in the Cloudflare location nearest its first player. Modes are names you choose (`"duel"`, `"coop-hard"`); sizes are 1 to 64 players. Every room’s players are its game’s, signed in to PlayerTwo: `room.players` has each one’s id (the same as `p2.player.id`), handle, name, picture, critter and level, their `team` in a room with teams ([below](https://playertwo.plus/docs/sdk#rooms-teams)) and their `rating` in a scripted room.

Any room can be joined by its id, a matched one too: pass a friend’s `room.id` (put it in `p2.presence`, or send it) to `join({ room })`. If it can’t be had, the promise rejects with an error whose `code` says why, so the game can fall back to an ordinary match:

```
const room = await p2.rooms.join({ room: friend.room }).catch((e) => {
  if (["no-such-room", "full", "not-open", "other-build", "not-in-party"].includes(e.code)) return p2.rooms.join({ mode: "casual", size: 4 });
  throw e;
});
```

`no-such-room`: it closed (or never was). `full`: every seat is taken. `not-open`: its code closed it to matching (`room.open(false)`: a match under way takes no one new; a player who had a seat in it still comes back). `other-build`: it is for another version of the game, its room code or `net` not the page’s (reload, or match). `not-in-party`: a party’s own room. `bad-room`: that isn’t one of this game’s rooms. A guest (in a card on X, or on PlayerTwo in Instagram’s browser) joins by id like anyone else. To look on without a seat, `watch({ room })` (below) works on a closed match too. The full list is under [limits](https://playertwo.plus/docs/sdk#rooms-limits).

### Bots that fill a match

```
// a match that isn't full after 20 s starts with bots in its empty seats
const room = await p2.rooms.join({ mode: "duel", size: 4, bots: { after: 20, replace: true } });
room.botsAt                                   // when they come (the room's clock, ms), for a countdown; null once they did
room.on("join", (p) => p.bot ? spawnBot(p) : spawnPlayer(p));   // p.bot: true, p.name "Moss", p.face its creature
room.on("join", (p) => p.took && handOver(p.took, p.id));        // a player who came later took a bot's seat
```

room.js

```
export function onJoin(room, p) { if (p.bot) room.data.bots[p.id] = { x: 0, y: 0 }; }
export function onTick(room, dt) {
  for (const p of room.players) if (p.bot) {
    const b = think(room, p.id, dt);                       // your own AI
    room.move(p.id, { x: b.x, y: b.y });                   // drawn on every page as a player's room.sync
  }
}
// room.fill(2): two bots now (a "Play now" with what's here); room.kick(id) lets one go
```

A room without code: the host's page drives them

```
const bots = {};
room.on("join", (p) => { if (p.bot) bots[p.id] = { obj: makeAvatar(p), sync: null }; });
// each frame, on the host's page (room.isHost()), for each bot:
b.sync ??= room.sync(b.obj, { as: id });   // its moves go as the bot's; the others draw it as a player
moveByAI(b.obj); b.sync.step();
room.send("shot", { at: target }, { as: id });  // a message from the bot
room.fill();                                   // every empty seat to a bot now
```

Small games rarely have enough players online at once, and a match that waits too long loses the one who came. `bots: { after }` (rooms r31, from 2026-12-07) says how many seconds (3 to 600) a match may wait: once it has waited that long with a player in it and isn’t full, every empty seat (each team’s, in turn, so the teams stay even) goes to a bot. Each bot is in `room.players` as a player is, with `bot: true`, `kind: "bot"`, an id `bot-1`, `bot-2` (no player’s id looks like that), a handle like `bot-moss` (a player’s never has a dash), a name, a creature of its own (`face`, drawn as a player’s is), the players’ mean level and, in a scripted room, their mean rating; every page hears its `"join"`, and your `room.js` its `onJoin`.

- **Who drives them.** In a scripted room your `room.js` does: `room.move(id, values)` moves a bot as a page’s `room.sync` moves its player (by the field names your pages’ `room.sync` uses, those it doesn’t name staying as they were, or a list in their order; false when it came by name and no page has moved yet), and `room.past` looks back on it as on a player. A bot sends no messages and no inputs: in an input-run room your `onTick` runs your bots’ steps itself. `room.move` throws for a player who isn’t a bot (`room.correct` moves those). In a room without code the page that leads it, its host (`room.isHost()`), drives them: `room.sync(target, { as: botId })` sends that object’s moves as the bot’s (that sync draws no one) and `room.send(type, data, { as: botId })` a message from the bot. The host’s page never hears its own bots’ moves or messages back. Bots never host: when the host leaves, the next player in leads, hears `"host"`, and from then on drives them (its own `room.sync` stops drawing them by itself, so your AI can take over from where they are). Anyone else who tries is refused: `"error"` with `not-lead`, `not-a-bot`, or `no-bots-here` in a scripted room (whose code drives them). The host’s bot traffic has a rate of its own, its own rate times the number of bots (up to 16 times).
- **Once, and only with someone there.** Bots come once, after the wait: a seat a player leaves later stays empty (call `room.fill()` again if you want it filled). They wait for a player to be in the room (one whose page has dropped, their seat kept for them a while, doesn’t count): a match whose first player left before the wait was over starts the wait again for the next one, and one whose only player dropped seats them as soon as a player is back. The first seat that asks sets the wait; `room.botsAt` says when it ends, for a countdown (“Bots join in 12 s”), and is null once they came. `room.fill(n)` seats them now, `n` at most (every empty seat when left out): your `room.js`, or the host’s page in a room without code. It works in a room that didn’t ask for `bots` too (a “Start now” button), in matches and rooms made with `create`.
- **A player who comes later.** With `replace: true` a player who comes later takes a bot’s seat (one on their team when there is one): the bot leaves first (`"leave"` and `onLeave` with why `"replaced"`), then the player joins with `took`, the bot’s id, so your game can hand them its place, its score or its side; the player’s own page has it in its `"join"` for the others, and your code in `onJoin`. Without it a room its bots fill is full to the lobby, which matches no one else into it; by its id it refuses with `full`. A party member whose seat the lobby held (`together`, below) always takes a bot’s seat, so a party that comes in a few seconds apart is never split by bots.
- **Teams, parties and skill.** Bots fill each team’s own empty seats, the emptiest team first. With `together`, a party’s seats held for its members who haven’t come yet can go to bots when the wait ends; each member takes one back as they arrive. A party’s own room (`p2.rooms.party()`), a world and watching have no bots: `bots` with `party`, `world` or `watch` is refused (`bad-ask`). Matching by `skill` goes by the players’ ratings alone: bots don’t count in a room’s rating, so a room is matched by the people in it.
- **What bots never count for.** Ratings: `room.result` leaves them out (the players between them keep their order, so a 1-player match with three bots moves no rating). Trusted scores, server trophies and saves: `room.score`, `room.trophy` and `room.save` do nothing for a bot and say `false`, so your code can call them for every player. “Played with recently”, and PlayerTwo’s own counts of who a player met: never. A bot is no one to the lobby (`p2.rooms.live()` rows count only people as `players`, and say `bots` apart), never keeps a room open (a room of bots alone closes a minute after its last player has gone), never holds a replay’s list of players, and isn’t the “someone” the `alone` event waits for.
- **What bots don’t do.** No AI comes with them: they stand where they are until your code or the host’s page moves them. They have no page, ping, voice, fast lane or saved data, and send nothing by themselves. They come only in rooms opened on rooms r31 or later (every new room is); a room opened before keeps playing without them.
- **On localhost.** The stand-in does the same in your browser’s tabs: the oldest tab seats the bots once the wait is over (or on `room.fill()`), every tab sees them, and a tab opened later takes a bot’s seat (the bot leaves, `"replaced"`; the stand-in doesn’t say `took`). With a `room.js`, the tab that runs it drives them by `room.move`.

### Teams and parties

```
const room = await p2.rooms.join({ mode: "ranked-3v3", size: 6, teams: 2, together: true, skill: true });
room.teams                                  // 2
room.players.filter((p) => p.team === me.team)  // your side: team is 1 or 2
room.on("team", (id, team) => moveToSide(id, team));
```

room.js

```
export function onJoin(room, player) { spawnOnSide(player.id, player.team); }
// room.team(id, 2) moves a player to team 2; every page hears "team"
```

`teams` splits a match’s size evenly (2 to 16 teams; 6 seats in 2 teams is 3v3), and is part of what a match is, as its mode and size are. Each player is put on a team as they are seated, and `team` is on each of `room.players` and on the players your `room.js` sees; a player on their own goes on the team with the most seats free, and one who joins by the room’s id on the one with the fewest players. Your code can move anyone with `room.team(id, n)`.

`together: true` matches the player’s whole PlayerTwo party: the first member to ask finds a match with a team that has a seat for every member, the other members’ seats are held there on that team for 30 seconds, and each member who then asks with `together` (the same mode, size and teams) gets theirs, beside the rest. Players on their own fill the other team. Without `teams`, the party is simply in one match together. With `skill`, the party is matched on its members’ mean rating. It rejects with `no-party` when the player isn’t in one, and `party-too-big` when the party has more members than a team has seats. Each member’s page asks for itself: tell the party when to look (a message in the party, or each starts when its leader does), since a member who asks after the 30 seconds is matched as a party again, beside any members already in. `p2.rooms.party()` is still the party’s own private room.

### Messages and state

```
room.send("move", { x: 3, y: 1 });               // to everyone else
room.send("whisper", "gg", { to: otherId });       // to one (or a list)
room.on("message:move", (move, from) => apply(from, move));

room.set("score:" + room.me, 120);                // the shared state, a key at a time
room.on("state", (key, value, by) => redraw(key, value));
room.get("round")                                   // what the room has now
room.state; room.owners                             // all of it, and whose each key is

if (room.isHost()) startRound();                   // the host: whoever has been here longest
const ms = await room.ping();                       // there and back
room.now()                                          // the room's clock, the same for everyone in it
room.stats()                                        // { ping, jitter, lane, up, down, peers, lanePing, stalls, stall }: for a connection meter
```

`stalls` and `stall` (from 2026-11-21) are how many times in the last 30 seconds a steady stream from the room (its messages under 120 ms apart) was held up for over 400 ms while the page itself was free, and the longest in ms: on a socket that is TCP resending what a bad line lost, the stutter a player feels. A busy page or a hidden tab isn’t counted. PlayerTwo’s Player shows the same in the game’s top right corner while the game is in play (from its `p2.gameplay.start()` to `stop()`, never over a menu or a lobby; a game that doesn’t call them gets no warning), as Apex’s icons do: “High ping” from 160 ms, “Unstable connection” after two stalls in 30 seconds or one of a second, gone 8 seconds after the line is good again. It never takes a click; your game needn’t show its own.

Messages are relayed as they are sent and never kept; what a scripted room’s code sends a page at once arrives as one packet. A connection that goes quiet is noticed within about 8 seconds (a ping every 2 seconds, answered by the network without waking the room) and your seat is got back by itself (`reconnecting`, `reconnected`). PlayerTwo’s player shows the ping beside its Close button while a game is in a room (the round trip to the other players by the fast lane when it’s up, else to the room; green under 80 ms, amber under 160, red above). `room.stats()` says the ping to the room and its jitter, measured all the while, which way messages are going, the bytes a second each way, and, once the fast lane is up, the round trip to each other player over it (`peers`, by player id: `{ ping, jitter }`, measured every 2 seconds; `lanePing`, the worst of them, or `null`). For a game whose moves go by the fast lane, `peers` is the delay players actually feel; `ping` is to the room, which carries everything else. The shared state is kept by the room: a player who joins late, or comes back, gets all of it. A key belongs to the player who first wrote it, and the host may write any key; a leaving player’s keys become the host’s. A write to someone else’s key is undone and refused (`error` with code `not-yours`). Your rules run in your game: on the host’s page, or on every page.

### Smooth movement

```
const sync = room.sync(me.mesh);                    // a THREE.Object3D: position.x, .y, .z and rotation.y
sync.on("join", (id) => sync.bind(id, makeAvatar()));  // another player's first update: bind their object
sync.on("leave", (id) => removeAvatar(id));
// in your render loop:
sync.step();                                        // sends yours, and moves everyone else's
```

Your object’s fields go out 30 times a second while they change (15 in a match of more than 16 players, and once a second while they don’t), stamped with the room’s clock, as bytes rather than text where they go through the room: a move of four values is 18 bytes instead of about 70, and each player in an update about two fifths of its JSON, every value to a thousandth. Your game’s own messages and the shared state go as bytes too: a message is about a third of its JSON (who it is from in a byte or two, not their id), a list of objects with the same keys about half, and a message may carry bytes of its own (an `ArrayBuffer` or a typed array) as they are. Every other player’s object is drawn a moment in the past, on a smooth curve through their updates that never overshoots, so it glides instead of jumping; if an update is late it carries on a little the way it was going. That moment is each player’s own, measured as you play: as late as their updates come and the time between two, so a player nearby is drawn about 60 to 90 ms behind and one across the world as far as it takes to stay smooth, eased as it changes. A player who stood still and moves again starts when they started, not before. Options: `{ fields, rate, delay, angles, snap, near }`: `fields` are paths on the object (`["x", "y"]` for a 2D sprite), `delay` fixes the moment in ms for everyone, `angles` turn the short way round, a jump longer than `snap` is a teleport, and `near` is how far this page sees (below). `sync.values(id)` gives a player’s smoothed values without moving anything, and `sync.delay(id)` how far behind they are drawn.

### The fast lane

```
room.send("aim", { x, y }, { fast: true });   // lossy and quick: the next update replaces a lost one
```

Fast messages and `room.sync` go player to player over a WebRTC data channel through Cloudflare’s Realtime network, close to every player, unordered and never resent, so one lost packet never holds up the next. Use it for what the next update replaces (where a player is, where they aim), and plain messages for what must arrive (a hit, a score). It is set up by itself the first time you use it, in rooms of up to 16 players; until every other player has one, in a scripted room and in a bigger room, fast messages go the ordinary way.

The ordinary way is a WebSocket, where one lost packet holds up everything after it until it is sent again (a browser can’t send UDP to a server). So where moves go through the room, `room.sync` opens a second socket by itself and sends its moves by the two in turn, and the room sends its updates the same way: a lost packet holds up only half of them. On a connection losing a packet every second and a half, the time the latest move was over 100 ms old fell from 13% to 2.5%.

A fast message that can’t go player to player (in a scripted room, where it goes to your code, or a room over 16) goes by the same two sockets in turn, numbered: one held up on one socket doesn’t hold up the next on the other, and an older one of its type that arrives after a newer one is dropped, so your code only ever hears the newest. For a player’s controls, use [input-run rooms](https://playertwo.plus/docs/sdk#rooms-inputs): each input goes by both sockets with the two before it again, and none is ever dropped. Cloudflare’s Realtime network carries data channels only between browsers, not to a room’s server (checked 2026-11-06), so the room’s own lane is these two sockets.

### Scripted rooms

room.js, at your build's root

```
export const tickRate = 20;                        // ticks a second (1 to 60)

export function onCreate(room) { room.state.set("round", 1); }
export function onStart(room) {}                     // each time the code starts (after onCreate the first time)
export function onJoin(room, player) { room.send("welcome", { id: player.id }); }
export function onMessage(room, player, type, data) {
  if (type === "shoot" && canHit(room, player, data)) room.send("hit", { by: player.id, on: data.target });
}
export function onSync(room, player, values) {        // optional: check movement; false drops it
  return tooFast(room, player, values) ? false : values;
}
export function onTick(room, dt) { stepTheWorld(room, dt); }
export function onLeave(room, player, why) {}
```

Put a `room.js` (one ES module, bundled, up to 1 MB) at the root of the build you push, and every room of that build runs it on PlayerTwo’s servers: in a sandbox of your build’s own with no network, 250 ms of CPU a call (past it the call throws and the room closes for everyone in it; a call over 60 ms is told to your studio’s Rooms panel as a slow call, since every call holds the whole room while it runs: keep ticks well under it, and split heavy setup across calls). A slow call is a warning only: nothing is stopped until one call uses 250 ms of CPU, or doesn’t answer in 2 s. What it costs is time: the room’s next calls (ticks, messages) wait behind it, so a tick of a 60 Hz room behind a 64 ms call runs about four ticks late, and the time is the call’s whole round trip from the room, not only your code’s CPU (rooms of your build on one machine share one sandbox, so a quiet room’s call can wait behind a busy room’s tick). From rooms r30, a call that first had to start your code again (its sandbox let go while the room sat idle, below) counts only its own time, not the start. Each room has its own `room`, `room.data` and `room.store`, but rooms of your build that run on the same machine share your module’s own variables (what you declare at its top level): keep what is one room’s in `room.data`, or in a `Map` by `room.id` (the same id its pages have). Never keep `room`, `room.store` or anything holding them at the top level, even as a cache: used from another room (or the same world after it moved or took a new build) it throws _“Cannot perform I/O on behalf of a different Durable Object”_. Take them from the room each hook is handed, every call. If the sandbox your code runs in is let go under a running room (Cloudflare can put one down while it sits idle), the room starts your code again before its next call: `onStart` runs (never `onCreate`), with `room.data` as last kept (every 2 s at most, so its last moments of changes can be gone) and your module’s variables and `room.objects` empty, then the call is made. Your `console.log`, `console.warn` and `console.error` lines, said while a hook runs, are kept as `room.log()`’s are (the last 20 a call); one said after an `await` isn’t, so use `room.log()` there. What your code throws comes to your studio’s Rooms panel. In a scripted room your pages’ messages go to your code, not to each other, and only your code writes the shared state, so a player can’t fake a hit or a score. `room` has `id`, `players`, `player(id)`, `send(type, data, { to })`, `state.get` and `state.set`, `kick(id, why)`, `close(why)`, `between()`, `past(id, at)` and `objects` (below), `data` (yours to keep things in, kept with the room), `store` (a key-value store for what doesn’t fit in `data`, read and written at once: `store.get`, `store.set`, `store.delete` and `store.keys(prefix, limit)`; a world’s is kept for good, through every new build), `save(id, data)` (what you keep of a player, below), `now()` and `log()`. Each of `room.players` has the player’s `id`, `handle`, `name`, `level`, `saved`, `rating`, `team`, and `ping` and `jitter`, their round trip as the room measures it ([below](https://playertwo.plus/docs/sdk#rooms-network)). `room.scripted` is true in your pages. Code for your worlds alone goes in a `world.js` ([below](https://playertwo.plus/docs/sdk#rooms-world-code)). Bundled from TypeScript, `defineRoom` from `playertwo-sdk/room` types every hook at once; plain JavaScript gets the same types with `// @ts-check` and the package’s `Room` and `Player`.

**What each player owns of your store** ([In-game purchases](https://playertwo.plus/docs/sdk#purchases)): in a game that sells (an in-game product, or charges), every player your code sees has `player.owned`, `{ products, counts, refs }` (the keys of the products they own, a consumable’s count by key, the refs of the charges they paid), read from PlayerTwo as they take their seat, so a check costs no call. `room.owns(player.id, "ember-cloak")` says whether they own a product by its key or paid a charge with that ref, to refuse a look they don’t own; `room.owned(id)` gives it all. When they buy while in the room (`p2.store.buy` or `p2.store.pay` on their page), their page tells the room, which reads it again from PlayerTwo (never the page’s word) and calls `onOwned(room, player, owned)`. Something they bought elsewhere meanwhile (another device) is in it from their next seat. `null` when your game sells nothing, or PlayerTwo couldn’t be read in 3 seconds; always `null` in the localhost stand-in. Rooms opened from November 27, 2026 (rooms r29).

Refuse a look they don't own

```
export function onMessage(room, player, type, data) {
  if (type === "wear" && !room.owns(player.id, data.skin)) return room.send("refused", { skin: data.skin }, { to: player.id });
  if (type === "wear") room.state.set("look:" + player.id, data.skin);
}
export function onOwned(room, player, owned) { room.send("owned", owned, { to: player.id }); }
```

`room.save(player.id, data)` keeps what your game knows of a player on PlayerTwo’s servers, for good (up to 64 KB: their level, their gear, where they were): it comes back as `player.saved` when they join any of your game’s rooms or worlds, on any device. Players can’t write it; only your code can. One player in two rooms at once (two tabs, two devices) is two saves on top of each other: [below](https://playertwo.plus/docs/sdk#rooms-saves), `room.save(id, data, { rev })` keeps a save only when no other room saved them since.

Hits judged as the shooter saw them

```
// the page
room.send("shoot", { at: sync.seen(targetId), target: targetId, aim });
// room.js
export function onMessage(room, player, type, data) {
  const where = room.past(data.target, data.at);     // the target where the shooter saw them
  if (type === "shoot" && where && hits(data.aim, where)) room.send("hit", { by: player.id, on: data.target });
}
```

Each page draws the others a moment in the past, so a shot that hits on the shooter’s screen can miss where the target is now. `sync.seen(id)` on the page is the room’s time that player is drawn at; `room.past(id, at)` in your code is where they were then (by field name, from their moves of the last second), so you judge the hit as the shooter saw it, the way shooters do it on their own servers.

**How far back.** From rooms r28 (2026-11-21), `room.past` never goes more than `rewindMax` ms before now: an older `at` counts as that. What a page saw is about its round trip and its smoothing old, so the default, 350 ms, makes up for lag to about a 250 ms round trip (Overwatch’s line, with our ~100 ms of smoothing): past it, a player on a slow line aims a little ahead, as in those games, and their lag is no shield, and a page can’t claim it saw a player where they were a second ago. Set your own with `export const rewindMax = 140;` in `room.js` (50 to 1000; Valorant uses 140). Rooms on r27 and older, and worlds until the worlds’ Worker is next deployed, look back the full second.

A room opens near its first player, so when your code decides hits, the player nearest it has the edge. Every room now moves itself ([below](https://playertwo.plus/docs/sdk#rooms-where)); call `room.between()` as a match starts to have it look at once rather than when every page has reported: when its players are far apart (Bangkok and Toronto, say), the room is opened again in the region nearest the furthest of them and every page moves there by itself in about a second (“reconnecting”, “reconnected”, then “moved”). Your code starts again there as after a restart, with `room.data` and the shared state: `onCreate` doesn’t run again, and what lives only in your module’s own variables doesn’t come along. Players near each other stay where they are. With one player in the room (from rooms r30), `room.between()` moves it toward them when it is far from them (a lone player left in a room another player opened, say); by itself a room moves only between two or more, since a move is a reconnect: call it when that doesn’t hurt, between points or in a menu. The room it opens measures every player’s round trip there (`player.ping`) and goes back where it was, once, when the furthest of them isn’t at least 10 ms faster than before; after that it doesn’t move by itself again. To choose yourself, name a region: `room.between({ region: "apac" })` (not checked or undone). `room.where` says where your room is: `colo`, the Cloudflare data centre it runs in (`"FRA"`, `"SIN"`; `null` for its first moment), `region`, the one it was opened in (`null`: near its first player), and `moved`, its last move: `{ from, at, before, back }`, where it came from, when, the worst round trip there in ms, and whether this was a move back.

The file is private: PlayerTwo takes it out of your build as the build goes live and never serves it to players. Each build’s code is its own sandbox, so a new build’s code starts with new rooms and never touches the rooms of the one before; what your code throws shows in your studio. On localhost a page that serves `/room.js` gets a scripted room too: the first tab runs it, and when that tab closes the next one carries on with its `room.data` (one that can’t be copied between tabs, with functions in it, starts again).

### Saves two rooms make

room.js: keep a save only if no other room saved the player since

```
export function onMessage(room, player, type, data) {
  if (type !== "loot") return;
  const kept = { ...player.saved, coins: (player.saved?.coins ?? 0) + data.coins };
  room.save(player.id, kept, { rev: player.savedRev });   // false: not their rev here (a refusal heard already)
}
export function onStale(room, player, tried) {             // another room saved them first
  room.log("kept now:", player.saved, "rev", player.savedRev, "we wanted:", tried);
  room.save(player.id, merge(player.saved, tried), { rev: player.savedRev });
}
```

A player can be in two of your rooms at once: two tabs, a phone and a computer, a world and a match. Each room’s code saves what it knows of them, and the last save wins, so coins earned in one room can be undone by an older save from the other. From rooms r33 (2026-12-14), each player has `player.savedRev`: the rev of what is kept of them, one more at every save from any of your rooms (0 when nothing is kept yet). Give it back as `room.save(player.id, data, { rev: player.savedRev })` and the save is kept only while it is still their rev:

- **Refused at once** (`room.save` answers `false`) when the rev you give isn’t their `player.savedRev` in this room: a refusal heard already, or a rev kept from before.
- **Refused on PlayerTwo’s servers** when another room saved them since: the save is checked and kept in one step, so two rooms never both pass on the same rev. Your code is told with `onStale(room, player, tried)`: `player.saved` and `player.savedRev` are what is kept now, `tried` what you wanted kept. Merge, and save again with the new rev. Saves with a rev your code made after the refused one, before it heard, are let go too (they were made on top of it). Without `onStale` the refusal shows in your studio’s room errors.
- **Kept**: `player.savedRev` is one more, at once, so the next save gives that. A save without a rev is kept as ever, and still moves the rev, so a room that doesn’t check (an older build’s, an older runtime’s) still refuses the next checked save of a room that does.
- **Read each time they take a seat.** From r33, `player.saved` and `player.savedRev` are read again whenever a player takes their seat in a room: joining, a page coming back after a drop, a second page taking over. Before, a page back kept the room’s copy from when it first came, and could save on top of a newer one.
- **A player who left.** A save with a rev for a player no longer in the room is checked all the same; a refusal then shows in your room errors only (there is no player to hand to `onStale`).
- **A rev is a whole number**, 0 or more, or `null` (no check). Anything else throws.
- **Worlds.** The worlds run their own copy of the rooms’ code, deployed apart. Until it is deployed again with r33, a world’s `player.savedRev` is `undefined` and a save there ignores `{ rev }`: it is kept unchecked, the last one winning, as before. Check `typeof player.savedRev === "number"` before you count on a check.
- **Until PlayerTwo’s records keep revs.** A game’s saves are kept by one service its rooms and worlds share, which starts keeping revs when it is next deployed. Until then `player.savedRev` is `null` in r33 rooms, saves without a rev are kept as before, and a save with a number for a rev throws, since it couldn’t be checked (never kept unchecked). Write `{ rev: player.savedRev }` and your code works either way: a `null` rev is no check.
- On localhost the stand-in keeps each player’s rev in the tab that runs your code: there is only that one room, so only your code’s own older rev is refused, and `onStale` never runs.

### Outside data in a room

Room code has no network, so a room hears of the outside world from its pages: each page reads a [feed](https://playertwo.plus/docs/sdk#feeds) with `p2.feeds.get` and relays its items to the room (a message is up to 16 KB: one item a message, or a few), and the room checks each with the feed’s key before it uses it. With the key in your `room.js` (which PlayerTwo never serves to players), a page can only pass on what PlayerTwo fetched: one it made up, or changed on the way, doesn’t check out. Every page relays the same items, so keep each one’s id and use it once. A world asleep while it was empty hears what it missed from the first page to come back, and judges how old each item is by its own fields (a post’s time).

room.js

```
import { checkFeedItem } from "playertwo-sdk/room";   // or paste the helper below
const FEED_KEY = "9f1c...";  // the key PUT .../feeds/x-posts answered: 64 hex characters, as they are

export function onMessage(room, player, type, data) {
  if (type !== "x-post" || !data) return;
  const { item, sig } = data;
  if (!checkFeedItem(FEED_KEY, item, sig)) return;  // made up, or changed on the way
  const seen = (room.data.seen ??= {});
  if (seen[item.id]) return;                         // every page relays the same posts: once each
  seen[item.id] = room.now();
  boost(room, item);
}
```

A [call with a secret](https://playertwo.plus/docs/sdk#secret-calls) reaches a room the same way: a page makes it and relays the answer. A signed call’s answer is checked as a feed’s item is, the answer without its `sig` being the item, and it says who it was made for and when, so the room can take it only from that player, and only fresh:

room.js

```
const CALL_KEY = "4be0...";  // the key PUT .../calls/judge answered

export function onMessage(room, player, type, data) {
  if (type !== "verdict" || !data) return;
  const { sig, ...answer } = data;                    // { status, body, call, player, at }, as p2.calls.run gave it
  if (!checkFeedItem(CALL_KEY, answer, sig)) return;  // made up, or changed on the way
  if (answer.call !== "judge" || answer.player !== player.id || Date.now() - answer.at > 60_000) return;
  award(room, player, answer.body);
}
```

`checkFeedItem(key, item, sig)` is HMAC-SHA256 in plain JavaScript, so it answers at once in any hook. Don’t count on WebCrypto in room code: where `crypto.subtle` is there at all it is asynchronous, and a hook that waits on it holds the room. Not bundling? The same check, to paste:

room.js

```
const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
const rot = (x, n) => (x >>> n) | (x << (32 - n));
function sha256(m) {
  const n = ((m.length + 9 + 63) >> 6) << 6, b = new Uint8Array(n), w = new Uint32Array(64);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  b.set(m); b[m.length] = 0x80;
  for (let i = 0, bits = m.length * 8; i < 4; i++) b[n - 1 - i] = (bits >>> (8 * i)) & 0xff;
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) w[i] = (w[i - 16] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
    let [a, c, d, e, f, g, k, l] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (l + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & k)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      l = k; k = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += c; h[2] += d; h[3] += e; h[4] += f; h[5] += g; h[6] += k; h[7] += l;
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) out[4 * i + j] = h[i] >>> (24 - 8 * j);
  return out;
}
function checkFeedItem(key, item, sig) {  // the feed's key as text; true if sig is item's
  const enc = new TextEncoder(), m = enc.encode(JSON.stringify(item));
  let k = enc.encode(key); if (k.length > 64) k = sha256(k);
  const inner = new Uint8Array(64 + m.length), outer = new Uint8Array(96);
  for (let i = 0; i < 64; i++) { inner[i] = (k[i] || 0) ^ 0x36; outer[i] = (k[i] || 0) ^ 0x5c; }
  inner.set(m, 64); outer.set(sha256(inner), 64);
  const want = Array.from(sha256(outer), (x) => x.toString(16).padStart(2, "0")).join("");
  return typeof sig === "string" && sig.length === 64 && want === sig;
}
```

### Corrections

room.js

```
export function onSync(room, player, values) {
  if (values.x > 100) return { ...values, x: 100 };     // a wall: corrected
  return values;
}
export function onMessage(room, player, type, data) {
  if (type === "hit") room.correct(data.target, { x: room.past(data.target).x + 5 });  // knocked back
}
```

your page

```
sync.on("fix", (values, { by }) => { player.velocity.x = 0; });  // put right: reset your own speed here
```

When your code corrects a move, or moves a player itself with `room.correct(id, values)`, their page is put right the way Unreal puts a character right: as of the move your code corrected, with everything the player has done since played on top. So what shows is only how far off they were (a knock-back of 5 moves them 5), not a jump back by the distance they covered while the correction was on its way. The moves a player makes before their page hears of it are moved by it too, by your code, so your code, the player and everyone watching see them in the same place, and never going back. Pushed 5 along while moving, with 200 ms of lag: the page moved 5.00, and the other player saw them go straight on; put where the room says instead (`{ fix: "snap" }`, as before), the page moved 4.49 and the other player saw them go back 3.5 first. `sync.on("fix", (values, { at, by }))` says what changed; if your game keeps its own copy of the player’s position, copy `values` into it there.

### Input-run rooms

room.js

```
export const tickRate = 60;
import { step } from "./fight.js";                      // your game's own step, the same file your page runs
export function onJoin(room, player) { (room.data.fighters ??= {})[player.id] = { x: 0, y: 0, hp: 100 }; }
export function onTick(room, dt, inputs) {               // one input of each player's a step, in order
  for (const p of room.players) {
    const f = room.data.fighters[p.id];
    step(f, inputs[p.id] ?? null, dt);                   // none: theirs didn't come in time
    room.confirm(p.id, f);                               // their state now, for their page
    room.objects.set(p.id, { x: f.x, y: f.y });          // where everyone else draws them
  }
}
```

your page

```
const me = room.inputs({ state: { x: 0, y: 0, hp: 100 }, input: readPad, step, smooth: 100 });
// each frame:
me.update();                                             // this tick's input read, sent, and run here at once
draw(me.view());                                         // you, with no wait; everyone else by room.objects
```

For a fight, or anything a player mustn’t be able to fake, run the room on its players’ inputs, as Unreal and Overwatch do: each page sends only what its player pressed, a tick at a time, and your code runs one of each player’s inputs a step, so where everyone is and who hit whom is your code’s alone. The page runs the same step on its own inputs at once, so its player moves with no wait however far the room is; `room.confirm` says back what your code has, and when that isn’t what the page had after that input, the page starts again from your code’s state and runs its inputs since (`"fix"`), so a correction shows only as the difference, eased off over `smooth` ms. A room holds two of a player’s inputs before it starts on them, so a late packet doesn’t leave it a step without one; it says how many waited, and a page that is ahead ticks slower until the wait is gone (the longer the wait, the faster it goes: a slow start or a stall is made up in a second or two). Inputs go by two sockets, each with the two before it again, so one held up on one comes by the other, and a lost packet holds up only half of them. A missing input is never waited for: when its step comes the next one runs, and the missing one, if it arrives after, is dropped. The steps keep to real time: a stall is made up, up to four steps at once. With 200 ms of lag, a page’s inputs ran at once, the room agreed with all of them and none was played again.

### Moving objects

room.js

```
export const tickRate = 30;
export function onStart(room) { room.data.orcs ??= [{ x: 0, z: 0 }]; }
export function onTick(room, dt) {
  room.data.orcs.forEach((o, i) => {
    o.x += dt;                                                    // your server moves them
    room.objects.set("orc:" + i, { x: o.x, y: 0, z: o.z, ry: o.x }); // every page draws them
  });
}
// room.objects.delete("orc:3") ends one; room.objects.get(key), room.objects.keys()
```

your page

```
const orcs = room.objects();                          // on a three.js object, x, y, z and ry go to its position and rotation
orcs.on("add", (key, values) => orcs.bind(key, makeOrc()));
orcs.on("remove", (key) => removeOrc(key));
// in your render loop:
orcs.step();
```

What your server moves (enemies, projectiles, a lift) goes to every page as players’ moves do, and each page draws it smoothly, as late as its updates need, on the same curve. Your code sets each by a key with its values by name; only what changed is sent, and in a room of more than 16 players each page gets those within its `near` every tick and the rest once a second. A page that comes in gets them all with its welcome. `map` puts each value on a path of your object; on a three.js object `x`, `y`, `z`, `qx` to `qw` and `rx` to `rz` go to its position, quaternion and rotation by themselves (anything else: the name itself). `ry`, `yaw`, `angle` and `rotation.*` turn the short way round, and a quaternion turns the short way at an even pace. `objects.seen(key)` with `room.past(key, at)` judges a hit on one as the shooter saw it. Objects live with your code, as its module’s variables do: `onStart` runs each time it starts (after an update, a restart, or `between()`), the place to set them again from `room.data`. Up to 1,000 a room, 32 names for their values.

### Compiled engines

room/room.js

```
// node p2.mjs wasm node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs room/   (writes rapier.js and rapier0.wasm)
import RAPIER from "./rapier.js";

export const tickRate = 60;
const worlds = new Map();                    // one physics world a room, by room.id (rooms share the module)
async function ready(room) {
  let w = worlds.get(room.id);
  if (!w) {
    await RAPIER.init();
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    w = { world, crates: [0, 1, 2].map((i) => world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(i * 2, 5, 0))) };
    worlds.set(room.id, w);                  // after a restart it starts again
  }
  return w;
}
export async function onCreate(room) { await ready(room); }
export async function onTick(room, dt) {
  const { world, crates } = await ready(room);
  world.step();
  crates.forEach((body, i) => room.objects.set("crate:" + i, body));  // a body as it is: every page draws it
}
export function onLeave(room) { if (!room.players.length) worlds.delete(room.id); }
```

A physics engine compiled to WebAssembly (Rapier, Box2D, Jolt) runs in your room as it does in the browser. Put your room’s code in a `room/` folder at your build’s root instead of one `room.js`: `room/room.js` is where it starts, and it imports the rest by name, other modules and `.wasm` files (up to 10 MB all told; the folder is taken out of your build and never served, as `room.js` is). Hooks may be async. A `.wasm` file comes in as a compiled `WebAssembly.Module` (`import engine from "./engine.wasm"`) for your code to instantiate: rooms compile no WebAssembly from bytes as they run, so a package that carries its WebAssembly inside it as text, as Rapier’s `-compat` packages do, goes through `node p2.mjs wasm` first, which writes it into your folder with its `.wasm` beside it. Stepping a world of 200 bodies takes a fraction of a millisecond; each call (a tick, a message) has 250 ms. `room.objects.set(key, body)` takes a body as it is (Rapier’s, or anything with a position and a quaternion, as cannon-es’s and three.js’s have): its `x`, `y`, `z` and quaternion `qx` to `qw` (Rapier 2D: `x`, `y` and `angle`), drawn smoothly on every page, so you can set every body every tick: one that hasn’t moved (asleep) is sent once more, then not until it moves. Each room’s code runs on one thread (Cloudflare gives each room one); a world spreads its players over areas, each a room of its own. On localhost the stand-in runs plain JavaScript rooms only (a physics engine in plain JavaScript, cannon-es say, runs there too).

### Matching by skill

room.js

```
room.result([winner.id, [second.id, third.id], last.id]);   // places, best first (level ones together)
room.open(false);                                            // a match under way: no one new
room.open(true);                                             // a player left: fill their place (backfill)
```

your page

```
const room = await p2.rooms.join({ mode: "ranked", size: 4, skill: true });
```

Your code says how a match ended and every player’s rating moves by it (Elo, every two players compared by their places; a new player’s moves faster), kept with the game for good, as `player.rating` in your code and `rating` on each of `room.players`. Ratings are kept by mode: a player’s `"ranked-1v1"` rating and their `"ranked-3v3"` one are apart, and the room’s mode is the one `room.result` moves and `skill` matches by. A player’s first rated match in a mode starts from the rating they had in the game before (1500 if none), counted as new, so it finds its level in a few matches. In a team match, give the places by team: `room.result([winners, losers])`, each a list of ids. With `{ skill: true }` a player is seated in the room whose players are rated nearest them, near them first, and in one a world apart in skill only when there is no other. `room.open(false)` keeps a match under way out of matching (and refuses a seat by its id, `not-open`); `room.open(true)` lets it fill its empty places first.

### How a room was made

room.js

```
export function onTick(room, dt) {
  if (!matchOver()) return;
  room.result(places);                              // rated only when room.made is "match"
  if (room.made !== "match" || room.mode !== "ranked-1v1" || room.size !== 2) return;
  for (const p of winners) room.score(p.id, "ranked-1v1", p.rating);   // a ranked board, from matched rooms only
}
```

Your `room.js` is told how its room was made, so a page can’t pass a room it made itself off as a match: `room.made` is `"match"` (the lobby matched its players: `p2.rooms.join`, and a party’s match `together`), `"create"` (`p2.rooms.create`: a code’s room, which seats whoever has the code), `"party"` (`p2.rooms.party`: a party’s own room) or `"world"`. `room.mode` and `room.size` are the mode and size it was opened with, which a page chose: a party’s own room is mode `"party"` with at least 8 seats, a world mode `"world"`.

- **Ratings come from matches only.** `room.result` in a room made by `rooms.create` or `rooms.party` moves no rating (your studio’s room errors say so, once a room): one player could otherwise open a code’s room in a ranked mode and bring in a second account of their own by its code, as often as they like.
- **Trusted scores and server trophies are yours to give.** `room.score` and `room.trophy` work in any room (a trophy for a friendly match is fine); for a ranked board or a ranked trophy, give them only when `room.made` is `"match"`, and check the mode and size are the ranked ones you match players into.
- **Teams.** A code’s room keeps the `teams` it was made with (its size split evenly, as a match’s). A party’s own room keeps them when they split its seats (its size, or 8 when smaller) evenly, else it has none (`room.teams` 1).
- From rooms r32 (2026-12-13): every new room is on it; a room opened before keeps playing on its own runtime, where `room.made` is undefined and `room.result` rates as before.

### A ranked leaderboard, and trophies your server gives

room.js

```
export function onTick(room, dt) {
  if (!matchOver()) return;
  room.result([winners.map((p) => p.id), losers.map((p) => p.id)]);
  for (const p of winners) {
    room.score(p.id, "ranked-3v3", p.rating + 16);   // on a board only your server may send to
    room.trophy(p.id, "first-win");                  // a trophy only your server may give
  }
}
```

Your `room.js` has no network of its own, so the room carries what it gives: `room.score(id, board, value)` sends a player’s score to one of your game’s leaderboards (kept if it is their best, as any score is) and `room.trophy(id, key)` gives them one of its trophies, both as your game’s own server would. They come from the room, signed by PlayerTwo’s rooms and checked against your build’s code, so a page can’t fake them. Make the board in your studio **Trusted** (`trusted`) and the trophy **Only my server gives it** (`serverOnly`): then the page’s `p2.scores.submit` and `p2.trophies.unlock` are refused for them, and only your room code (or your own server, with a game key) can put anything there. They go to PlayerTwo within a quarter of a second, a hundred at a time; what is refused (a board that isn’t there, a guest who has never played the game on PlayerTwo) shows in your studio with your code’s errors.

### Watching and replays

```
const rooms = await p2.rooms.live({ mode: "ranked" });     // the game's public rooms open now, fullest first
const mine = await p2.rooms.live({ joinable: true });        // only those a match from this page could seat it in
const playingNow = mine.reduce((n, r) => n + r.players, 0);
const watching = await p2.rooms.watch({ room: rooms[0].id }); // draw it as you draw a room you play in
const [last] = await p2.rooms.replays();
const replay = await p2.rooms.replay(last.id);                // a room that plays itself
replay.replay.speed(2); replay.replay.play();                 // pause(), seek(ms), time(), duration
```

Each room from `p2.rooms.live()` is `{ id, mode, size, teams, players, watchers, skill, closed, build, joinable }`, up to 20, fullest first: `build` is the room’s build, and `joinable` whether a match from this page could seat it there, as matching does: the same room code (its hash), or, for rooms with no code, the same build; and the same `net` when your pages name one (pass it: `live({ joinable: true, net })`). `{ joinable: true }` returns only those, so a “playing now” can count only the players a page can meet (from 2026-12-07; rooms opened before rooms r30, while they last, are judged by their build’s room code, and with a `net` by the same build). Anyone playing your game can watch a room: they hear and draw everything its players do, with no seat, and can say nothing (`room.watching`), up to 64 a room. A room is kept as a replay when your code calls `room.record()` (or its first player joins with `{ record: true }`): what every page heard, as it happened, until `room.record(false)` or the room closes, up to 30 minutes, the newest 200 a game. A replay is a room that plays itself, on its own clock (`room.replay` is its controls: `play()`, `pause()`, `speed(x)`, `seek(ms)`, `time()`, `duration`, and `on("end")`), so the same `room.sync`, `room.objects` and `room.on` draw it; seek to any moment and the room is as it was then. A replay keeps what every page heard: moves, your code’s objects, the shared state, players coming and going, teams, and messages sent to everyone. A message sent to some players only (`{ to }`, from a page or from your code) isn’t in it, nor are the answers to inputs, so what a replay must show goes to everyone or into the shared state.

### A bad connection, on purpose

```
p2.rooms.simulate({ lag: 150, jitter: 30, loss: 0.02 });  // 150 ms more there and back, give or take 15, 2% lost
p2.rooms.simulate(null);                                  // as it is again
// or with no code: your page's address with ?p2-net=150,30,0.02
```

Try your game the way a far-off player on a bad Wi-Fi plays it, as Unreal’s network emulation does: what goes between this page and its rooms waits half of `lag` each way, give or take half of `jitter`, and `loss` (0 to 1) of it is lost. A lost packet on a socket is held up as TCP holds it, a retransmit’s wait (200 ms, or the lag), and everything behind it with it; on the fast lane it is gone. It works on PlayerTwo and on localhost, in this page only; `room.ping()` and `room.stats()` show it.

### Timing and the network

room.js

```
export function onTick(room, dt) {
  for (const p of room.players) {
    p.ping; p.jitter                                    // ms: their way here and back, and how much it varies (null at first)
    if (p.ping > 250) room.send("lag", p.ping, { to: p.id });
  }
}
export function onMessage(room, player, type, data) {
  if (type === "shot") room.send("shot", { by: player.id, late: (player.ping ?? 0) / 2 });   // to every page, the shooter's too
  const others = room.players.filter((p) => p.id !== player.id).map((p) => p.id);
  if (type === "ready") room.send("ready", player.id, { to: others });                      // to everyone but them
}
```

**Each player’s ping, in your code.** Every player your `room.js` sees has `ping`, their way to the room and back in ms, and `jitter`, how much it varies. The room measures them itself: every 2 seconds it sends each page a probe that the SDK sends straight back, so the figure is the room’s own, over the whole way (through a match’s gates too, and with any bad connection [simulated](https://playertwo.plus/docs/sdk#rooms-simulate) on that page), not what the page says. The first comes about half a second after a player joins, plus their round trip, and is taken as it is; each one after moves `ping` and `jitter` a quarter of the way, so a change shows most of the way within about 8 seconds. Until the first, both are `null`. A page whose SDK is older than the room (from before 2026-11-06) doesn’t answer the probe; the connection it reports itself every 10 seconds stands in. A new figure reaches your code with its next call (a tick, a message), never in a call of its own. One way is about half the round trip, though a route can be slower one way than the other. In a room with no code, each page has its own with `room.stats()` and `room.ping()`. On localhost, where the rooms are a browser’s own tabs, both are 0. Rooms opened before 2026-11-06 play on without them.

**What leaves when.** A player’s message goes to your code as it arrives, not held for a tick. Calls into your code run one at a time, in order, so a message that arrives while a tick is running waits for that tick’s call to end and goes in the next, with whatever else came meanwhile; inputs ([room.inputs](https://playertwo.plus/docs/sdk#rooms-inputs)) are the one thing that waits for the next step. Nothing is sent while your code runs: everything one call sends a page (from a tick or from a message) leaves as one packet as the call returns (the moves’ frame may come by the page’s second socket beside it). `room.send(type, data)` in your code is one call however many players there are, and goes to every page, the player whose message you are answering included; pass `{ to }`, an id or a list of them, to send to some only (at the same cost), so a player doesn’t hear their own press back. (A page’s `room.send` in a room with no code goes to everyone else.) What the room sends its players isn’t counted, queued, dropped or cut off by PlayerTwo; the bounds are each call’s 250 ms of CPU and 2 seconds, the shared state’s 96 KB and 512 keys, and each page’s own connection. What a player sends is limited: 60 messages a second, bursts of 120, inputs 130 a second of their own, 16 KB each ([limits](https://playertwo.plus/docs/sdk#rooms-limits)).

**The way there.** A page’s connection goes to the Cloudflare location nearest it, then over Cloudflare’s own network to the room (a Durable Object in one location), which relays it, or hands it to your code, at once; what goes to another player goes from the room to the location nearest them and on to their page. A match of over 16 seats goes through its gates, one hop more each way. PlayerTwo publishes no measured figure for these hops: measure your own with `room.ping()`, `player.ping` and [your rooms’ connections](https://playertwo.plus/docs/sdk#rooms-stats). The sockets end at Cloudflare’s edge, where PlayerTwo can’t set TCP options such as `TCP_NODELAY`; browsers send a WebSocket’s messages as they are sent, and Cloudflare doesn’t document its side. A browser can’t send UDP to a server, and Cloudflare’s Realtime data channels run only between browsers, so the quick way to the room is two sockets in turn (`room.inputs`, and `{ fast: true }` messages), and the lossy lane is player to player, in rooms with no code of up to 16 ([the fast lane](https://playertwo.plus/docs/sdk#rooms-fast)).

**Where a room runs.** A room opens in the Cloudflare location the connection of the player who opened it came in by, near them. Some networks come into Cloudflare far from their players (a developer’s probes, 2026-12-07: some lines in India, Egypt and Qatar at Marseille, in Turkey at Amsterdam, one in the Philippines at Los Angeles): such a player’s room opens where they come in, which is the fastest place for that line, since everything they send crosses that point first; a room in Singapore would add the way from there. Rooms never run in India (Cloudflare hosts none there: Mumbai, Chennai and Delhi send theirs to Singapore, about 55 to 85 ms). Behind a VPN or a proxy that is where the tunnel comes out, not where the player is: when a game on PlayerTwo first asks for a room and the player’s connection comes out three hours or more of time zones from their device’s own clock (Bangkok coming out in the US, say), PlayerTwo’s Player tells them so above the game before the match, with what to do, until their OK (quiet for a week after, for the same two places; from 2026-11-20). Your game needn’t do anything. **A player may pick their region** (from 2026-11-21: PlayerTwo’s Settings, Online play, with their round trip to each, kept on that device): US West, US East, Europe, Asia or Oceania, the regions whose rooms run in their city. Their seats then place them at that region’s city whatever their connection says: matched with players near it, a room they open made there, and a room they are in moved toward it, as AAA games let players choose a data centre. Auto, the default, is all of the above, timed rather than guessed (from 2026-11-21, as Fortnite and Apex ping every region first): the Player times each region from the player’s browser as they play (kept half an hour on the device, timed again at most every five minutes, never while a join waits), and a player whose fastest region is clearly faster than the nearest on the map (by 20 ms and 15% both) is placed there, as a pick would place them. Every room, with code or without (not a world), then moves itself between its players by default (from 2026-11-14): once two or more are in and each page has said its round trip (every 10 seconds), it does what `room.between()` does, below, once for each new count of players, and goes back once when that didn’t make the furthest player at least 10 ms faster. Pass `between: false` to `rooms.join` or `rooms.create` to keep a room where it opened (the first player’s seat decides). A move is a reconnect of about a second for every page (“reconnecting”, “reconnected”, “moved”), the fast lane coming up again after it; the room’s shared state and seats come along. The fast lane itself doesn’t go through the room: each player joins Cloudflare’s network near them and the data crosses Cloudflare’s own, so where the room is changes only what goes by the socket. Matching seats players in the fullest open room whose first player is within 3,000 km of them; when none is near, in the fullest far room with players in it (so far-apart players still meet), and never in an empty far room, or one whose players would be over 250 ms there and back from them (a guess from the map, checked against the room's own figures): a new room opens near them instead (from 2026-11-14). A private room's code and a party's own room seat whoever comes, near or not. `room.between()` opens a room again in one of Cloudflare’s regions, Western North America (`wnam`), Eastern North America (`enam`), Western Europe (`weur`), Asia-Pacific (`apac`, Singapore) or Oceania (`oc`): the one whose furthest player is nearest, and only when that brings the furthest player at least 1,500 km and a fifth nearer than where the room is, at most once a minute. It first waits (up to 20 seconds) until every player has a measured round trip, and the room it opens is held to it, as above. It never picks South America (`sam`), the Middle East (`me`) or Africa by itself: asked for, Cloudflare ran those rooms in the eastern US and in Europe (measured 2026-11-10), though `room.between({ region })` can still name `sam` or `me`. Each seat is held there 20 seconds while its page reconnects by itself.

**The room’s clock.** `room.now()` on a page is the room’s time, set the way NTP sets a computer’s: each ping (yours, `room.ping()`, and the SDK’s own, 50 ms after joining, four more 300 ms apart, then every 15 seconds for two minutes and every minute after) gives the room’s time plus half the round trip, and the quickest of the last 16 is the one used (a slow round trip says least about the time). The first is taken as it is; a later change is eased in at a tenth of the time that passes, so `room.now()` never goes back, unless it is a second or more off, when it is set at once. It is off by at most half the quickest round trip, and by a few ms on a route as quick each way. In `room.js`, `room.now()` (and `Date.now()`) is the time the call began: it doesn’t move while your code runs (Cloudflare’s clock moves only between a call’s waits), so every step of one call has the same time.

### Code for your worlds alone

A `world.js` at the root of your build, in place of a `room.js`, runs in your build’s worlds alone (`p2.rooms.world`), and every other room of the build stays a room without code: its pages talk to each other, write the shared state themselves and use the fast lane, as before. So a game whose matches and parties are rooms without code can still keep a world whose code holds what players mustn’t fake (a ring of champions, a market, a leaderboard of its own) in `room.store`, kept for good. It is the same as a `room.js` in every other way: one ES module, bundled, up to 1 MB, the same hooks and `room` (`room.d.ts`, `defineRoom`), its own sandbox with no network; taken out of your build as it goes live and never served to players; `room.scripted` is true in a world’s pages and false in the others’. Nothing more to ask for: a world seat of a build with a `world.js` runs it.

- **Beside a room.js** it isn’t run: a `room.js` runs in every room of its build, its worlds too, and PlayerTwo’s rooms take one code a build. Your studio’s Rooms panel and your agent’s `GET /api/v1/agent/games/<slug>/rooms` say so (`world.runs` false). Put what your worlds need in your `room.js` instead, or leave `room.js` out.
- **Not a folder**: a `world.js` is one file. Code that needs a compiled engine (a `room/` folder) goes in a `room.js`.
- **A game on its own site**: push it as room code alone (`p2 push <folder> --room`, which sends `world.js` with any `room.js` or `room/`: [hosting](https://playertwo.plus/docs/hosting#room-code)), and keep it off your site: anything your site serves, anyone can read.
- **On localhost** a page that serves `/world.js` and no `/room.js` runs it in its worlds, the first tab running it, as `/room.js` runs in every room.

### Worlds

```
const room = await p2.rooms.world("main");                     // the game's world, kept for good
const cave = await p2.rooms.world("main", { area: "cave" });   // an area of it: a room of its own
const eu = await p2.rooms.world("main", { area: "eu", region: "europe" }); // kept in Europe's one best place
room.world;                                                      // true
const sync = room.sync(me.mesh, { near: 80 });                   // in a crowd: those within 80 every tick
```

A world is a room your game keeps for good: it never closes, it sleeps for nothing while no one is in it (no ticks then), and it keeps its shared state, and in a scripted world your code’s `room.data` and `room.store`. Areas split a big world into rooms of their own (a town, a cave), each up to 256 players; players go from one to the next by leaving one and joining the other, and what you keep of each player with `room.save` goes with them. A world plays your live build: as you push a new one, the next player to come in moves it on (everyone in it hears `close` with `"update"`, to reload, and your new code carries on with the same `room.data` and `room.store`; `onCreate` never runs twice), and a page still on the build before is told to reload. A build out to your [testers first](https://playertwo.plus/docs/hosting) plays its own copy of each world and area, kept apart from your players’ (its room’s name ends its world in `~t`: `w/your-game/main~t/town`), so you and your testers try a world game’s new build while your players’ worlds stay on the live one: it starts empty, a newer build for testers moves it on as a world moves on, and no other build gets a seat in it (nor a tester’s build in your players’). `room.close()` in a world lets its players go and keeps everything else. **Where an area is**: without `region`, an area opens in the data centre nearest its first player and stays there for good, so a world for everyone is fastest for whoever came first. With `region` (`"na"`, `"europe"`, `"asia"` or `"oceania"`), PlayerTwo keeps it in that region’s one best place for all its players, the data centre nearest the region’s middle: Chicago or Dallas for North America, Frankfurt or Amsterdam for Europe, Singapore for Asia, Sydney or Melbourne for Oceania. An area already open somewhere else moves there by itself the first time a page asks for it with its region while no one is in it, with everything it keeps (its shared state, room.data, room.store); give every page of an area the same region. Players far from the region still play in it, at their distance: send them to their own region’s area.

In a room of more than 16 players, everyone’s moves go through the room, which sends each page the moves it hasn’t had 30 times a second in one packet: those within the page’s `near` every time, those further once a second, and at most 64 at a time, the longest waiting first, so a crowd costs each player what they can see. `export const near = 80` in your `room.js` sets it for every page, so a page can’t ask to see further. Distances are measured on the fields named `x` and `z` (or `y`). An area’s connections, and a match’s of more than 16 seats, are held by gates in front of the room (`room.gated` says so) (one for each 16 players of a match, eight for an area), so the room sends and hears a few packets a tick, not one for every player: 256 players moving 30 times a second each kept their updates coming 30 times a second, a move from one to a player near them about 95 ms.

### Voice chat

```
await room.voice.join();                      // asks for the microphone; then everyone in voice hears you
room.on("speaking", (id, on) => glow(id, on));
room.voice.mute(true);                         // or push to talk: mute(false) while a key is held
room.voice.isMuted();                          // whether you are
room.voice.speaking(id);                       // whether they are talking now
room.voice.volume(id, 0.3);                    // how loud one player is, to you
room.voice.viaParty(id);                       // whether they reach you through PlayerTwo's party voice instead
await room.voice.join({ mic: stream });        // or a microphone your page has already (a MediaStream)
room.voice.leave();
```

Voice goes from each player’s microphone to everyone else in voice in the room, through Cloudflare’s Realtime network close to every player, in any room (scripted ones and worlds too), up to 24 in voice a room. The browser asks the player for their microphone the first time; `join` fails with `no-mic` when they say no. `room.voice.who` is who is in voice, and `"voice"` (id, in or out) and `"speaking"` (id, on or off) say when that changes; each player can turn anyone down to nothing on their own page. `join({ mic })` sends a `MediaStream` your page has already instead of asking (the room stops it when the player leaves voice: give it a copy, `new MediaStream(stream.getAudioTracks().map((t) => t.clone()))`, to keep your own). Voice needs a room on PlayerTwo; on localhost `join` says `no-voice`.

**Blocks:** two players either of whom blocked the other on PlayerTwo never hear each other in your rooms (rooms from r17, and the worlds): neither is subscribed to the other’s voice, though both stay in the room and in `room.voice.who`, and nobody is told who blocked whom. Everything else in your room (players, messages, the state) is as before.

**PlayerTwo’s own voice:** a player can be in their party’s voice (in the chat’s Party panel) while they play your game: it’s PlayerTwo’s, on its page, not your room’s, and your game hears nothing of it. **Nobody is heard twice:** while a player reaches another through their party’s voice (both of them in it, the speaker’s microphone on there, the listener not deafened and not having turned them down to nothing there), your room’s voice of the one is silent to the other, on that player’s page only; the moment that stops (either leaves the party’s voice, mutes or deafens there, or on push-to-talk lets go of V), they’re heard in your room again, 300 ms later so the end of what they said isn’t doubled. You do nothing for this: they stay subscribed and in `room.voice.who`, `"speaking"` still says when they talk, as their party’s voice hears them (your name tags light up as ever), and your own `volume()` for them is kept for after. `room.voice.viaParty(id)` says whether it’s so for a player now (to show a party mark, or to explain a slider with no effect); PlayerTwo doesn’t tell your game who is in a party or its voice beyond that. The party’s voice is the party’s, whatever your teams: a party split across your teams still hears each other through it. On push-to-talk the player holds V to talk; your game’s frame has the keyboard, so the SDK in your page tells PlayerTwo when V goes down and up (not while they type in a field of yours). Your game gets the key as well, as ever: if V does something in your game, it happens as they talk.

### Your game's own chat

room.js: a chat that keeps blocked players apart, filters words and takes reports

```
export function onMessage(room, player, type, data) {
  if (type === "chat") {
    const { text, found } = room.clean(String(data).slice(0, 200));   // the words on PlayerTwo's list starred out
    const to = room.players.filter((p) => !room.blocked(player.id, p.id)).map((p) => p.id);
    room.send("chat", { from: player.id, text }, { to });
    if (found) room.log("a word was starred out");
  }
  if (type === "report") room.report(data.player, { reason: data.reason, text: data.said, by: player.id });
}
// or from the page, by the player whose session it is:
await p2.report(otherId, { reason: "harassment", text: whatTheySaid });
```

From rooms r33 (2026-12-14), your room code has three calls for a chat of your game’s own, and your page one:

- **`room.blocked(a, b)`**: whether either of two players in the room blocked the other on PlayerTwo, the same rule its voice keeps ([above](https://playertwo.plus/docs/sdk#rooms-voice)): two players either of whom blocked the other never hear each other there, and you can keep their chat apart the same way. It never says which of them blocked; `false` for a bot, a player not in the room, and a player and themselves. When one blocks the other (or stops) while both are in the room, your next call already has it.
- **`room.report(playerId, { reason, text, by })`**: a report of a player to PlayerTwo’s moderators, sent by the room. `playerId` is a player this room has had (one who left too); `by` the player in the room reporting them, or none for your code’s own (a filter that found something, say); `reason` a few words (up to 40 characters kept, `"other"` when none); `text` what they said, as your game has it (up to 500 characters kept). It answers `false` for a bot, a `by` who isn’t in the room, and a player reporting themselves; what PlayerTwo refuses (a player who never played your game, too many) shows in your studio’s room errors. 30 a room a minute.
- **`p2.report(playerId, { reason, text })`**, in your page: the same report, by the signed-in player whose session it is, against another player of your game by their id for it. Resolves `{ reported: true }`; rejects with `guest` (a guest can’t report), `unknown-player`, `self` or `too-many`. On localhost it goes to the console.
- **`room.clean(text)`**: `{ text, found }`, the text with the words on PlayerTwo’s list starred out where they stand (every character of them but spaces, so it keeps its length) and whether there were any. The list is moderate and English only: swearing and slurs, not phrases, names or links. It sees through letters swapped for numbers and signs (`5h1t`, `a$$`), accents and wide or look-alike letters, dots, dashes and stars inside a word, three or more letters spaced out (`f u c k`) and letters said many times; it counts whole words only (with their usual endings), bar a couple counted inside any word, so `class`, `Scunthorpe` and `cocktail` pass. Plain code in your room, no network: up to 4,096 characters a call (longer throws). It runs on PlayerTwo’s servers: on localhost the text comes back as it is, `found` false.

**What a report carries.** PlayerTwo files it as a report of that player, with your game’s name and the words as your game gave them, how it came (your room code, or the page) and who reported (a player, or your code alone). A reporter files up to 20 reports a day, and a game up to 200 an hour, its room code’s and its pages’ together. Only players who have played your game on PlayerTwo can be reported, and only by players of it. PlayerTwo keeps the words with the report while it is open, and deletes them 90 days after it is closed (the report stays, without them), as its [privacy policy](https://playertwo.plus/privacy#kept) says.

**Players who may be 13.** What PlayerTwo’s published rules already say, for a chat between players:

- An account needs its player to be 13 or older (or the minimum age where they live, if it is higher), and a parent or guardian agrees to the terms for a player under 18 ([terms](https://playertwo.plus/terms#account)); PlayerTwo isn’t for children under 13 ([privacy policy](https://playertwo.plus/privacy#children)). So the players in your chat may be 13 to 17.
- The content policy asks you to say who your game is for (everyone, or 13, 16 or 18 and up) and to label what it has, “talking with strangers online” among its labels; a game missing a label it needs can be labelled by PlayerTwo, or taken down ([content policy](https://playertwo.plus/policy#allowed)).
- You promise your game holds nothing the content policy forbids ([developer terms](https://playertwo.plus/developer-terms)), and the policy forbids hate, harassment (threats, bullying, singling someone out, sharing someone’s private information), sexual content involving minors (never, in any form: removed at once, the account closed for good and reported to the authorities) and impersonation ([content policy](https://playertwo.plus/policy#prohibited)). `room.clean`, `room.blocked` and the reports are there to help you keep your chat within it.
- Messages through a room are relayed as they are sent and never kept by PlayerTwo ([above](https://playertwo.plus/docs/sdk#rooms-talk)), but a room kept as a replay ([room.record](https://playertwo.plus/docs/sdk#rooms-watch)) keeps what it sent to everyone, chat too, for any player of your game to watch: send chat with `{ to }` (to its players by id), which a replay doesn’t keep, or don’t record a room with chat.
- **Keeping your game’s chat** yourself (in `room.store` or on your own servers) is allowed (the owner, Dec 14, 2026). If you do: say so where your players see it (your game’s description, or a privacy policy of your own linked from it); keep it only to keep your chat safe (moderation, reports, appeals) and no longer than that needs, 90 days being PlayerTwo’s own measure; delete a player’s words when they ask; and never sell it, use it for ads or show it in public. PlayerTwo’s [privacy policy](https://playertwo.plus/privacy) covers only what PlayerTwo keeps: what your game keeps, you answer for, under the laws where your players live.

### Events

_What room.on hears_

| Event | With | When |
| --- | --- | --- |
| `join` | player | Someone came in. |
| `leave` | player, why | Someone left ("left") or didn't come back in time ("dropped"). |
| `away` | player | Someone's connection dropped: their seat is held 20 seconds. |
| `back` | player | They came back to it. |
| `host` | id | The host changed. |
| `team` | id, team | The room's code moved a player to another team (room.team). |
| `state` | key, value, by | A key changed (null: taken away). |
| `message` | type, data, from | Any message; message:<type> hears one type. |
| `reconnecting` |  | Your own connection dropped: the SDK is getting your seat back. |
| `reconnected` |  | It did; players and state are as the room has them now. |
| `moved` | id | The room opened itself again between far-apart players (by itself, or its code's room.between()), and you're in it: room.id is new. |
| `voice` | id, in | Someone came into voice (true) or left it. Your own id with false: your voice's connection failed once it was up (a network change, a long stall), and you're out of voice; call room.voice.join() again to come back. |
| `speaking` | id, on | Someone in voice (or you) started speaking or stopped. |
| `close` | why | You're out: you left, the room closed, or your seat couldn't be got back ("update": a world moved on to your game's newer build; reload). |

### Releases

Which pages share a room (from 2026-11-20, rooms r27): those whose rooms run the same room code. Every build whose `room.js` (or `room/` folder) is byte for byte the same meets the others, so a release that changes only your client doesn’t start an empty queue; a room that runs code is seated with pages of any such build, and its code is the build’s that opened it. If your pages talk to each other in a way your room code doesn’t (over the fast lane, say) and that changed, name your own version with `rooms.join({ mode, net: "4" })`: only pages naming the same `net` meet. A relay room (no room code) meets only its own build, unless its pages name a `net`; then every build naming it meets. Matches running when you push play on until they end. A page on a build that isn’t the live one and can’t meet the live one’s players (its room code differs; a relay build without a `net`) is refused a public match with `old-build`, and PlayerTwo’s Player offers the player a reload; a code’s room, a party’s, a world, a test session and a tester’s build aren’t refused. A page that asks for a seat on a build PlayerTwo no longer keeps is told to reload the same way.

room.js: builds that say the same roomVersion meet

```
export const roomVersion = "7";   // change it when your pages and your room code stop understanding each other
```

**A version of your own for your room code** (from rooms r33, 2026-12-14). Byte for byte is strict: a fix to a log line in `room.js` splits your players into two queues. Say `export const roomVersion = "7";` in your `room.js` and every build whose room code says the same `roomVersion` meets the others, whatever else changed in it, as the same code did before:

- **What “the same room code” means now.** Two builds’ pages share rooms when their room code is byte for byte the same (as before), or when both say the same `roomVersion`, with the same `net` when their pages name one. A build that says none matches by its code alone, exactly as before r33. In a match, a code’s room, a party’s room, watching, `rooms.live({ joinable: true })` and the `old-build` refusal of a page on an older build alike; `other-build` comes only when the two say different versions (or neither says one and the code differs).
- **A room runs the code of the build that opened it.** A page of a newer build seated in a room an older build opened plays against the older code, for as long as that room is open, and the other way round. So every page of one `roomVersion` must understand every message that version’s room code sends, and every room code of it what every such page sends.
- **Changing it splits the pool on purpose.** Give a new `roomVersion` when a change of messages, state keys or rules means old and new can’t play together: from then the new build’s pages meet only each other. Rooms opened before play on until they end.
- **How PlayerTwo reads it.** From the file, as your build goes live, never by running it: `export const roomVersion = "7";` (or `let`, `var`) starting a line of `room.js` (in a `room/` folder, of `room/room.js` itself), or a bundler’s top-level `var v = "7";` with `export { v as roomVersion }`. A plain string of 1 to 32 letters, digits, dots, dashes or underscores. Anything else (worked out, from another module, inside `defineRoom`, said twice two ways) isn’t read, and the build matches by its code alone; as a room starts, your code says its own `roomVersion` and your studio’s room errors say so when it differs from what was read. Builds that went live before r33 are read the first time a seat is asked for them.
- **Not worlds.** A world plays the live build, as ever: `roomVersion` changes nothing there. Relay rooms (no room code) have no `roomVersion`: they meet by build, or by `net`.
- **Rooms on older runtimes.** A room opened before r33 (until it ends) and a lobby of an older runtime still match by the code’s hash alone: a page of another build with the same `roomVersion` is refused `other-build` by a code’s room opened on r32 or before.

**Nobody else came.** `rooms.join({ mode, alone: 60000 })`: the room says `"alone"` once (`room.on("alone", ({ ms }) => ...)`) if no other player has come within that many milliseconds (1,000 to 600,000), so your game can say so and offer its bots, another mode or playing offline, while the room stays open for anyone who comes. PlayerTwo also keeps, with the player’s visit, how each public match went (joined, how long until another player came, how long it lasted) and the connection once a minute, for its own and your studio’s view of online play; your game sends nothing for it.

**For as long as PlayerTwo runs.** Players who paid for your game on PlayerTwo keep its PlayerTwo-hosted rooms for as long as PlayerTwo runs (the [terms](https://playertwo.plus/terms#games)), even once you take it down for good: its last build and its room code stay hosted for them, and seats go on being given to them alone.

On localhost, without PlayerTwo, the SDK’s rooms are this browser’s other tabs: open your game in two tabs and they are two players (with `?p2-party`, a [party](https://playertwo.plus/docs/sdk#start-local) of them too).

### Your rooms' connections

your agent, with your agent key

```
curl https://playertwo.plus/api/v1/agent/games/your-game/rooms -H "Authorization: Bearer p2_agent_..."
# or the MCP tool get_rooms with { "slug": "your-game" }
# { slug, on, multiplayer, stopped, hosted, script, error, units,
#   now: { rooms, players, builds: [{ build, rooms, players }],
#          net: { rooms, ping, p90, jitter, down, up, fixes, rewinds, drops },
#          top: [{ mode, players, watchers, build, at, pages, ping, p90, jitter, down, up, fixes, rewinds, drops }] } }
```

Your studio’s Rooms panel (in your game’s services) shows your game’s rooms and players now, by build, and how their connections were over the last minute: ping (the middle page’s, and `p90`, nine in ten at or under it, in ms there and back), jitter, data a second a page each way (`down` from the room, `up` to it, in bytes), corrections a minute a page (`fixes`: a move your code put right) and replays of a page’s own inputs (`rewinds`: started again from your code’s state), and connections dropped in the minute; for all your rooms (each room’s figures weighed by its players) and the five busiest, each with where it runs, whether it moved between its players, and every player’s own: their round trip to the room and, on the fast lane, to the other players (`each`: `{ h, ping, jitter, lane }`), so one far player isn’t hidden in the middle figure. Your agent reads the same with your agent key, with the eight busiest rooms and what each figure is in (`units`): the MCP tool `get_rooms`, or `GET /api/v1/agent/games/<slug>/rooms`, read-only, 60 a minute. The figures are what each page measures of its own connection (its `room.stats()`) and says every 10 seconds; a room passes them on every 30 seconds at most, so they lag by up to about 40 seconds, and a room whose pages stop reporting drops out of them after two minutes. `net` is `null` until a page has reported, and `now` when the rooms service didn’t answer in time. `player.ping` in your code is the room’s own measure ([above](https://playertwo.plus/docs/sdk#rooms-network)).

### Limits

_A room's limits_

| What | Limit |
| --- | --- |
| Players | 1 to 64 a room; 256 an area of a world |
| Messages | 16 KB each; 60 a second a player, bursts of 120 (inputs: 130 a second of their own). A game that sends an input every frame raises its own: 10 to 240 a second, in your studio (Services, Rooms) or POST /api/v1/games/<slug>/services { do: "rate", value }; seats given from then carry it, and room.rate says it to the page. Past it a message is refused with too-fast. |
| What the room sends | no limit of its own: a scripted room's code sends what it likes each call, as one packet to each page as the call returns (30 snapshots a second and one-off messages beside them all arrived, in order), bounded only by its 250 ms of CPU and 2 s a call; nothing of it is counted, queued, dropped or cut off by PlayerTwo |
| player.ping, player.jitter | measured by the room every 2 s, in room.js; from an older page, its own report every 10 s |
| Shared state | 96 KB and 512 keys a room |
| A dropped seat | held 20 seconds |
| A room | closes a minute after its last player leaves, or after 6 hours; a world never |
| Seats | 30 a minute a session; 500 rooms open at once a game |
| room.js | 1 MB, or a room/ folder of 10 MB with .wasm; 250 ms of CPU a call (a tick, a message), told as a slow call over 60 ms (from r27 each one counted: your rooms' numbers say how many a minute and the longest); 1 to 60 ticks a second; no network |
| room.save | 64 KB a player, kept for good; with { rev } (r33), kept only while it is the player's savedRev |
| room.clean | 4,096 characters a call (r33) |
| room.report, p2.report | reason 40 characters, text 500 (longer cut); 30 a room a minute; 20 a reporter a day, 200 a game an hour (r33) |
| roomVersion | 1 to 32 letters, digits, dots, dashes or underscores, a plain string in room.js (r33) |
| room.objects | 1,000 a room, 32 names for their values |
| Voice | 24 in voice a room |
| Watching | 64 a room |
| Replays | 30 minutes each, the newest 200 a game |
| room.score, room.trophy | 500 waiting a room, sent a hundred at a time; 3,000 a minute a game |

A room’s messages to its players aren’t counted against anything: the limits above are on what a player sends. What does cost is size: each page gets the bytes your code sends it, so 30 snapshots a second of 1 KB each is 30 KB a second a player, and one player’s slow connection holds up only their own. Matches of over 16 seats go through the room’s gates, which send on what the room says in one call a turn, with no limit of their own either.

_Why a seat is refused (the error's code)_

| Code | When |
| --- | --- |
| `no-such-room` | The room asked for by its id or code has closed, or never was. |
| `full` | Every seat in the room is taken (or, to watch, 64 watch it already). |
| `not-open` | Its code closed it to matching (room.open(false)): no one new by its id. |
| `other-build` | The room is for another version of the game: its room code differs, and (from r33) the two don't say the same roomVersion. |
| `not-in-party` | It is a party's own room, and the player isn't in that party. |
| `no-party` | party or together, and the player isn't in a party. |
| `party-too-big` | together, and the party has more members than a team (or the match) has seats. |
| `bad-room, bad-code, bad-teams, bad-ask` | What was asked for isn't right: a room of another game, a code that isn't six letters, a size teams don't split evenly, together with a room, code or world. |
| `old-build` | The page's build is no longer kept (reload). |
| `too-many-rooms` | The game has 500 rooms open already. |
| `rooms-off, rooms-hosted-only, rooms-stopped` | The game's multiplayer isn't PlayerTwo's rooms, it isn't served by PlayerTwo, or PlayerTwo stopped its rooms. |
| `offline` | The room couldn't be reached. |

Your studio shows your game’s rooms and how their connections are ([above](https://playertwo.plus/docs/sdk#rooms-stats); your agent reads them with `get_rooms`), and turns rooms off (rooms open then play on until they empty).

## Your game's server

### Game keys

Make a key for your game’s own server in your studio (Game keys). It starts `p2g_`, is shown once, and only a hash of it is kept; revoke it there at any time. Keep it on your server: never in your game.

### What a player can fake

> Everything your game does in the player’s browser can be changed by a determined player, so a trophy earned or a score sent from the game itself can be faked. For anything competitive, decide it on your server: mark those trophies “only my server can give it” and those leaderboards trusted, and send them with your game key. Check the session your game says it is in before you trust it.

### Its calls

Who is playing, from the session your game's client sends you

```
curl https://playertwo.plus/api/v1/sdk/server/session \
  -H "Authorization: Bearer p2g_..." \
  -H "x-player-session: p2s_..."
# { live, player: { id, handle, name, picture, level }, game, session, test, demo, from, startedAt, beatAt }
```

A trophy, server-only ones too

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/trophies/tournament-winner \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<the player's id for your game>" }'
```

A score, on any board (a trusted board takes them only this way)

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/boards/ranked \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<the player's id for your game>", "value": 1840 }'
# with the figures the board shows and its splits: "stats": { "kills": 31 }, "tags": { "mode": "duo" }
```

The add-ons a player has

```
curl "https://playertwo.plus/api/v1/sdk/server/addons?player=<the player's id for your game>" \
  -H "Authorization: Bearer p2g_..."
# { player: { id }, addons: ["night-map", ...] }  (or send x-player-session in place of ?player=)
```

Whether an identity your game's client sends is good, and who it names

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/identity \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "token": "<from p2.identity()>" }'
# { valid, player: { id, handle, name, picture, level }, kind, live, exp }
```

Your game’s client gets its session token only on a computer (the app hands it to the game); on the web it stays in PlayerTwo’s page, so a web game’s server learns who is playing from an identity the client sends it (`p2.identity()`, checked against PlayerTwo’s keys or with the call above), and names players by their id for the game.

The store’s calls (charges, what a player has, consumables used up, receipts checked): [In-game purchases](https://playertwo.plus/docs/sdk#store-server).

## In-game purchases

Sell inside your game through PlayerTwo's payments. Your shop, its look and your whole buying flow are yours; PlayerTwo's own card takes the player's yes, the money comes from their PlayerTwo balance, and you get 80%.

### Two ways to sell

_Charges and products_

|  | Charges | Products |
| --- | --- | --- |
| Who sets what and how much | Your server, each time, by your own rules | You, ahead, in your studio or through your agent |
| Your game asks with | `p2.store.pay(id)` | `p2.store.buy(key)` |
| Who keeps what the player has | Your game (PlayerTwo keeps the payment) | PlayerTwo (`p2.store.owned()`; your server uses up consumables) |
| Price | $0.10 to $500, to the cent | $0.99 to $500 |
| What it can be | Anything: coins, a bundle, a season pass, a price you lowered for this player | A consumable, item, skin, mod or pack (below) |
| You need | A server of your own, with your game key | Nothing more: it works from the game alone |
| PlayerTwo keeps | 20% | 20% |

Both use the same card, the same balance, the same receipts, the same webhook and the same test mode, and a game can use both. A game with a server of its own that wants its own rules uses charges; a game without one uses products.

### Charges: your shop, your prices

1. **Your server makes it** With your game key: what (a name the player reads), how much, for which player, and your own reference.
2. **Your game asks to be paid** It hands the id to `p2.store.pay`. PlayerTwo’s card shows the name and price; the player holds to pay.
3. **PlayerTwo takes the money** From their PlayerTwo balance, once. Your game gets the answer and a signed receipt; your server gets the purchase webhook.
4. **Your server gives it** Once for each charge, after checking it's paid.

Your server makes a charge

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/charges \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<the player's id for your game>", "name": "5,000 coins", "about": "For the locker room shop.", "price": 4.99, "ref": "order-8812", "picture": "coins" }'
# 201 { charge: { id, name, about, picture, price, ref, player: { id }, state: "open", test: false, payment: null, created, expires, paid: null } }
```

Your game asks the player to pay it

```
const { id } = await myServer.post("/shop/coins");   // your server made the charge
const paid = await p2.store.pay(id);
if (paid.ok) myServer.post("/shop/paid", { receipt: paid.receipt }); // or let the webhook tell it
else if (paid.reason === "cancelled") closeShop();    // they said not now
// paid: { ok: true, charge: { id, name, ref }, amount, receipt, exp, test }
```

Your server checks it's paid

```
curl https://playertwo.plus/api/v1/sdk/server/store/charges/<id> -H "Authorization: Bearer p2g_..."
# { charge: { ..., state: "paid", payment: "<the payment's id>", test: false, paid: 1793890000000 } }
```

- **The player** is named by their id for your game: from an identity your client sends (`p2.identity()`, checked with `/api/v1/sdk/server/identity`), or by the session token a computer’s client sends, in `x-player-session` in place of `player`. A guest (a player without an account: in a card on X, or on PlayerTwo in Instagram’s browser, for 10 minutes a game) has no id a server can charge.
- **Who may pay**: a player who owns the game, plays it free (a free game), or is in a free period of a paid game (its free-to-play sale, or their own free trial); and one whose latest session is a test (your team, your testers). Anyone else: 409 `no-game`. See [Who may buy](https://playertwo.plus/docs/sdk#store-access).
- **The price** is $0.10 to $500 in US dollars, rounded to the cent. **The name** is 2 to 60 characters and **about** up to 280: the card shows both. **ref** is up to 200 characters of your own (an item, an order, a cart): it comes back exactly as given with the charge, its receipt and its webhook.
- **Its picture** (`picture`, optional) shows on the card beside the name: the key of one of your game’s products (its picture), or the address of a PNG, JPEG or WebP in PlayerTwo’s file store (one your agent sent with `POST /api/v1/agent/media`, or a file of your game’s build PlayerTwo keeps). Nothing from elsewhere: 422 `bad-picture`. The charge keeps the picture’s address as it was when made.
- **Open for 30 minutes**, then `expired`: it can’t be paid from then on (a payment the player started before still counts). Make a new one for a new try.
- **Its number**: a paid charge with a `ref` says its place among the charges paid with that ref, in the order they were paid (`number`: 12 for the twelfth), on the charge, the receipt your game gets and your server’s reads, for “#12 of Season 1”. Tests aren’t counted (`null`). How many were paid by ref: [below](https://playertwo.plus/docs/sdk#store-counts).
- **Paid at most once.** Make one for each purchase. `p2.store.pay` on a charge already paid answers its receipt again, so a game that lost the answer can ask again.
- **Withdraw** an open one with `POST /api/v1/sdk/server/store/charges/<id>/cancel`: it can’t be paid from then on, and `p2.store.pay` rejects `withdrawn`. A payment that was already on its way finds it withdrawn and goes straight back to the player’s balance. A paid charge can’t be withdrawn (409 `paid`).
- **Its state** is `open`, `paid` (with its payment, or `test: true`), `cancelled` or `expired`.
- **A player’s charges**, newest first, come from `GET /api/v1/sdk/server/store/charges?player=<id>`: those paid if you don’t say (`state` open, cancelled, expired or all for others), up to 100 a page, `before=` the answer’s `next` for more. So your server needn’t keep its own record of what each player bought: your `ref` on each says what it was.
- **Before your game is out** (kept private, or coming on a day), charges can be made, and only test sessions can pay them. A game sells once it is in the store; a raise without a price can’t (409 `not-in-store`).
- Your server learns only the player’s id for your game and what they paid: never their balance or who they are.

### Products: made in your studio

_What a product can be_

| Kind | What it is |
| --- | --- |
| `consumable` | Bought again and again; each purchase gives its number, 1 to 1,000. PlayerTwo keeps the count, and your server uses them up. |
| `item` | The player's for good, bought once. |
| `skin` | The player's for good, bought once. |
| `mod` | The player's for good, bought once: a change to how the game plays. |
| `pack` | 2 to 10 of the game's other in-game products at once (no add-ons or other packs); a consumable in it gives its number. It can't be bought once everything in it is theirs. |
| `dlc` | An add-on: not in your game’s shop but on its page, split as its sales are (20% PlayerTwo’s). See [Add-ons](https://playertwo.plus/docs/sdk#addons). |

- Make them in your studio (each game’s card, Add-ons and in-game products), or through your agent: `POST /api/v1/agent/games/<slug>/products`, or the MCP tools `define_product` and `list_products`.
- A **key** is what your game asks for it by: small letters, numbers and dashes, up to 40, starting with a letter or number. A **name** is 2 to 60 characters, **about** up to 280. The **price** is $0.99 to $500. A game has up to 1,000 products, add-ons and in-game together.
- Your game names a product by its key, never a price: the price is the one you set.
- **Its picture** (an in-game product’s): a PNG, JPEG or WebP up to 5 MB, chosen in your studio, or from your agent as the address of one in PlayerTwo’s file store (`picture`; `null` takes it away, leaving it out keeps it). PlayerTwo’s card shows it big over the name as it’s bought, the card’s width and as tall as the screen allows (up to 240 pixels on a computer, 190 on a phone), whole and never cropped (square looks best), and `p2.store.list()` gives its address, for your own shop. A product without one is sold on the card without a picture.
- Once a player has one, its key and kind stay. Its name, about, price, a consumable’s number and a pack’s contents can change. Retire one to take it off sale: its owners keep it. Products are never deleted.
- **On-sale dates**: an in-game product (a pack too) can have `onSaleFrom` and `onSaleUntil`, each an ISO time (`"2026-12-31T23:59:59Z"`) or milliseconds, set through your agent (`null` takes one away; leaving it out keeps it). Outside them it’s off sale by itself, and its owners keep it; moving them puts it back. `p2.store.list()` gives both (milliseconds, or `null`), so your game’s season clock reads PlayerTwo’s own dates. `p2.store.list({ coming: true })` lists those whose start is still ahead too, each `coming: true`, never buyable (`p2.store.buy` rejects `not-yet`, with `from`): next season’s pieces, shown in shadow. One past its end isn’t listed, and is `unknown-product` to `buy`. A bad date is 422 `bad-date`, as is an end before its start.
- **A pack for players with none of it**: `noneOwned: true` sells a pack only to a player who owns none of its pieces, so nobody pays twice for a piece (a $14.99 set of four). Otherwise `p2.store.buy` rejects `owns-piece`, with `owned`, the keys they have. Without it, a pack is sold while any piece in it isn’t theirs, and gives the missing ones (`pack-owned` once all are).
- **A first purchase only** (a starter pack): `firstPurchase: true`, in your studio (First purchase only) or from your agent, sells an in-game product (of any kind) only to a player who has bought nothing in the game yet, and so only once. Anything they bought in it counts: an add-on, a product, a charge their server made and they paid (buying the game itself, a gift or a donation doesn’t). `p2.store.list()` gives such a product `firstPurchase: true` and `eligible`, whether this player may still buy it: show it only while `eligible` is true. Otherwise `p2.store.buy` rejects `bought-before`, before any card; a payment on its way when something else of theirs went through first goes back to their balance. A test session counts its own test purchases too, so your team sees the rule work. It’s never the [daily deal](https://playertwo.plus/docs/sdk#store-deal), and the [shop screen](https://playertwo.plus/docs/sdk#store-shop) shows it first while it’s theirs to buy. An add-on (`dlc`) can’t have it (422 `bad-first-purchase`).
- A skin, item or mod the player has can’t be bought again: `p2.store.list()` says `owned: true`, and `p2.store.buy` rejects `owned`.
- Only a player who may buy in the game can ([Who may buy](https://playertwo.plus/docs/sdk#store-access); `no-game` otherwise), and a game has products once it is in the store.
- **How many players own each**: `p2.store.list()` gives every product’s `owners` ([below](https://playertwo.plus/docs/sdk#store-counts)).

### Shared by the studio

A product can belong to every game of your studio: an item, skin, mod or pack a player bought in one of your games is theirs in all of them (a character’s outfit, an unlocked set). Tick _Shared by the studio_ on it in your studio, or send `studio: true` from your agent (`POST /api/v1/agent/games/<slug>/products`, MCP `define_product`).

- `p2.store.list()` and `p2.store.owned()` in every game of the studio include it, after the game’s own products, marked `studio: true`; `p2.store.buy(key)` sells it from any of them; your server’s `GET /api/v1/sdk/server/store` counts it for each.
- Sharing one makes every purchase of it count everywhere, those made before too. Once a player has it, it stays shared (409 `studio-owned`).
- Its key is your studio’s alone: it can’t be shared while another game of the studio sells a product by that key, and no game of it can make one by the key of a shared one (409 `studio-key`). Rename one first.
- An item, skin, mod or pack only (422 `bad-studio`): a consumable (coins) stays its game’s, and so does an add-on on a game’s page. A shared pack holds shared products only; a product in a shared pack stays shared.
- Its receipt carries `std`, `ssub` and `shared: true`, and checks out for every game of the studio ([Receipts](https://playertwo.plus/docs/sdk#store-receipts)). The money and its numbers count in the game it was sold in; its owners show in the game that made it.
- Its own game’s rules hold where it is bought: the player needs to be able to buy in the game they play ([Who may buy](https://playertwo.plus/docs/sdk#store-access)), and each game’s daily deal is one of its own products.

### Who may buy

Owning a game and playing it free are separate. Any player who may play your game may buy inside it, and what they buy stays theirs: it works whenever they can play again. `p2.store.access()` says where your player stands, so your game can say “buy the game to keep playing” at the right time.

_Where a player stands_

| state | Who | Buys inside? |
| --- | --- | --- |
| `owned` | They own the game: bought, given, a key, a backer pass, claimed while free to keep, or a free game in their library. | Yes |
| `free-game` | Your game costs nothing (a free game, or a free demo): playing it is having it, in their library or not. Never refused no-game. | Yes |
| `free-period` | A paid game they are playing free for a while, which never gives them the game: its free-to-play sale (`via: "sale"`, `until` its end in milliseconds), or their own free trial (`via: "trial"`, `left` seconds of play). | Yes. What they buy stays theirs once the period ends, and works once they own the game or in a later free period. |
| `test` | Your team and your testers (a test session). | Yes, for nothing, as tests |
| `none` | None of those (a paid game's free period over, never bought). | No: `no-game` |

In your game

```
const a = await p2.store.access();
// { state: "free-period", until: 1796515200000, via: "sale" }   (or { state: "owned", until: null }, ...)
if (a.state === "free-period" && a.until) showBanner("Free until " + new Date(a.until).toDateString() + ": buy the game to keep playing");
```

- The same comes with `p2.store.list()`’s answer (`access`) and your server’s `GET /api/v1/sdk/server/store` (`access`; a guest is `none`).
- `no-game` is said for this alone. Every other refusal has its own code ([Refusals](https://playertwo.plus/docs/sdk#store-errors)): `owned`, `pack-owned`, `unknown-product`, `guest`, and the rest.

### Owners and numbers

- **Owners**: each product in `p2.store.list()` has `owners`, how many players own it, for “Owned by 120 players”. Tests aren’t counted. A pack counts the players who bought it (its pieces count them too, each on its own); a consumable, the players who ever bought it. It can be up to 30 seconds behind.
- **Charges sold by ref**: `p2.store.sold(refs)` in your game, or `GET /api/v1/sdk/server/store/sold?ref=...&ref=...` from your server, says how many of your charges were paid with each ref (up to 50 refs an ask). A ref ending in `*` counts every ref starting so: `"s1:*"`, a season. Tests aren’t counted.
- **A charge’s own number**: a paid charge’s `number` among its ref’s ([Charges](https://playertwo.plus/docs/sdk#store-charges)).

In your game

```
const sold = await p2.store.sold(["s1:divine:ember", "s1:*"]);
// { "s1:divine:ember": 12, "s1:*": 40 }
const paid = await p2.store.pay(id);
if (paid.ok) say("#" + paid.charge.number + " of Season 1");
```

### PlayerTwo's step

When your game calls `p2.store.buy` or `p2.store.pay`, its frame steps back to one side, dimmed, and PlayerTwo’s card stands beside it. It shows PlayerTwo, your game’s name and what kind of purchase it is; its picture, when it has one; the name and line about it; its price; and the player’s balance now and after. The player holds **Hold to buy** for under a second (a tap never buys; Enter does too), or presses **Not now** (or Escape, or presses outside the card: that counts once the card has been up 1.3 s, 3 s while it is adding money, so a click meant for your game as the card opens doesn’t close it; never once a payment is under way on it; and while they’re typing in PayPal’s card form, the first press outside only puts the field, and a phone’s keyboard, away). On a phone the card sits at the foot of the screen. A test session’s card says “A test buy · nothing is paid”. When their PlayerTwo Balance is too low, the card opens adding money right there: PayPal or a card. Once PayPal’s money is in, they hold to buy. Anything that stops the payment itself (payments paused on PlayerTwo, the player’s balance not ready) is said on the card; when they close it, your game hears `cancelled`.

- While the card is open, your game gets no clicks or touches but keeps running. Pause it, or sell only where nothing happens (between rounds, in a menu).
- One card at a time: a second `buy` or `pay` meanwhile rejects `busy`.
- Your promise waits as long as the player takes, paying by card or PayPal when their Balance is short included, up to 20 minutes (then it rejects `timeout`). Don’t time it out yourself.
- Then your game is back, and shows the purchase its own way.

### The shop screen: ready-made, with try-on

No shop of your own to build: `p2.store.open()` shows PlayerTwo’s own, beside your game, with what you made in your studio. Your game steps back to one side as for the card, but lit and running, so it can show what the player looks at on them.

The shop screen, with try-on

```
p2.store.onTryOn((product) => {        // the product they look at, or null when the look ends
  hero.wear(product ? product.key : equipped);
});
const { bought } = await p2.store.open();     // or open({ kind: "skin" }), open({ key: "ember-cloak" })
for (const b of bought) give(b.product.key);  // each purchase, as buy() answers one; PlayerTwo's record stays the truth
```

- **What it shows**: the [daily deal](https://playertwo.plus/docs/sdk#store-deal) first, with its share off and the time left until 00:00 UTC; then a product sold only as a [first purchase](https://playertwo.plus/docs/sdk#store-products) while it’s theirs to buy; then your products in a tab for each kind (consumables, items, skins, mods, packs; no tabs with one kind), each with its picture (its name’s first letter without one), name, price, Owned, and a consumable’s count. Products not on sale yet, and first-purchase ones once they’ve bought in the game, aren’t shown. Choosing one shows its line (a pack: what it holds) and Buy.
- **Buying** is PlayerTwo’s card, exactly as `p2.store.buy(key)`: the screen steps aside for it, and comes back with the purchase marked. Every refusal of `buy` is said on the screen; nothing is refused to your game.
- **Try-on**: `p2.store.onTryOn(fn)` before you open it, and while it shows, `fn(product)` hears each product the player chooses (`key`, `kind`, `name`, `about`, `picture`, `price`, `qty`, `contents`, `owned`), and `fn(null)` when the look ends (another tab, chosen again, the screen closed), before `open` resolves. One function at a time (`onTryOn(null)`, or the function it returns, stops it). Show it however suits your game, and put back what they wear when you hear null. Your game gets no clicks or touches meanwhile but keeps running; don’t pause it if you try products on.
- **Closing** (the cross, Escape, or a press beside it) resolves `open()` with `{ ok: true, bought: [...] }`, each purchase made there as `buy()` answers one (none: `[]`). As with `buy`, PlayerTwo’s record is the truth: read `p2.store.owned()` when your game starts.
- **Opening on something**: `open({ kind: "skin" })` on a kind’s tab; `open({ key })` with a product chosen (and tried on at once).
- It’s one of PlayerTwo’s sheets: another `buy`, `pay` or `open` meanwhile rejects `busy`. It rejects `no-game` for a player who may not buy in your game, `no-store` outside PlayerTwo’s player on the web and the PlayerTwo app on a computer (where it opens in the app’s own window: [Selling in a native game](https://playertwo.plus/docs/sdk#desktop-store)), `guest` and `offline`. Your promise waits up to an hour. On localhost the stand-in shows nothing and answers `{ ok: true, bought: [] }` at once.
- On a phone your game sits above and the screen below it. Its words are PlayerTwo’s, in English.
- Each time it opens counts as a list read in your store’s analytics, and each Buy as an ask, as your own shop’s would.

### The daily deal

One of your in-game products a day at a share off, the same for every player, turning over at 00:00 UTC. Turn it on in your studio (each game’s Add-ons and in-game products, Daily deal) or through your agent (`PUT /api/v1/agent/games/<slug>/deal` with `{ on, percent }`): 20% off unless you say, 10% to 90% (422 `bad-percent` otherwise).

- **Which product**: one that is on sale as it is: an in-game product (never an add-on), not retired, on sale with no dates of its own (one with an end is a season’s piece, on sale for a while already; one whose start is ahead isn’t on sale yet), not sold only as a first purchase, and whose price didn’t go up in the last 30 days, so a deal can’t be made by raising the price first. Of those, sorted by key, the next one each day, so every one comes round in turn; adding or retiring a product can change the day’s pick. None: no deal that day.
- **Its price** is the share off, to the cent, never under a cent, and it’s what the player pays, on PlayerTwo’s card and through `p2.store.buy` alike. A purchase started during the deal is charged its price; a price shown that went up since (the deal ended while the card was open) is said before anything is paid.
- `p2.store.list()` gives the deal’s product its deal price in `price`, with `deal: { percent, was, ends }` beside it (`was`, its price otherwise; `ends`, the next 00:00 UTC in milliseconds). `p2.store.deal()` answers `{ product, percent, price, was, ends }`, or `null` while it’s off or nothing can be the deal. The [shop screen](https://playertwo.plus/docs/sdk#store-shop) puts it first, with the time left.
- A test session sees it and buys it for nothing, as any test buy. Your studio shows today’s pick.

### Staying right

> PlayerTwo’s record is the truth, not the answer your game gets. Rarely, a payment goes through but its answer doesn’t reach your game (the tab closed, the connection dropped); the player is told your game has it the next time it looks. So look.

- **Products:** read `p2.store.owned()` (or, from your server, `GET /api/v1/sdk/server/store`) when your game starts and after any answer that isn’t `ok`, and show what it says.
- **Charges:** your server gives on its own word: the purchase webhook, a charge read as `paid`, or a receipt your client sends. Give each charge once, its id the key. Read the state of charges you made whose answer never came. A server that keeps nothing of its own can ask for everything a player has paid for, each with your `ref`: `GET /api/v1/sdk/server/store/charges?player=<id>`.
- **Consumables:** their count is PlayerTwo’s. Use them up with `POST /api/v1/sdk/server/store/use`; don’t keep a count of your own.
- **Anything a player mustn’t fake:** decide it on your server. A player can change what your game says it has, but not a receipt, a webhook or your server’s own reads.
- A webhook can come more than once (its `x-p2-delivery` id is the same each time): handle each payment once.

### Receipts

The player’s own receipt (among their notices on PlayerTwo, and by email) shows the piece’s picture when it has one: a product’s, or a charge’s.

Every purchase hands your game a receipt for your server: a JWT typed `p2-buy`, signed RS256 with PlayerTwo’s keys at [/.well-known/p2-keys.json](https://playertwo.plus/.well-known/p2-keys.json) (the same keys as identities and launch tickets), good for an hour. Check it yourself, or send it to `POST /api/v1/sdk/server/store/receipt`. After its hour, read the charge or what the player has instead.

_What a receipt says_

| Claim | What it is |
| --- | --- |
| `iss` | `https://playertwo.lol`: a fixed name every receipt carries, not an address |
| `aud` | Your game's slug: a receipt for another game is refused (wrong-game). |
| `typ` | `p2-buy`: an identity is never a receipt, and a receipt never an identity. |
| `sub` | The player's id for your game. |
| `kind` | A product’s kind, or `charge`. |
| `key` | A product's key, or a charge's id. |
| `n` | How many it gave: a consumable's number, 1 otherwise. |
| `count` | A consumable's: how many the player has now. |
| `ref` | A charge's: your reference, as your server gave it. |
| `pay` | The payment's id; null for a test. |
| `test` | A test purchase: nothing was paid. |
| `sid` | The play session it was bought in. |
| `std · ssub` | Your studio (its handle), and the player’s id for every game of it ([A studio’s games together](https://playertwo.plus/docs/sdk#studio)). |
| `shared` | A product your studio shares ([Shared by the studio](https://playertwo.plus/docs/sdk#store-shared)): `true`. Such a receipt is good for every game of the studio: `aud` is the game it was bought in. |
| `iat · exp` | When it was signed, and an hour later (seconds). |

The check answers `{ valid: true, player: { id }, product: { key, kind, n, shared? }, count?, payment, amount, test, at, exp, studio: { id, player }, boughtIn? }` (a shared product’s receipt from another game of your studio: `player.id` the player’s id for the game that asks, `boughtIn` the game it was bought in), for a charge `{ valid: true, player: { id }, charge: { id, name, ref }, payment, amount, test, at, exp }`, or `{ valid: false, code, why }` with code `malformed`, `unknown-key`, `bad-signature`, `expired`, `wrong-game`, `not-paid`, `held` (a payment dispute holds the money that paid it: don’t give it yet), `reversed` (taken back after a dispute or chargeback) or `not-a-receipt`.

### Your server's calls

Each with your game key (`Authorization: Bearer p2g_...`, made in your studio). The player is `player`, their id for your game, or their session token in `x-player-session`. A guest’s id (an identity whose `kind` is `guest`) is known too: what they have and what they’ve paid for are empty, and a charge for one, or using one up, is refused 409 `guest` (ask them to sign up first, [p2.signUp](https://playertwo.plus/docs/sdk#sign-up)).

Make a charge

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/charges \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<id>", "name": "Season pass", "price": 9.99, "ref": "season-4", "picture": "season-pass" }'
# 201 { charge }  (404 unknown-player, 409 guest, no-game, not-in-store or price-cap, 422 bad-name, bad-price or bad-picture)
```

Everything a player has paid for through your charges

```
curl "https://playertwo.plus/api/v1/sdk/server/store/charges?player=<id>" -H "Authorization: Bearer p2g_..."
# { player: { id }, charges: [{ id, name, price, ref, state: "paid", payment, paid, ... }], next, test }
# newest first; ?state=paid (if not said), open, cancelled, expired or all; ?limit= up to 100; ?before=<next> for the page after
# (all also lists held: a PayPal dispute holds the money that paid it, so it isn't paid meanwhile; and reversed: taken
#  back after it, with a refund webhook. A held one that PlayerTwo wins is paid again)
```

Read a charge

```
curl https://playertwo.plus/api/v1/sdk/server/store/charges/<id> -H "Authorization: Bearer p2g_..."
# { charge: { id, name, about, picture, price, ref, player: { id }, state, test, payment, created, expires, paid, number } }  (404 unknown-charge)
```

Withdraw a charge

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/charges/<id>/cancel -H "Authorization: Bearer p2g_..."
# { charge: { ..., state: "cancelled" } }  (409 paid; asked again, the same answer)
```

What a player has of your products

```
curl "https://playertwo.plus/api/v1/sdk/server/store?player=<id>" -H "Authorization: Bearer p2g_..."
# { player: { id }, owned: [{ key, kind, count?, test? }], access: { state, until, left?, via? }, test }
# (test purchases count if their latest session is a test; access: where they stand, #store-access)
```

How many charges were paid by ref

```
curl "https://playertwo.plus/api/v1/sdk/server/store/sold?ref=s1:divine:ember&ref=s1:*" -H "Authorization: Bearer p2g_..."
# { sold: { "s1:divine:ember": 12, "s1:*": 40 } }  (a ref ending in * counts every ref starting so; tests not counted)
```

Use up a player's consumable

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/use \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<id>", "key": "dunk-boost", "n": 1 }'
# { player, key, used, count }  (409 not-enough with their count, 409 not-consumable or guest, 404 unknown-player)
```

Check a receipt your client sends

```
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/receipt \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "receipt": "<from p2.store.buy() or p2.store.pay()>" }'
# { valid, player: { id }, product | charge, payment, amount, test, at, exp }
```

### The purchase webhook

Your studio’s [webhooks](https://playertwo.plus/docs/webhooks) hear every purchase as the event `purchase`, test ones too, signed as every event is:

a charge paid

```
{ "event": "purchase", "at": "2026-11-05T13:20:00.000Z",
  "game": { "slug": "your-game", "title": "Your Game", "url": "https://playertwo.plus/game/your-game" },
  "amount": 4.99, "charge": { "id": "<charge id>", "name": "5,000 coins", "ref": "order-8812" },
  "player": "<the player's id for your game>", "payment": "<payment id>", "test": false }
```

a product bought

```
{ "event": "purchase", "at": "...", "game": { ... },
  "amount": 1.99, "product": { "key": "dunk-boost", "kind": "consumable", "name": "Dunk boost", "qty": 10 },
  "player": "<the player's id for your game>", "payment": "<payment id>", "test": false }
```

A test purchase has `"test": true`, `"amount": 0` and no payment: leave it out of your accounts.

### Testing

- Test sessions (`p2.test`: you and your team before your game is out, or without it in your library; your testers before it’s out; see [Test mode](https://playertwo.plus/docs/sdk#test)) buy and pay for nothing: the card says it’s a test, the receipt and webhook say `test: true`, and nothing is paid or split.
- Products bought as a test are seen only by test sessions. A real purchase takes a test one’s place. A test can’t add to real consumables (`owned`). A player’s charges paid as tests are listed only while their latest session is a test.
- Before your game is out, only test sessions can buy or pay.
- Building without PlayerTwo, the stand-in takes `local: { products: [{ key, kind, name, price, qty }] }` and buys at once, as a test. `p2.store.pay(id)` pays any id at once, as a test (the stand-in can’t know your server’s charges, so its name is empty).

### Guests: asking one to sign up

A guest plays without a PlayerTwo account: on PlayerTwo in any browser, from Dec 13, 2026 (a free game, or a paid game’s demo, for 10 minutes in all, every game together (30 from Dec 13 to 14; a demo is at least 15 minutes, so a guest’s ends at those 10); while PlayerTwo’s guest play is switched off, only in Instagram’s browser, 10 minutes a game), or in a card on X. PlayerTwo’s card asks a guest to sign up once they have something to keep: see [Keep it](https://playertwo.plus/docs/sdk#call-guest-keep). `p2.guest` is `true` for one. Nothing is sold to a guest, so a guest’s store calls reject `guest`. Ask them to sign up instead, at the moment it means something to them:

A guest presses Buy in your shop

```
async function buyGold() {
  if (p2.guest) {
    const said = await p2.signUp({ why: "To buy the Gold Pack, and keep your progress." });
    return;                        // ok: true, your game is closing (saves first), and opens again signed in
  }
  const bought = await p2.store.buy("gold-pack");
}
```

- **PlayerTwo’s own card asks**, as for a purchase: your game steps back, and the card says PlayerTwo, your game, “Sign up to PlayerTwo”, your `why` (up to 80 characters, shown as you wrote it, on phones too), and that what they’ve played so far comes with them. The player presses **Sign up** or **Not now** (or Escape). Your game never opens sign-in itself, so it can’t take a guest out of play.
- **Sign up**: your promise resolves `{ ok: true }`. Then PlayerTwo asks your game for its last saves, closes it and opens sign-in (an account they have already works too). Signed in, their play and saves as a guest are theirs, and on your game’s page it opens again for them. Sell after that, as to anyone: a paid game’s demo is still a demo until they buy it (`no-game`).
- **Not now**: `{ ok: false, reason: "cancelled" }`, and your game is back as it was.
- **In a card on X**, the card’s own bar comes up for a few seconds with its **Continue on PlayerTwo** (or **Buy**), which takes their play with it; the press is theirs. Your promise resolves `{ ok: true, card: true }` at once: the card stays open.
- It rejects `not-guest` when the player has an account (ask only when `p2.guest`), `busy` while PlayerTwo’s card is open already, `no-sign-up` where there’s nothing to sign up with (the PlayerTwo app on a computer, a page without PlayerTwo), and `offline`.
- Building without PlayerTwo, the stand-in’s player has an account: `p2.guest` is `false`, and `p2.signUp()` resolves `{ ok: true, local: true }`.
- **Their trophies and bests ask by themselves.** A guest’s `p2.trophies.unlock` and `p2.scores.submit` are kept for them (answered with `guest: true`) and become their account’s when they sign in. The first trophy or new best in a session brings up PlayerTwo’s own small card beside your game: “Continue on PlayerTwo to keep this trophy” (or “to keep your best of 12,400”), with the trophy or the score in it, Continue and Not now. Your game isn’t stopped or told; it goes by itself after 15 seconds, and never comes twice in a session. In a card on X it shows for a free game.

### The money

- You get 80% of every in-game purchase, products and charges alike, less your backers’ share if your game raised with a share of its sales; PlayerTwo keeps 20%. A $4.99 charge: $0.998 PlayerTwo’s, $3.992 yours. Add-ons on your game’s page are split as its sales (20% PlayerTwo’s).
- Players pay from their PlayerTwo balance, in USDC on Base; PlayerTwo pays the network fees. It’s paid out with your game’s sales: claim it in your studio. Your studio shows what each product sold and made, and your charges paid and what they made.
- In-game purchases aren’t refunded. A payment that lands on something the player already has (a skin bought twice at once) or on a charge you withdrew goes straight back to their balance.
- Nothing is sold to a guest: every store call rejects `guest` in a card on X and in Instagram’s browser. Ask them to sign up first ([p2.signUp](https://playertwo.plus/docs/sdk#sign-up)).
- On a computer, a game the PlayerTwo app starts sells the same way: PlayerTwo’s sheet opens in the app’s own window, and nothing is sold offline ([Selling in a native game](https://playertwo.plus/docs/sdk#desktop-store)).

### Refusals

_Codes the store's calls reject with_

| Code | Status | From | What it means |
| --- | --- | --- | --- |
| `no-store` | 409 | buy, pay, open | Nowhere to sell: a page without PlayerTwo. PlayerTwo's player on the web and the PlayerTwo app on a computer both sell (#desktop-store). |
| `busy` | 409 | buy, pay | PlayerTwo's card is open already. |
| `guest` | 403 · 409 | every call; your server's charge or use | A guest (a card on X, or Instagram’s browser): nothing is sold to them. Ask them to sign up (p2.signUp). Your server asking what a guest has, or has paid for, hears none. |
| `no-game` | 409 | buy, pay, a charge | The player may not buy in the game: they don't own it, it isn't free, and they aren't in a free period (#store-access). Said for this alone. |
| `unknown-product` | 404 | buy | Nothing on sale by that key (or it's retired). |
| `owned` | 409 | buy | A skin, item or mod they have; for a test, real consumables. |
| `pack-owned` | 409 | buy | A pack whose pieces are all theirs already. |
| `owns-piece` | 409 | buy | A pack sold only to players who own none of it (noneOwned): owned says which pieces they have. |
| `bought-before` | 409 | buy | A product sold only as a first purchase (firstPurchase), and the player has bought in the game before: list() said eligible: false. |
| `not-yet` | 409 | buy | Before its on-sale start (a coming product): from says when, in milliseconds. |
| `bad-date` | 422 | a product | onSaleFrom or onSaleUntil isn't an ISO time or milliseconds, or the end is before the start. |
| `unknown-charge` | 404 | pay, a charge | No charge by that id for this player in this game. |
| `expired` | 409 | pay | Not paid within 30 minutes: make a new one. |
| `withdrawn` | 409 | pay | Your server cancelled it. |
| `paid` | 409 | cancel | It's paid: it can't be withdrawn. |
| `not-in-store` | 409 | a charge | The game isn't in the store (archived, taken down, or a raise without a price). |
| `bad-name · bad-price` | 422 | a charge | A name of 2 to 60 characters; a price of $0.10 to $500. |
| `price-cap` | 409 | a charge, a product | Your studio is in its first 60 days: nothing it sells may cost more than $20 yet (until: the day it lifts). Docs, Money: New studios. |
| `bad-picture` | 422 | a charge, a product | Not one of your products' keys with a picture, nor a PNG, JPEG or WebP in PlayerTwo's file store. |
| (none) | 400 | your server | A field of the wrong type or too long (a charge's about over 280, its ref over 200): the answer's issues say which. |
| `unknown-player` | 404 | your server | No player of this game has that id. |
| `bad-state` | 422 | a player's charges | state is paid, open, cancelled, expired or all. |
| `not-enough · not-consumable` | 409 | use | They have fewer (count says how many); or it isn't a consumable. |
| `timeout` |  | buy, pay | No answer in 20 minutes. |
| `offline` |  | buy, pay | PlayerTwo couldn't be reached. |
| `busy` | 429 | every call | Past the limits below: wait a moment (your server gets a plain 429). |

### When your store fails

A shop that fails sells nothing, so PlayerTwo tells you. When your game’s store calls fail, your studio’s owner gets a notice: in their bell on PlayerTwo, by email and on their phone, as their notification settings say. It names what failed most, with each code, the call (`p2.store.buy`, your server making a charge, the payment on PlayerTwo’s card) and a message, since the first of them. At most one an hour for a game: what fails meanwhile comes in the next one. The same failure again (its code on the same call) is told once a day while it goes on; a new one at once.

- **What counts:** every refusal in the table above that is your game’s or PlayerTwo’s, from your game’s page and from your server alike: a key your game doesn’t sell, a charge’s bad name or price, an unknown player or charge, past the limits, a payment that failed on the card, and anything on PlayerTwo’s side.
- **What doesn’t:** the player’s own moments. Not now, a skin they have, a game they don’t have yet, a guest, the card already open, a charge run out or withdrawn, a balance too low (they add money on the card), and an ended play session.
- **PlayerTwo’s side** (a 500 and over) is told to PlayerTwo at once too, and fixed on its side.
- Up to 40 failures a game in 10 minutes are kept; past that, the notice says what was kept. Test sessions’ failures count too, so you see them while you build.

### Limits

_How often, and how much_

| What | Limit |
| --- | --- |
| Reading (list, owned, a charge) | 240 a minute per session |
| Receipts | 60 a minute per session |
| Test buys | 60 a minute per session |
| Charges made | 60 a minute for one player, 1,200 a minute for the game |
| A player's charges read | 240 a minute for one player, 100 a page |
| Consumables used | 600 a minute for one player |
| A game key | 1,200 requests a minute |
| Products | 1,000 a game; $0.99 to $500 |
| The daily deal | One product a UTC day; 10% to 90% off (20% unless set); not a product whose price went up in the last 30 days |
| Charges | $0.10 to $500; open 30 minutes; paid once |

## On a computer

### The local bridge

The PlayerTwo app starts your game with three settings in its environment: `P2_BRIDGE` (a local address with a secret, alive while the game runs), `P2_TICKET` (its launch ticket) and `P2_GAME` (its address on PlayerTwo). The same calls go to the bridge as JSON over HTTP: `POST ${P2_BRIDGE}/call` with `{ "method": "trophies.unlock", "args": ["first-win"] }`, answered as on the web. A game made with web technology on a computer passes the address to `init({ bridge })`, or sets `P2_BRIDGE` on `globalThis`.

### Launch tickets

Each time the app starts a game it asks for a launch ticket: a JWT signed RS256 by PlayerTwo, naming the player (their id for your game), the game, the build, the computer and when it runs out, 14 days on, so the game starts offline for two weeks. PlayerTwo’s public keys are at [/.well-known/p2-keys.json](https://playertwo.plus/.well-known/p2-keys.json). Check the ticket and refuse to start without one, or mark your game DRM-free.

### Copy protection, and offline copies in a browser

The level you set in your studio (Ship › Downloads, The PlayerTwo app) covers your web build too: whether its owners may keep it in their browser to play with no connection ([Hosting, Offline copies](https://playertwo.plus/docs/hosting#offline)). An agent sets it with your studio’s agent key: `PUT /api/v1/agent/games/<slug>/desktop` with `{ protection: "none" | "launcher" | "ticket", saves? }` (`saves`, the folders the app keeps in the cloud, replaces them all), and `GET` on the same address reads both.

_What each level allows_

| Level | Downloads | Its web build kept in a browser |
| --- | --- | --- |
| DRM-free | The files run anywhere; the helpers never stop the game. | Yes, under a 14-day licence that renews whenever the browser is online. |
| Launcher (the default) | The app hands the game a launch ticket; the game may check it or ignore it. | Yes, under the same 14-day licence: as a ticket lets the app start a game offline for two weeks. |
| Ticket required | The helpers won't start the game without a valid ticket; players go online once every 14 days. | No: you asked that it start only from the PlayerTwo app, and a browser isn't that. Its downloads still play offline in the app. |

### Selling in a native game

A game the PlayerTwo app starts sells inside itself as a web game does, with the same products, charges, rules and receipts ([In-game purchases](https://playertwo.plus/docs/sdk#purchases)), through three calls of the app’s bridge: `store.buy` with a product’s key, `store.pay` with a charge’s id, and `store.open` for PlayerTwo’s [shop screen](https://playertwo.plus/docs/sdk#store-shop) (`{ kind, key }`, both optional). The app shows PlayerTwo’s own sheet in its own window, over your game: the price and the player’s Balance; they hold to buy, or say not now. Your game never sees a card, a price form or their sign-in.

Unity, Godot, Unreal

```
var r = await PlayerTwo.Buy("gold-pack");          // Unity
var r = await PlayerTwo.buy("gold-pack")           # Godot
P2->Buy(TEXT("gold-pack")).Next([](FPlayerTwoAnswer A) { if (A.IsBought()) Give(A); });   // Unreal

// bought:   { ok: true, receipt, exp, product: { key, kind, n }, count?, test }   (a charge: charge: { id, name, ref, number }, amount)
// not now:  { ok: false, reason: "cancelled" }
// the shop: { ok: true, bought: [ ... ] }   as the player closes it
```

- **It answers as the sheet closes**, up to 15 minutes later (adding money to their Balance first takes a while). The helpers wait 16 minutes for these three calls (20 seconds for any other), off your game’s main thread, so it keeps running and drawing meanwhile: pause play yourself if it matters.
- **Refusals** come before any sheet, as PlayerTwo’s status with `{ error, code }`: `busy` (a sheet is open already), `no-game`, `unknown-product`, `owned`, `pack-owned`, `owns-piece`, `bought-before`, `not-yet`, and for `pay` also `unknown-charge`, `expired` and `withdrawn`, each as on the web ([Refusals](https://playertwo.plus/docs/sdk#store-errors)). Go by the code.
- **Nothing is sold offline**: with no connection the three answer 503 `{ code: "offline" }`, no sheet opens, and nothing is queued.
- **Full screen**: the sheet is a window of the app’s in front of everything, over a Mac game in full screen in its own space too. On Windows nothing shows over a game in exclusive full screen, so Windows takes the game out of it while the sheet shows: use borderless full screen, or leave exclusive full screen before the call. One signed out in the app while playing is refused `signed-out` (401).
- **Receipts** are the web’s: your server checks one with PlayerTwo’s keys or with `POST /api/v1/sdk/server/store/receipt` ([Receipts](https://playertwo.plus/docs/sdk#store-receipts)), and the [purchase webhook](https://playertwo.plus/docs/sdk#store-webhook) hears every purchase. A test purchase says `test: true` and pays nothing.
- PlayerTwo’s record is the truth: read `store.owned` when your game starts, for a purchase whose answer it never got (it closed while the sheet was open).
- The store’s other calls are there too, answered as on the web: `store.list`, `store.owned`, `store.access`, `store.deal`, `store.sold`, `addons.list` and `addons.has`. Every call, shape and code: [the helpers’ README](https://github.com/TheDudeCommits/playertwo-sdk/blob/main/engines/desktop/README.md).

### Unity, Godot and Unreal

The app’s helpers make the bridge and the ticket a line each: **Unity** (`PlayerTwo.cs`, 2021.3 or later), **Godot 4** (`player_two.gd`, an autoload) and **Unreal Engine 5.3 or later** (the `PlayerTwo` plugin: a game instance subsystem for C++, and PlayerTwo nodes for Blueprints). Each reads what the app started the game with, checks its launch ticket offline against PlayerTwo’s keys (built in, and fetched again when a new one is published), has protected mode for a game set to Ticket required (“Open PlayerTwo to play”, then it quits), and makes every call of the bridge, selling included, without holding up the game. Any other engine speaks the bridge’s plain HTTP. The files and how to put each in: [the helpers’ README](https://github.com/TheDudeCommits/playertwo-sdk/blob/main/engines/desktop/README.md) on GitHub.

Unity

```
if (!await PlayerTwo.RequireTicket()) return;     // only for "Ticket required"
var me = await PlayerTwo.Me();                    // { player: { id, handle, name, ... }, game }
await PlayerTwo.UnlockTrophy("first-light");      // the app shows the toast
```

Godot

```
if not await PlayerTwo.require_ticket():   # only for "Ticket required"
	return
var me = await PlayerTwo.me()
await PlayerTwo.unlock_trophy("first-light")
```

Unreal (C++; in Blueprints, the PlayerTwo nodes)

```
UPlayerTwoSubsystem* P2 = GetGameInstance()->GetSubsystem<UPlayerTwoSubsystem>();
P2->Me().Next([](FPlayerTwoAnswer A) { UE_LOG(LogTemp, Log, TEXT("%s"), *A.GetString(TEXT("player.handle"))); });
P2->UnlockTrophy(TEXT("first-light"));
```

- Offline, a change answers `{ queued: true }` and goes up with the game’s next online session; a read answers what was last kept, with `offline: true`.
- Cloud saves go up as base64, as PlayerTwo keeps them: each helper encodes your text or bytes (`PutSave`, `put_save`, `PutSave` and `PutSaveBytes`) and reads a save back (`SaveText`, `save_text`, `GetSaveText`). A `saves.put` you send the bridge yourself takes base64 too; plain text is refused (422).
- The store’s reads answer PlayerTwo’s own, one level up from what this SDK hands back: `{ deal }` (deal null on a day with none), `{ key, owned }` for an add-on, `{ addons, owned }`, `{ products, ... }`, `{ owned }`, `{ access }`, `{ sold }`. Read the field by name: `r["deal"]`, `r.get("deal")`, `A.GetString(TEXT("deal.product.key"))` ([the helpers’ README](https://github.com/TheDudeCommits/playertwo-sdk/blob/main/engines/desktop/README.md#the-stores-answers), The store’s answers).
- The Unreal plugin goes in your project’s `Plugins` folder; set your game’s address in Project Settings, Plugins, PlayerTwo. It’s new: build it in your engine version before you rely on it.

### Games made with web tech

A web game that ships as a program of its own (Electron, NW.js, Tauri) keeps this SDK in its page, rooms included: its desktop players and its web players meet in the same matches. The page reaches PlayerTwo through the game’s own process, which calls the app’s bridge; for Electron, `playertwo.cjs` and its preload do it ([the helpers’ README](https://github.com/TheDudeCommits/playertwo-sdk/blob/main/engines/desktop/README.md), Games made with web tech).

Electron, the main process

```
const p2 = require("./playertwo.cjs");
p2.game = "my-game";
app.whenReady().then(async () => {
  if (!(await p2.requireTicket())) return;   // only for "Ticket required"
  p2.answer(ipcMain);                        // the page's calls, sent on to the app
  new BrowserWindow({ webPreferences: { preload: p2.preload } }).loadFile("game/index.html");
});
// the page loads v1.js as on the web: p2.app is "desktop", p2.player the app's player
```

- **Rooms** work as on the web: the seat comes through the app, and the page opens the room itself. They are for games hosted on PlayerTwo, so the game needs its web build here (a desktop-only game is refused, 409 `rooms-hosted-only`). The room code that runs is the live web build’s: ship the desktop build and the web build together when their messages change.
- Rooms, `identity` and `calls.run` need the app online: they are never answered from what was kept, and offline they reject `offline`.
- Another wrapper sets `window.P2_BRIDGE` before the SDK loads, to a function `(method, args)` that resolves `{ status, body }`: the bridge’s answer to the call, made from the game’s own process.
- Started any other way (a DRM-free copy run from its folder), the page has no `P2_BRIDGE` and the SDK says it isn’t on PlayerTwo (`PlayerTwo.env` is `"disabled"`): keep the game playable without it.

## The requests underneath

Each call becomes one request to PlayerTwo, made by the player’s host with the play session (`Authorization: Bearer p2s_...`). They answer any site, without cookies.

_Calls and their requests_

| Call | Request |
| --- | --- |
| me() | `GET /api/v1/sdk/me` |
| trophies.list() | `GET /api/v1/sdk/trophies` |
| trophies.unlock(key) | `POST /api/v1/sdk/trophies/<key>` |
| stats.get() · set · add | `GET · POST /api/v1/sdk/stats { set } \| { add }` |
| scores.submit · list | `POST { value, stats, tags } · GET /api/v1/sdk/boards/<key>?tag=map:docks` |
| scores.runs(board) | `GET /api/v1/sdk/boards/<key>/runs` |
| saves.list() | `GET /api/v1/sdk/saves` |
| saves.get · put · delete | `GET · PUT · DELETE /api/v1/sdk/saves/<slot>` |
| presence.set(line, { join }) | `POST /api/v1/sdk/beat { status, join }` |
| identity() | `GET /api/v1/sdk/identity` |
| invite(params) | `POST /api/v1/sdk/invite { params }` |
| loading.done · gameplay.start · stop | `POST /api/v1/sdk/event { event }` |
| rooms.join · create · party | `POST /api/v1/sdk/rooms/ticket { mode, size, code, create, party }` |
| addons.list() · addons.has(key) | `GET /api/v1/sdk/addons · GET /api/v1/sdk/addons/<key>` |
| store.list() · store.owned() | `GET /api/v1/sdk/store · GET /api/v1/sdk/store/owned` |
| store.buy(key) | PlayerTwo’s card, then `POST /api/v1/sdk/store/receipt { payment }` (a test: `POST /api/v1/sdk/store/test { key }`) |
| store.pay(id) | `GET /api/v1/sdk/store/charges/<id>`, PlayerTwo’s card, then `POST /api/v1/sdk/store/receipt { payment }` (a test: `POST /api/v1/sdk/store/test { charge }`) |
| items.list() | `GET /api/v1/sdk/items` |
| track(name, data) · errors | None to the server: the player’s page keeps them with the visit’s analytics (as `game_track` and `game_error`) |
| feeds.get(name) | `GET /api/v1/games/<slug>/feeds/<name>`, with no session |
| calls.run(name, data) | `POST /api/v1/sdk/calls/<name> { data }` |
