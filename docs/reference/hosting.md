---
title: "Hosting a web game · PlayerTwo"
url: https://playertwo.plus/docs/hosting
description: "Host a web game on PlayerTwo (playertwo.plus): upload a zip or push a folder of up to 5 GB and 20,000 files and it plays at its own address on playertwo.cc with no code changes; a game already played from its own site keeps playing from there."
source: PlayerTwo (https://playertwo.plus), made from the page itself
---

Documentation · Hosting

# Hosting

Your web game plays in PlayerTwo’s player. Hosted here, it gets its own address on playertwo.cc and needs no code changes; each update goes up as a zip, or with one command your deploy script can run. Playing here from your own site is closed to new games (a new one gets its page on [PlayerTwo DB](https://db.playertwo.plus/list), free, and [plays there from your site](https://playertwo.plus/docs/hosting#ways-embed)): a game already played from its own site keeps it, and every update put live there is live here at once (PlayerTwo serves it through its own address, read from your site as it is, or your site plays in the player itself and [Connect](https://playertwo.plus/docs/sdk/connect) brings the rest). Back to [the documentation](https://playertwo.plus/docs).

1. **You push its folder** One command, or a zip. Only the files that changed go up.
2. **It gets its own address** `your-game.playertwo.cc`, with its build at the top and the SDK put in its page for you.
3. **Players play it here** In PlayerTwo's player. Its saves follow them to any device; a paid game opens only for its owners.

## The two ways

A new game is hosted here: **On your own site** is closed to new games (since November 27, 2026), and there the submit form and the studio lead to [PlayerTwo DB](https://db.playertwo.plus/list): the game stays on your site, gets a free page there with its own link, `db.playertwo.plus/game/your-game`, and plays in PlayerTwo’s player from it ([below](https://playertwo.plus/docs/hosting#ways-embed)). A game that already plays from its own site keeps it, and can change its address (its studio, its page’s quick edits) or move to hosting here (its card, under **Where it plays**); a game hosted here can’t move to its own site. Either way players find it on its page here and play it in PlayerTwo’s player.

_What each way gives_

|  | On PlayerTwo (recommended) | On your own site (games already there) |
| --- | --- | --- |
| How it gets here | Upload a zip, or push the folder with one command. Up to 5 GB. | Paste its address. |
| Updates | Each one goes up the same way, a zip or the command. Put the command in your deploy script and every release goes up by itself. | Nothing to send: whatever is live on your site is live here, on the next page load. |
| Its address | Its own, on playertwo.cc | Its own on playertwo.cc, read from yours ([served through PlayerTwo](https://playertwo.plus/docs/hosting#follow)), or yours |
| Code changes | None. PlayerTwo puts the SDK in its page. | None, served through PlayerTwo. With that off, one script tag and Connect on. |
| Saves | Work as in any browser, and follow players to any device. | Served through PlayerTwo, the same. With that off, your site’s, though a frame keeps its own: see [Connect](https://playertwo.plus/docs/sdk/connect#accounts-storage). |
| Selling it | Only its owners can play it. Nothing to build. | Your server checks who owns it. |
| Trophies, leaderboards, friends, invites | Built in: a few SDK calls. | With Connect, the same calls. |
| Serving it | PlayerTwo's, from a CDN. | Yours. |

### A game that stays on your site

Ask for its page at [db.playertwo.plus/list](https://db.playertwo.plus/list) with your site’s address ([what it takes](https://playertwo.plus/docs#dev-db-list)). The page’s **Play** opens your site in PlayerTwo’s player, for anyone at once, signed in or not, with a link to your site beside it, while all of this holds:

- **It’s yours.** One line in your page’s `<head>`, `<meta name="playertwo-site" content="...">`, with your request’s own code: the form shows it as you ask, and your numbers page after. It has to be in the page as your server sends it (not added by a script), in its first 300 KB. Until it’s there, the page links to your site. Take it off, and it links out again.
- **It may be framed.** No `X-Frame-Options`, and no `frame-ancestors` that leaves PlayerTwo out. If your site sends either, send this header: `Content-Security-Policy: frame-ancestors 'self' https://playertwo.plus https://*.playertwo.plus`. A browser that reads `frame-ancestors` skips `X-Frame-Options`; a `frame-ancestors` you send already has to be changed, not added to, and one in a `<meta>` tag does nothing.
- **It’s a page of its own, over https.** It stays on the address you gave (with or without `www.`; an address that sends players on to another host links out), loads no script, frame or style over http, and doesn’t ask players to sign in before they see it.
- **It sells nothing outside PlayerTwo.** Its page and scripts are read for shops once a day, as [the shop rule](https://playertwo.plus/developer-terms#shop) does for every game. A site that sells links out; nothing else happens to its page.

PlayerTwo reads the page as it’s made, once an hour after that, and when you press **Check now** on your numbers page (20 an hour), as `PlayerTwo DB (+https://db.playertwo.plus)`. What changed shows within the hour: a site that stops allowing frames links out at that look, one that doesn’t answer is tried again a moment later first, and Play comes back by itself at the next good look. A site that turns the check away (403 or 429) stays as it was. Your numbers page says where it stands, and why.

**What works there**: the player’s own frame, full screen, its graphics check, and its plays counted on your numbers page. With [the SDK](https://playertwo.plus/docs/sdk) on your page, a signed-in player’s name and picture, [who’s playing](https://playertwo.plus/docs/sdk/connect#identity), saves and presence work, from your site’s own address, with nothing to turn on. **What doesn’t**: anything set up in a studio, as a PlayerTwo DB page has none: trophies, leaderboards, rooms, server keys, in-game purchases, donations and ads. For a signed-out player, `PlayerTwo.init()` fails with `signed-out`, and your game plays on as it does on your site. For all of that, bring the game’s build to PlayerTwo.

**The whole game, at no more than elsewhere.** The build here is the whole game, the one players get on its other stores, not a cut-down one; and a game also sold or given away elsewhere costs no more here than its regular price there (free there means free here). Put its other stores in its listing (**Where it plays**): a paid game priced above one is refused as it goes out, and one that is out gets a 24-hour notice, then comes down until it’s fixed ([the price rule](https://playertwo.plus/developer-terms#price), [listing a game](https://playertwo.plus/docs#dev-listing)).

**Games play from a PlayerTwo build.** A game on PlayerTwo plays from a build uploaded to PlayerTwo: the whole game, its files served by PlayerTwo, with the SDK for sign-in, saves and purchases. A page that only frames the game on another site, or sends players there, doesn’t count: a build under 256 KB in all whose first page does that is taken as such a page. PlayerTwo can ask a game that plays from its own site, or from such a page, to move here: its studio’s owner and admins get a notice in PlayerTwo and by email, and a red notice on the game in the studio, with 24 hours to upload its full web build (a zip under the game’s Builds, or [pushed](https://playertwo.plus/docs/hosting#push)) and make it the game’s build. Past them it is archived (`409 hosting-held` if put back up) until it does: out of the store and every list, its owners keeping it. Once it plays from its own build, the notice closes by itself and a held game is back up where it was. PlayerTwo can also give a game more time: a new deadline, 1 to 30 days from then, said in a new notice, and an archived game back up where it was until that deadline (unless something else, such as a shop or price notice, still holds it). Past the new deadline it is archived again the same way.

## Your site, served through PlayerTwo

A game on your own site can be served by PlayerTwo from its own address, `https://your-game.playertwo.cc`, read from your site as it is: turn on **Serve it through PlayerTwo** in your studio (its card, under **Where it plays**). Nothing is copied and nothing needs sending: each page load reads your site as it is then, so every update you put live there is live here at once (a file whose name doesn’t change can take up to ten minutes: [how](https://playertwo.plus/docs/hosting#follow)).

- **What it gives**: what a game hosted here has, with nothing added to your site. PlayerTwo puts the [game SDK](https://playertwo.plus/docs/sdk) first in each of its pages, so saves follow players to any device ([below](https://playertwo.plus/docs/hosting#saves)), and trophies, leaderboards, friends, invites, [rooms](https://playertwo.plus/docs/hosting#multiplayer) (with [your room code](https://playertwo.plus/docs/hosting#room-code), pushed on its own) and the [signed identity](https://playertwo.plus/docs/sdk/connect#identity) work. Its own address keeps its storage apart from every other game’s.
- **How**: a page is read from your site at the same path and served with PlayerTwo’s script first in its head. Every other file (scripts, models, sounds) comes from your site through the same address, as your site sends it, with its own caching. PlayerTwo’s servers near each player keep a copy of your game’s files (scripts, styles, pictures, models such as `.glb`, light maps, `.json`, `.wasm`, sounds, video), so a player loads them from close by rather than from your site: a year for a file whose name carries its build’s hash (`assets/index-D23Wy0G2.js`, as Vite names them), ten minutes for any other (`assets/arena.glb`), after which it is asked of your site again (a quick check when it hasn’t changed). So an update that keeps a file’s name reaches players within ten minutes; give a changed file a new name to have it there at once. Pages, redirects and errors are never kept. The same goes for a file fetched by a script or a tool rather than a browser (`curl`, Node’s `fetch`, a test runner): it comes through the same servers, kept the same way. A redirect within your site is followed at the same path here.
- **What it needs**: an https address with a name. Your own servers (an API, a multiplayer server) accept requests from `https://your-game.playertwo.cc`, as for a game hosted here ([your own servers](https://playertwo.plus/docs/hosting#code-servers)).
- **What doesn’t go through**: only reading a file goes on to your site. A form posted to it, or an API at your site’s own address, needs your game to call your site by its full address (with CORS), or leave this off. Sign-in pages that redirect (Google, X, Discord) don’t work inside any frame: use [PlayerTwo’s sign-in](https://playertwo.plus/docs/sdk/connect#accounts).
- **With it off**: your site itself plays in PlayerTwo’s player, at its own address. Updates are live at once too; for saves that follow players, trophies and PlayerTwo’s sign-in, add one script tag and turn on [Connect](https://playertwo.plus/docs/sdk/connect).

## Code changes

### Hosted here: none

Your export plays as it is. Its paths work as they do on any server, root-absolute ones too (`/assets/app.js`), and so do its own storage, workers, WebAssembly and audio. PlayerTwo adds one script first in each of its pages, the [game SDK](https://playertwo.plus/docs/sdk) in auto mode, which finds PlayerTwo around the game and keeps its saves going:

what PlayerTwo puts in your page's head

```
<script src="https://playertwo.plus/sdk/v1.js" data-p2-auto data-game="your-game"></script>
```

If your game already loads the SDK and calls `PlayerTwo.init()`, nothing changes: it gets the same answer. A query on a file’s address (`app.js?v=3`) makes no difference to which file is sent.

Each build has an address of its own, and PlayerTwo points your page’s import map (its imports and scopes) at it, so a module imported by name (`three/tsl`) and by a relative path (`./three.tsl.js`) is one module, as on any server. Load modules with `import` or `import()`: a `<script type="module">` your code adds to the page by a path of its own can load a second copy of a module your other code imports.

### Your own servers

A game hosted here talks to your servers (an API, a multiplayer server) from its own origin, `https://your-game.playertwo.cc`. Add it wherever your servers say which origins may call them: your CORS, and your WebSocket server’s check of the Origin header.

allowing the game's address

```
// your API (Express with cors): the game calls it from its own address on PlayerTwo
app.use(cors({ origin: ["https://yourgame.com", "https://your-game.playertwo.cc"] }));

// your WebSocket server: the same address, in its check of where a connection comes from
const ALLOWED = new Set(["https://yourgame.com", "https://your-game.playertwo.cc"]);
wss.on("connection", (socket, req) => {
  if (!ALLOWED.has(req.headers.origin)) socket.close(1008, "Not from the game");
});
```

To know who is playing, your servers check a signed identity from `p2.identity()`, as a game on its own site does: see [the identity](https://playertwo.plus/docs/sdk/connect#identity).

### Trophies and leaderboards

A few calls, once you have made the trophies and leaderboards in your studio. The game plays on without them anywhere else.

in your game

```
PlayerTwo.init().then(async (p2) => {
  await p2.trophies.unlock("first-win");          // the player sees the toast
  await p2.scores.submit("time-attack", 83400);   // a leaderboard you made in your studio
}).catch(() => { /* played outside PlayerTwo: the game carries on without them */ });
```

## Multiplayer

A game hosted here can be multiplayer with no server of your own: **PlayerTwo rooms** seat its players together, through the SDK it already has. It’s the choice a hosted game starts with, under **Multiplayer** when you submit it, and you can change it in your studio, under **Rooms**. A game that plays alone says **Single-player**; one with servers of its own says **Its own server**, and its servers learn who is playing from `p2.identity()` ([your own servers](https://playertwo.plus/docs/hosting#code-servers)).

1. Put the game on PlayerTwo, with the submit form or `p2 push`. Hosted games get the SDK automatically.
2. Write `const room = await p2.rooms.join({ mode: "duel", size: 2 })`, then `room.send(...)` and `room.on("message:move", ...)`. For smooth movement, `room.sync(object)`. Private codes and party rooms are one call each.
3. Test with two browser tabs on localhost: no account, no server.
4. Push. The rooms just work, your studio shows rooms and players live, and a release never mixes versions in a room.

to start, in your game

```
const p2 = await PlayerTwo.init();
const room = await p2.rooms.join({ mode: "duel", size: 2 });
room.send("move", { x: 3, y: 1 });
room.on("message:move", (move, from) => apply(from, move));
```

**Scripted rooms**, for games where cheating matters: put a `room.js` at your build’s root, and it runs on PlayerTwo’s servers, one copy per room and per build. It stays private: PlayerTwo takes it out of the build as the build goes live, and never serves it to players.

Joining, messages, the shared state, events and limits: [Rooms in the SDK docs](https://playertwo.plus/docs/sdk#rooms).

### Room code for a game on its own site

A game on its own site that PlayerTwo serves ([above](https://playertwo.plus/docs/hosting#follow)) has rooms as a game hosted here does, and its rooms can run your code too. Your site is read as it is, so the code doesn’t come from it: keep `room.js` (or your `room/` folder, and a `world.js`, code for your worlds alone: [the SDK](https://playertwo.plus/docs/sdk#rooms-world-code)) off your site and push it on its own, from the folder that has it. Nothing else goes, and nothing about your site changes:

in a terminal, or your CI

```
P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game --room
```

It is kept as a build’s is: checked by its hash, private, never served to players. Rooms opened from then on run it; rooms open on the code before play on with theirs until they end. Push again when it changes: each push is its own version, and the one before goes a day later. A game PlayerTwo keeps a build of carries its `room.js` in the build instead (`409 not-followed`).

## Saves

A game hosted here keeps its saves where it always does, in the browser’s localStorage and IndexedDB, at its own address. PlayerTwo keeps a copy of both in each player’s cloud saves and puts it back before the game runs, on any device they sign in on. No code needed.

- **When it goes up**: a few seconds after the game writes (at most twice a minute), and at once as the player leaves or closes the game, or presses **On your phone** to carry on playing there ([Continue on your phone](https://playertwo.plus/docs#accounts-phone): the phone’s game starts from what was just sent). Another device saving in between is answered by sending again on top of it: the newest write wins. At the start of a page load, the cloud’s copy wins.
- **What stays on the device**: keys starting `p2_ignore` or `p2-ignore`, the keys and databases you list in your studio, databases named for a cache (Unity’s `UnityCache`), and a database holding files (Blobs), which can’t be copied.
- **How much**: up to 2 MB of localStorage and 2 MB of IndexedDB a player. The largest keys and databases are left out until the rest fits, and your studio lists them.
- **Your own saves**: `p2.saves` keeps named slots in the player’s cloud saves, from any game ([the SDK](https://playertwo.plus/docs/sdk)). Turn the copy off in your studio if you would rather keep saves that way only.

### Offline copies

A player who owns your game (bought it, was given it, redeemed a key, or added it free: never in a free trial) can keep its web build in their browser and play it with no connection, from [PlayerTwo.plus/offline](https://playertwo.plus/offline) ([what players read](https://playertwo.plus/help#library-offline)). Nothing to do in your game. What it means for you:

- **Your copy protection decides** (Ship › Downloads, The PlayerTwo app): DRM-free and Launcher allow it; Ticket required doesn’t, as it asks that the game start only from the PlayerTwo app ([each level](https://playertwo.plus/docs/sdk#desktop-protection)). A game played from its own site can’t be kept, nor a build over 2 GB or 20,000 files.
- **What’s kept**: every file of the build playing when it was saved (not `room.js` or `world.js`), and its page with PlayerTwo’s part in it, in the player’s browser at your game’s own address, so its storage is the same as online. It plays from `/~<build>/` there, the build’s own address, so your relative and root-absolute paths work as they do online. A newer build reaches it when the player presses Update.
- **Saves sync only through the SDK’s copy**: what your game keeps in localStorage and IndexedDB, with the copy on ([above](https://playertwo.plus/docs/hosting#saves)), goes to the player’s cloud saves when they’re back online. `p2.saves` and every other call answer `offline` while there’s no connection (`p2.me()` still says who is playing), so keep what you save that way on the device too and put it when a call succeeds. Saves kept anywhere else (cookies, the Cache API, your own server) don’t sync.
- **Online modes need a connection**: rooms, your own servers, trophies, leaderboards and buying. The player is told so before they play; offer what works alone.
- **Files from elsewhere** (a CDN, fonts from another site, your own servers) aren’t kept: a game that needs one to start won’t start offline.
- **The licence**: PlayerTwo signs one for each copy (a JWT, RS256, typ `p2-off`), good for 14 days and made again whenever the player’s browser is online with PlayerTwo; the copy plays only under it. A player whose game leaves their library can’t renew it.
- **Reserved at your address**: `/~p2/` (the keeper of copies) and a service worker at `/~`, which answers only pages and files under `/~`, whether your game’s own [service workers](https://playertwo.plus/docs/hosting#serving-sw) are on or off; one of your own at `/` works as before once you turn them on.

## Unity, Godot and SharedArrayBuffer

### Unity

Export for WebGL and push the folder with `index.html` at its top. Compressed builds work as they are: a file ending `.br` or `.gz` is sent with its encoding, so Unity’s decompression fallback isn’t needed. PlayerPrefs and files under `Application.persistentDataPath` follow the player; Unity’s download cache stays on the device. Trophies, leaderboards, saves, the store and rooms from C#: [PlayerTwo’s Unity plugin](https://playertwo.plus/docs/sdk/engines#unity).

### Godot

Export for the Web. Files under `user://` follow the player. Godot 4 with threads needs SharedArrayBuffer (below); since Godot 4.3, a build exported without threads needs nothing. Trophies, leaderboards, saves, the store and rooms from GDScript: [PlayerTwo’s Godot add-on](https://playertwo.plus/docs/sdk/engines#godot).

### SharedArrayBuffer

A page has SharedArrayBuffer (threads in WebAssembly) only when it is cross-origin isolated. Turn **Cross-origin isolation** on in your studio: your game’s pages then say so in their headers (COOP and COEP, and Document-Isolation-Policy, which isolates the game’s frame on its own). Files your game loads from other sites then need CORS or a Cross-Origin-Resource-Policy header; choose **credentialless** to let plain ones load, without cookies.

Chrome and Edge isolate the frame today. In other browsers SharedArrayBuffer isn’t there yet inside a frame, so export without threads where your engine can.

## Pushing a build

The tool is one file, [p2.mjs](https://playertwo.plus/cli/p2.mjs), with nothing to install. It sends only the files PlayerTwo doesn’t have yet, eight at a time, picks up where it left off if it is stopped, and makes the build live once every file has arrived (and it holds no secret key: [keys in your build](https://playertwo.plus/docs/hosting#keys)). Players get the new build on their next page load; a page already open keeps its own to the end. A public game’s build is checked automatically first ([the review](https://playertwo.plus/docs#dev-review)): until your studio is on the fast track the tool says **Being checked**, players and testers keep the build they have while your team plays the new one (Try it in Builds), and it goes live by itself once it passes, usually in a few minutes.

in a terminal, or your CI

```
# once: the tool (Node 20 or later), and an agent key from your studio
curl -fsSLO https://playertwo.plus/cli/p2.mjs

# then, each time: the folder your engine exported
P2_AGENT_KEY=p2_agent_... node p2.mjs push ./build --game your-game --version 1.4.0
```

what it says

```
Hashing 2,914 files (412.6 MB)...
Build 6f1d0c9a2b7e4f3a8c5d1e0b: sending 38 files (21.4 MB); 2,876 files PlayerTwo has already.
  sent 38 of 38 files, 21.4 MB of 21.4 MB
Live: https://your-game.playertwo.cc/ (build 1.4.0)
```

- `--site`, or `P2_SITE`: where to push. Leave it out: the tool asks PlayerTwo (playertwo.plus) and pushes to the address PlayerTwo says it is live at (`/api/v1/status` names it), so it keeps working if the address changes.
- `--entry`: the page the game opens at, if it isn’t `index.html`.
- `--force`: push even though the [check it does first](https://playertwo.plus/docs/hosting#check) found something that would break. `--ignore <ids>` leaves out just those finds.
- `--version 1.4.0`: what the build is called, in your studio (“Live build 1.4.0”), its list of builds, its testers’ notice and the version email its players get. Up to 32 characters: letters, digits, dots, dashes, plus signs and spaces, starting with a letter or a digit (`1.4.0`, `2.0 beta`, `v1.3.2+hotfix`); anything else is refused before anything is sent (and by PlayerTwo, `422 bad-version`). Left out, the build is called by its number in the game’s builds: its first is 1, the next 2, and so on, every build counted once it is ready, never reused (builds from before versions were kept were numbered in the order they came). It needn’t be new or in order: it is a label. The same files pushed again with another version rename that build. Not with `--room`.
- `--note "What changed"`: a few words on the build (up to 1,000 characters), shown with it in your studio. Add `--post` to put the note on the game’s Updates too, as a release post, once the build is live; its first line is the post’s title.
- `--testers`: to the game’s testers first. Its players keep the build they have; you, your team and your testers play this one from its page, as a test, and each tester is told it’s up. Make it live from the list of its builds when it’s ready (or stop testing it). A newer one takes its place. For a game that is out; before its day, its testers play its build anyway. Its online play works for them too: matches as any build’s, and a world game’s [worlds](https://playertwo.plus/docs/sdk#rooms-worlds) as their own copy of each, kept apart from the players’.
- Left out: `.git`, `.DS_Store` and the like, and symbolic links (it says which).
- The game must be on PlayerTwo first: submit it with a zip, then push. A game already played from its own site can be pushed too: the push makes it hosted here.

**Its builds**, in your studio under **Where it plays**, list every build it has played that is still kept: each for 30 days after another took its place, and the last 20 always. Each says its version (“Build 1.4.0”, or “Build 12” by its number), who sent it (you, or which agent key), its size, how many files changed against the build before, its commit and note, and how many players are on it now. **Try it** opens a build in a tab of its own without making it live; **Make live** rolls back (or forward) to it, and players get it on their next page load; **Name it** gives it a version, or another one (a GitHub commit’s build comes in by its number; nobody is told). The one out to its testers says **Testers**, with **Make it live** and **Stop testing**. An upload can go to them first too (**To testers first**, as you save the page with a new zip), and so can a linked repository’s commits (**GitHub pushes go to testers first**). Your agent can do the same with its key: the MCP tools list_builds, make_build_live and name_build, or `GET`, `POST` and `PATCH` (`{ key, version }`) `/api/v1/agent/games/<slug>/web/builds`. A zip from the form takes a version in the field under it (named as the page saves), and an agent’s upload_web_build (`POST /api/v1/agent/builds`) takes `version` too, by the same rule.

### Checking it first

`node p2.mjs check dist` reads the folder a push would send, by the push’s own rules, and says what would go wrong on PlayerTwo, where, and how to fix it. It needs no agent key and no network, sends nothing and changes nothing. With no folder named it checks the one you are in, or the build in it when that is your project. Every push does it first by itself (since the tool’s 1.13.0).

what it says

```
$ node p2.mjs check dist
Checked ./dist: 214 files, 38.2 MB, in 0.6 s.

  ERROR    index.html loads assets/main.js, which isn't in the build.
           in index.html:12
           PlayerTwo answers 404 for it, so what needs it doesn't work.
           Build again, add the file, or correct its address.

1 error, 0 warnings. Fix the errors before you push.
```

_What it finds_

| Id | What | Level |
| --- | --- | --- |
| `no-page` | No index.html (or --entry page) at the top; it names the folder that looks like the build | Error |
| `unbuilt` | The project given for its build: a page that loads .ts, .tsx or .jsx, or a template not filled in | Error |
| `missing` | A file that a page, a style sheet, a module's import or a .gltf names isn't in the build | Error for a script, a style sheet or an import of the first page; else a warning |
| `maybe-missing` | Names in the code that look like files and aren't there, all in one find | Warning |
| `case` | A name whose capitals differ from its file's: fine on a Mac, a 404 here | Error; a warning in code |
| `base` | Built for a site where the game sits in a folder (/my-game/assets/...): here it is at the top of its own address, so paths from / work only from there | Error |
| `bare-import` | A package imported by its name with no import map | Error |
| `insecure` | http:// or ws:// addresses the game loads | Error for a script or a style sheet of the first page; else a warning |
| `localhost` | An address on your own computer or network, or a tunnel to it (left out when the file itself looks whether it is on localhost) | Error for a script or a style sheet of the first page; else a warning |
| `file-address` | A file:// path | Error for a script or a style sheet of the first page; else a warning |
| `too-many`, `too-big`, `file-too-big`, `bad-name` | Over the [limits](https://playertwo.plus/docs/hosting#limits), or a file name PlayerTwo can’t serve | Error |
| `page-size` | A page over 10 MB | Warning; an error past 16 MB |
| `private` | A .env file, a private key or a key store (named, never printed) | Error |
| `keys` | A secret key, by [the same list](https://playertwo.plus/docs/hosting#keys) as PlayerTwo’s own check: its kind, file and line, never the key | Error; never stops a push |
| `shop` | A payment service or a donation page outside PlayerTwo, by [the shop rule](https://playertwo.plus/developer-terms#shops)’s own list | Error; never stops a push |
| `hosts` | [Outside hosts](https://playertwo.plus/docs/hosting#serving-hosts) to name in your studio: scripts from, connects to | Warning |
| `service-worker` | It registers one: [off until you turn it on](https://playertwo.plus/docs/hosting#serving-sw) | Warning |
| `isolation` | It uses [SharedArrayBuffer](https://playertwo.plus/docs/hosting#engines-sab): turn on Cross-origin isolation | Warning |
| `camera`, `features` | The camera (turn it on in your listing), or what a game’s frame isn’t given: location, MIDI, USB and Bluetooth devices, the file picker, VR and AR | Warning |
| `viewport` | No viewport tag in the first page | Warning |
| `source-maps`, `extras` | Source maps; packages, sources and settings that don't belong in a build | Warning |
| `heavy`, `models`, `pictures`, `sounds` | Over 50 MB, 3 MB of plain `.glb`, 5 MB of large `.png`, 2 MB of `.wav` | Warning |

- **Before a push**, an error stops it with nothing sent. `--force` pushes anyway; `--ignore missing,viewport` leaves finds out by their ids (both commands take it). Warnings are a line each. A key or a payment link is said but never stops the push: PlayerTwo checks those itself once the build is there, and knows the ones it was told are fine. The weight is left to the push’s own [tips](https://playertwo.plus/docs/hosting#push-tips). A check that fails never holds a push, and before a push it reads for 20 seconds at most. `--room` and `--platform` pushes aren’t checked.
- **Exit code**: 0 with no error, 1 with one, 2 when the folder can’t be read.
- **What it reads**: pages, scripts, style sheets, JSON and other text, up to 32 MB a file, 512 MB and a minute in all (it says when it read only part). Pictures, sounds and wasm go by name and size, so a key or a payment service inside a Unity or Godot data file is found by PlayerTwo’s own check, not this one. Your room’s code (`room.js`, `room/`, `world.js`) isn’t read: it runs on PlayerTwo’s servers, not in the page. Addresses a game makes up as it runs aren’t seen.
- **`--json`** answers for your agent, every find with its id, level, words and up to 20 places:

--json

```
{ "ok": false, "folder": "/you/game/dist", "entry": "index.html", "files": 214, "bytes": 40055603,
  "read": { "files": 9, "bytes": 2310442, "partial": false }, "ms": 604, "errors": 1, "warnings": 0,
  "findings": [{ "id": "missing", "level": "error", "count": 1,
                 "what": "index.html loads assets/main.js, which isn't in the build.",
                 "why": "...", "fix": "...", "docs": "https://playertwo.plus/docs/hosting#check",
                 "where": [{ "name": "assets/main.js", "file": "index.html", "line": 12, "col": 1 }] }] }
```

### Tips in the answer

A push’s answer can carry `tips`: up to three things worth fixing, each with what to do (`say`) and its card on the [Dev Sheet](https://playertwo.plus/dev-sheet) (`card`, `url`). The tool prints them after the build is live, and your agent gets them in the same answer; `upload_web_build` answers with those about its files. A tip never holds a build, none come when there is nothing to say, and each is said once a day for a game.

- **froze**: 3% or more of your game’s players in the last 14 days hit a freeze (20 players at least).
- **phones**: it runs under 30 frames a second on real phones (30 sessions at least).
- **models**: 3 MB or more of `.glb` files with none of glTF’s compressions in them (the 8 largest are looked at).
- **sounds**: 2 MB or more of `.wav`.
- **pictures**: 5 MB or more of `.png` files over 500 KB each.
- **twice**: 2 MB or more of files that are in the build more than once.

The first of the last four also says when the build is over 50 MB, which phones and tablets are told before Play. What your players hit comes first, then what weighs most.

### Smaller 3D models

```
node p2.mjs shrink dist              # says what each model would save, and changes nothing
node p2.mjs shrink dist --write      # replaces the files in dist
node p2.mjs shrink dist --meshopt    # smaller still, for one line in your game (it prints it)
```

It takes a folder or one `.glb`, needs Node 20.9 or later and no agent key. The first run fetches its two libraries ([meshoptimizer](https://github.com/zeux/meshoptimizer) and [sharp](https://github.com/lovell/sharp), about 20 MB) into `~/.cache/playertwo`, never into your game. Give it your built folder, not your sources: `--write` replaces files.

- **With nothing changed in your game**, a model’s pictures become WebP, which three.js reads by itself, and those over a cap are made to fit (`--color`, 2,048 pixels on the shorter side; `--normal`, 1,024, for normal, roughness and metalness maps). Pixel art, palettes and small pictures are kept to the last pixel.
- **With `--meshopt`**, geometry and animation are packed as well, and your loader needs `loader.setMeshoptDecoder(MeshoptDecoder)`, with `MeshoptDecoder` from `three/addons/libs/meshopt_decoder.module.js`. Every vertex keeps its place, so code that reads, merges or instances a model’s geometry still works.
- **Nothing is lost**: the model’s names, empty nodes, materials, clips and extras are never written anew, and each new file is read back and compared with the old one. One that differs in anything else is left alone, and the part named.
- **Left alone**: models under 50 KB or with less than 5% to save, ones it has done before, `.gltf` files and models with parts in other files, Draco geometry, KTX2 pictures, and anything behind a link.

On 39 models from PlayerTwo’s own games it saved 16% with nothing changed and 38% with `--meshopt`, from nothing at all for models already packed to 58%. It is proven with three.js; other engines’ loaders are untested. `--json` answers for your agent.

### The three calls

The tool makes three calls, which your own scripts can make too, with your agent key. First the list of files, each with its size and SHA-256; the answer names the build and the files to send, each with where to send it:

1. the list

```
POST https://playertwo.plus/api/v1/agent/games/your-game/web
Authorization: Bearer p2_agent_...
{ "entry": "index.html", "version": "1.4.0",
  "files": [{ "path": "index.html", "size": 1841, "sha256": "9f2c...", "type": "text/html" }, ...] }

200 { "build": "6f1d0c9a2b7e4f3a8c5d1e0b",
      "upload": [{ "sha256": "9f2c...", "method": "PUT", "url": "https://...", "headers": { ... } }, ...] }
```

Then each of those files, as it is, to its `url` with its `method` and `headers`. The addresses last six hours; ask again with the same list for fresh ones (files already sent aren’t asked for again). Last, the build is checked and made live:

3. done

```
POST https://playertwo.plus/api/v1/agent/games/your-game/web/6f1d0c9a2b7e4f3a8c5d1e0b/done

200 { "live": true, "url": "https://your-game.playertwo.cc/", "version": "1.4.0", "keys": { "state": "clean" } }
200 { "live": false, "reviewing": true, "testers": true, ... }  # a public game, a studio not on the fast track: being
                                                           # checked; live by itself once it passes (/docs#dev-review)
409 { "code": "keys-found", "build": "6f1d...", "findings": [...] }  # a secret key in it: held (#keys)
409 { "code": "missing", "missing": ["path", ...] }       # some never arrived: ask again
422 { "code": "mismatch", "mismatched": ["path", ...] }   # not what the list said: push again
409 { "code": "finished" }                                 # another ask finished it meanwhile: see your builds
202 { "checking": true, "retry": 5 }                       # with the header x-p2-wait: 20, a check still going after
                                                           # 20 s: ask again in `retry` seconds for its answer
# A big build takes minutes to check; asking again meanwhile waits for the same check and answers as it does
# (an answer given is the same for ten minutes). Without x-p2-wait the answer comes when the check is done.
```

## Keys in your build

A web build’s files are public: whoever plays your game can open every one of them, its scripts and data and its packed files too. So a secret key in a build is anyone’s to use, and every build is read for one before it can go live.

- **What’s looked for**: AI services’ keys (OpenAI’s `sk-proj-` and `sk-`, Anthropic’s `sk-ant-`); Stripe’s secret and restricted keys (`sk_live_`, `rk_live_`; a test key, `sk_test_`, as a low-risk find); AWS access keys (`AKIA`, `ASIA`; low risk alone, high with their 40-character secret beside them); private keys (`-----BEGIN ... PRIVATE KEY-----`, and a Google service account’s `"private_key"`); GitHub tokens (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`); Slack tokens (`xoxb-` and the like); X (Twitter) app bearer tokens; Discord bot tokens; SendGrid (`SG.`), Twilio (`SK` and 32 hex) and Mailgun (`key-`) keys; a Supabase service key (a JWT whose role is `service_role`, and `sb_secret_`); and PlayerTwo’s own agent keys (`p2_agent_`) and game keys (`p2g_`).
- **Not looked for**, because they’re made to sit in a web page: Stripe’s publishable keys (`pk_live_`, `pk_test_`: they can only start a checkout), Firebase’s and Google’s browser keys (`AIza...`: restrict each to your game’s address and APIs in Google’s console), and Supabase’s anon and publishable keys (keep row-level security on). A placeholder (`sk-xxxx`, `YOUR_API_KEY`, AWS’s own example key) is never a find.
- **What’s read**: every file but pictures, sound, video, fonts and models; packed ones inside (`.gz`, `.br` and Unity’s `.unityweb`), so a key in your C# or GDScript shows up in the build’s data. Not your room code (`room.js`, `world.js`, a `room/` folder): PlayerTwo’s servers run it and never serve it. Each file up to 512 MB unpacked, 3 GB and 3 minutes a build; a file read before, in any of your builds, isn’t read again, so a push of a build that changed a little is read in moments. A build past that goes with what was read, and says so (`keys: { state: "partial" }`); the rest is read later.
- **When**: before a build becomes your game’s or its testers’: a push, an upload, a GitHub commit, **Make live**, **To testers first**, a page saved with a new build, a new game.

### Held, and going live

- **Held**: a build with a key in it isn’t made live, nor sent to its testers, and is kept. The push answers `409 keys-found` with each find (`findings: [{ id, rule, label, severity, file, line, masked, revoke? }]`), the key masked to its first and last four characters; an upload or a page saved answers the same. The game’s owner and admins, and whoever pushed it, get a notice and an email naming each file and line, once a build. The full key is never kept, logged, emailed or shown: only its SHA-256 and the masked form.
- **`409 keys-checking`**: a big build is still being read, on a press that doesn’t wait for it (a page saved, Make live, To testers first: up to 45 seconds). Try again in a minute; nothing is lost. A push waits for its read.
- **To go live**: push a build without the key. Or, for a key that really is meant to be public, the game’s owner or an admin marks it so in the studio, under the notice on the game (after a warning; kept with who and when; never with an agent’s key), then presses **Make it live** (or pushes the same files again). A key marked public doesn’t hold that game’s builds again.
- **A PlayerTwo key** is never public: revoke it in your studio (under Agents, or the game’s keys) and make a new one. One already revoked doesn’t hold a build. PlayerTwo doesn’t revoke it for you: the studio decides when its servers and tools move to the new one.
- **A game on its own site** is read once a day (its page and its own scripts). Nothing is held, since PlayerTwo doesn’t host it; its team is told of a key found there.

a build held for a key

```
409 { "code": "keys-found", "build": "6f1d0c9a2b7e4f3a8c5d1e0b",
      "error": "This build has a secret key in it: a Stripe secret key (sk_l…7d2F) in config.json, line 4. ...",
      "findings": [{ "id": "<the key's SHA-256>", "rule": "stripe-secret", "label": "a Stripe secret key",
                     "severity": "high", "file": "config.json", "line": 4, "masked": "sk_l…7d2F" }] }

$ node p2.mjs push ./build --game your-game
Held: build 6f1d0c9a2b7e4f3a8c5d1e0b has a secret key in it, and a web build's files are public:
  a Stripe secret key (sk_l…7d2F) in config.json, line 4
```

### Keeping a secret

Revoke a key that went out where it was made, make a new one, and keep it on a server; the game asks the server, never the service itself:

- **[A feed](https://playertwo.plus/docs/sdk#feeds)**: outside data PlayerTwo fetches for your game on a clock (an API’s answers, a daily challenge, a leaderboard elsewhere), with your secret in its headers, kept by PlayerTwo and never sent to a player. No server of your own.
- **Your own server**: the game calls it, and it calls the service with the key. It knows who is playing from `p2.identity()` ([the identity](https://playertwo.plus/docs/sdk/connect#identity)); allow your game’s address ([your own servers](https://playertwo.plus/docs/hosting#code-servers)).
- **[A call with a secret](https://playertwo.plus/docs/sdk#secret-calls)**: a call made for one player (an AI model, a translation), set up by your agent; `p2.calls.run(name, data)` has PlayerTwo make it with your secret, for signed-in players, within the limits and the daily cap you set, logged for you. No server of your own.

A secret given to PlayerTwo, a feed’s or a call’s, is sealed as it is kept and never read back, by anyone, your agent included.

## From GitHub

Link a public GitHub repository to a game, and every commit to its branch goes live on PlayerTwo a couple of minutes after you push it, with nothing to run. In your studio, open the game’s **Where it plays**, then **Update it from GitHub**: give the repository (its address, or owner/name), the branch (its default one if left empty) and the folder that holds the built game, the one with its `index.html` (empty for the top).

- **A new game already on GitHub Pages:** paste its site’s address in the submit form’s first step, **Import**. Its page fills from the site and the repository, the branch GitHub Pages serves it from is its build at once, and once it’s live it is linked here by itself ([Bringing a game over](https://playertwo.plus/docs#dev-import)).
- **At once:** the branch’s latest commit becomes the game’s build, so a wrong folder is said before anything changes. Linking a game played on your own site makes PlayerTwo host it from the repository.
- **Then each commit:** PlayerTwo looks at the branch every two minutes, and each new commit becomes the build, as a push does: players get it on their next page load. It is called by its number in the game’s builds; name it in its list of builds (**Name it**), or push from an Action with `--version` (below) to name each one as it goes up. A commit that leaves the game’s files as they were (a README, say) changes nothing.
- **A commit that can’t be a build** (no `index.html` in the folder, too big) leaves the game playing the build it had; you’re told in your notices and in the studio, and the next commit is tried as it comes. **Update now** looks at once and tries again.
- **Files kept with Git LFS** are only in GitHub’s archive of a commit once _Include Git LFS objects in archives_ is on, in the repository’s settings.

### A game that needs building

Commit the built game, or let a GitHub Action build it into a branch of its own, as GitHub Pages does with `gh-pages`, and link that branch:

the Action

```
# .github/workflows/player-two.yml: build on every push to main, into the branch PlayerTwo follows
name: Build for PlayerTwo
on: { push: { branches: [main] } }
permissions: { contents: write }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npm run build          # your build: it ends with the game in dist/
      - uses: JamesIves/github-pages-deploy-action@v4
        with: { branch: player-two, folder: dist }   # then link branch player-two, folder empty
```

### A private repository

PlayerTwo reads public repositories only, the way git itself does, with nothing to sign in to. A private one pushes its build from an Action with the tool and an agent key kept as a repository secret:

the Action

```
# .github/workflows/player-two.yml, for a private repository: the Action pushes the build itself
name: Push to PlayerTwo
on: { push: { branches: [main] } }
jobs:
  push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npm run build
      - run: curl -fsSO https://playertwo.plus/cli/p2.mjs && node p2.mjs push ./dist --game your-game
        env: { P2_AGENT_KEY: ${{ secrets.P2_AGENT_KEY }} }   # an agent key from your studio, as a repository secret
```

The push [checks the build first](https://playertwo.plus/docs/hosting#check), so an error in it fails the run with the file and line in its log, and nothing is sent. `--ignore <ids>` leaves out a find you know is fine; `--force` pushes whatever it finds.

### Releases as downloads

A linked game can take its downloads from the repository’s releases too: tick **Its releases are its downloads**. Within ten minutes of a release being published (not a draft or a pre-release), its file for each system is brought into the game’s downloads as its full game, with the release’s tag as its version (`v1.2.0` becomes 1.2.0):

- **Named for the system:** a file with `windows` or `win64` in its name (or an `.exe`, `.msi`) is the Windows download; `mac`, `macos`, `osx` (or a `.dmg`, `.pkg`) the Mac one; `linux` (or an `.AppImage`, `.deb`, `.rpm`) the Linux one. Where several fit, a `.zip` is taken for Windows, a `.dmg` for Mac and an `.AppImage` for Linux.
- **Checked as an upload is:** up to 2 GB each, they wait for the virus check and PlayerTwo’s look before players can get them, and you’re told in your notices what came in and what was left out.
- **Once each:** a release already brought in isn’t brought in again; the next one is.

## How it's served

- **One build a page load.** The page is never cached; each file it asks for comes from that build’s own address (`/~<build>/...`), cached for a year, since a build’s files never change. A new build is a new address, so no page load mixes two.
- **Played in PlayerTwo’s player only.** Only PlayerTwo can frame the game, and a visit to its address goes to its page here, where saves, trophies and friends work. A free game can be played at its own address too: turn that on in your studio.
- **Its files are its own.** They are sent to the game’s own pages and to tools, never to another site. Ranges are answered, for audio and video.
- **Taken down, cleared.** When PlayerTwo takes a game down (the content policy, the law), every answer at its address tells the browser to clear what the game kept there: its storage, caches, service worker and a copy kept to play offline. A game you archive or take down yourself keeps playing there for the players who have it, with their saves and copies.

### Outside hosts

Your game’s pages may load scripts from its own address, PlayerTwo’s and the outside hosts you name, and connect only to those. Name them in your studio, under the game’s **How it’s served**, **Outside hosts** (or with your agent: `PATCH /api/v1/agent/games/<slug>/web/settings`, set_web_settings). It keeps what PlayerTwo checked the same as what runs: a build that loads its code from elsewhere as it plays could become anything later.

- **Scripts from**: the https origins your pages load scripts from, a CDN say: `https://cdn.example.com`.
- **Connects to**: the https or wss origins your game talks to, your multiplayer server or your API: `wss://play.example.com`. Your servers still need to accept your game’s address ([your own servers](https://playertwo.plus/docs/hosting#code-servers)).
- **The rules**: an origin, with no query or IP address, and no path (a browser drops a source’s path once a load is redirected, so a path would promise less than it says: name the host); `https://*.example.com` for every subdomain of it (one leading `*.`, never of a platform, a tunnel or a country suffix everyone’s sites share, nor of a name under one, like `*.vercel.app`, `*.s3.us-east-1.amazonaws.com`, `*.co.uk` or `*.kyoto.jp`: name your own host there, as `https://*.your-game.co.uk`); up to 20 in each list, 100 characters a host and 800 in all. Refused with `422`: `bad-host`, `too-wide`, `own-host` (PlayerTwo’s own, allowed already), `too-many-hosts`.
- **Allowed already**: PlayerTwo’s own addresses (the SDK, rooms, its file store: players’ pictures), Google Fonts, anything from your game’s own address or made in the page (`data:`, `blob:`), and the hosts your build named when PlayerTwo read every live build on December 3, 2026 (your studio lists them).
- **Until December 11, 2026, nothing is blocked.** Your pages carry the policy report-only: browsers tell PlayerTwo what it would have blocked, and players see no difference. An enforced policy follows, made from those reports: a host you haven’t named will then be blocked, and inline scripts and `eval` may be too where no game needs them. Name every host your game uses now.

### Service workers

Off unless you turn them on: at your game’s address a request for a service worker’s script is answered `404`, so `navigator.serviceWorker.register()` rejects; catch it and play on. If your game needs one (an engine’s offline mode, say), turn **Service workers** on under How it’s served (`serviceWorker: true` from your agent), from the next page load. PlayerTwo’s own worker for [offline copies](https://playertwo.plus/docs/hosting#offline) works either way.

### When it can't be played

A game players can’t play leaves the store’s lists until it plays again: the store and the room, the Top 10, search, the Plaza, the featured game, collections and PlayerTwo’s emails. Its own page stays up, with its Wishlist button in place of Play.

- **Nothing to play.** No web build of its own that finished uploading (none, or one that is another game’s, or whose files are gone), no address it plays at, no download (live or waiting for PlayerTwo’s look) and no App Store or Google Play link. Out of the lists at once; its page says **Coming soon**. Back within minutes of having something to play.
- **What it plays fails.** Each hour PlayerTwo opens every game in the store as a player’s frame does, at a minute that changes every hour: a hosted or followed game at its own address here, a game on its own site at that address, with the user agent `PlayerTwo play check`. A `404`, `410` or `5xx` (or, for your own site, no answer within 8 seconds) is a failure, and is tried again about a minute later: it counts only if that fails too. A `401`, `403`, `429`, any other `4xx`, a bot wall’s challenge and a TLS error count for nothing. **Three counted failures in a row, each an hour or more apart**, take it out of the lists, and its page says it can’t be played right now; players who have it can still press Play and try it.
- **Back** on the first good check, at once: within about two hours of a fix (its check’s minute changes every hour). A new build (a push, a commit, a roll back, an upload) or a new address is checked on the next turn, within minutes; **Check again** on the game’s Overview in your studio checks now (6 an hour a game; `POST /api/v1/games/<slug>/playable`, any member of its team). A game whose site answers three checks running with a bot wall’s challenge or a `429` is let back too (a plain `401` or `403` isn’t: it may refuse players too). PlayerTwo can also put one back by hand.
- **You’re told** once as it leaves the lists, with what failed and how to fix it, and once as it comes back (in PlayerTwo and by email, to the studio’s owner and admins).
- **Its featured week**, if one is running, ends early, with the hours it didn’t use back. One waiting keeps its place but doesn’t start (the next week goes first, and it doesn’t count toward the queue being sold out); you’re told once that it waits, and it starts once the game plays again. Held 7 days, it is cancelled with all of it back; cancel it yourself meanwhile for all of it back. A week can’t be booked for it until it plays (`409 unplayable`).
- **Not checked**: a game with a live download, a raise not on sale, a game not out yet, and a game not in the lists. A download waiting for PlayerTwo’s look or an App Store or Google Play link keeps a game from having nothing to play, but a web build or a site it also has is still checked.

## A free trial

A game that costs money and plays here can let players try it before they buy it: on its page in the editor, **Price**, its **Free trial**, from 15 minutes to 2 hours, half an hour for a new game unless you choose otherwise (also in your studio, with how many tried it and bought it; an admin of your studio can set it too; a developer on your team can’t, as with its price). Players see it as a demo: **Play demo** with its length beside Buy wherever the game is (the room’s big screen, the store’s spotlight, its page and its bar), then the time they have left, until it’s used up; its card in the store says **Demo** and its length, and it joins the store’s Try before you buy.

- **The whole game, once.** A player who doesn’t own it plays the build players get, in PlayerTwo’s player, with its saves, trophies and services; one trial a player.
- **A game on its own site** can have one too. Served through PlayerTwo, its play link runs out with the trial. Played from its site as it is, the trial is PlayerTwo’s, as its price is: the time counts in PlayerTwo’s player, which closes the game when it’s up, while the site stays as open as you keep it.
- **Only the time it’s open counts, and PlayerTwo counts it.** The player’s page checks in every thirty seconds, and PlayerTwo pays for the next minute and a half of play each time; the game plays only as long as it’s paid for, so a page that stops checking in stops the game instead of stretching the trial. A computer left asleep uses nothing, and closing the game gives back what was paid and not played. They can stop and come back until it’s used up.
- **When it’s up,** the game’s last saves go up, it closes, and the player is offered Buy. What they saved carries on when they buy it. Its play link and its session run out with the trial: the session answers the game (saves, trophies, scores) only while its time is paid, and a minute after for its last saves. There’s nothing to change in the game.
- **In the studio,** how many players tried it, and how many of them have it now.

**An offer when it ends.** When a player’s trial runs out they can get a price of their own, to turn a demo into a sale: a share off for a while, set in your studio under the game’s **Free trial**, **Offer when the trial ends** (`GET`/`PUT /api/v1/games/<slug>/offer`, `{ on, percent, hours }`; `?studio=1` on the GET for your settings and counts). Your studio’s owner or an admin sets it, as the price.

- **On or off, how much, how long.** 10% to 50% off (20% unless you choose), for 12 to 168 hours (48 unless you choose; the studio offers 24, 48, 72 hours and 7 days). Off for your games until you turn it on (on by default only for PlayerTwo’s own studio’s games). A change is for offers made from then on: one already made keeps its share and its end. Out of range: `422`.
- **Where the player sees it.** As the game closes with Buy, the share off, the price and the time left, ticking; on its page where Play demo was, a gold share off and the time left, which opens the checkout; at checkout, taken off by itself as **Your offer**. It’s paid through the normal checkout, and the sale is split as any other.
- **Its rules.** Once a player and game, ever (a second trial, a second visit or a guest’s demo brings none), for that player alone (a code only they can use; nobody else can type it), for buying it for themselves (never a gift), used once. It doesn’t stack with a sale or one of your codes: the lower price wins. It isn’t in your list of codes, nor counted toward its fifty.
- **The sales rules hold.** No offer is made within 30 days of your price going up, and one made before a rise ends with it, so a discount can’t be made by raising the price first. None while the game is free to keep, before it’s out, for a demo, a game taken down or archived, or a player who already has it.
- **A guest’s demo** (from a card on X, or in Instagram’s browser): a guest who used it up gets the offer once they sign in and their play comes to their account.
- **In the studio,** how many were offered, how many are open now, and how many players bought it with one.

## On a phone

Which way a phone holds your game is yours to say, on its page in the editor under **On a phone** (`orientation` in a draft): **Landscape**, **Portrait** or **Either way** (`"landscape"`, `"portrait"`, `"any"`). A game that says nothing is played sideways.

- **In PlayerTwo’s player.** On a phone the game has the whole screen. Where the browser can (Android’s Chrome), the screen is locked the way your game plays. Where it can’t (Safari on an iPhone, and Instagram’s and X’s own browsers, which never turn), a landscape game held upright is turned a quarter inside the window: your page sees a landscape window, touches arrive where it draws them, and the player turns the phone to play. An “either way” game is never turned.
- **Its own app on a home screen.** Every game’s page is a web app of its own (`/game/<slug>/manifest.webmanifest`): its name, its art as the icon (`/game/<slug>/icon`), full screen, held the way it plays. Opened from the home screen it goes straight into the game for a player who has it, or who is signed in and it’s free. On a phone the page has a Home screen button that says how for the browser it’s in, and the first time a player presses Play on your game there (not opened from the home screen) the same sheet comes up first, once a game, with Play now under it: it never stands between them and the game for more than a tap. In an app’s own browser (Instagram, X, TikTok) it never comes before Play: it comes once the game closes, once a game, and says how to open the page in the phone’s browser, where it can be added. A party following its leader into your game skips it.
- **Best on a computer.** A game that plays best with a keyboard, a mouse or a controller can say so under **On a phone** (`bestOn: "computer"` in a draft): a phone’s player is told as it opens, for 9 seconds, and plays on. PlayerTwo says the same by itself when the game’s real players play it far shorter on phones than on computers ([when](https://playertwo.plus/docs#pages-best-on)), and takes it off once the gap closes; its studio can turn that off in the game’s Overview ([Best on a computer](https://playertwo.plus/docs#dev-best-on)).
- **Your own upright screen still works.** A landscape game that shows “turn your phone” when its window is upright never shows it in a turned frame (the window it sees is wide), so keep it for players who open your game on its own site.
- **What your game’s frame may use** in PlayerTwo’s player: full screen, gamepads, sound without a tap first where the browser allows it (`autoplay`), the clipboard, sharing, the microphone (voice chat), the camera when you turn **Camera** on in your listing ([p2.camera](https://playertwo.plus/docs/sdk#camera)), and keeping a phone’s screen on (`navigator.wakeLock.request("screen")`, for a long match with no touches: a fight against a CPU on a pad). Ask for the wake lock when play starts and let it go at a menu; the browser drops it by itself when the tab is hidden.

## In Discord

PlayerTwo’s Activity in Discord plays games hosted here inside Discord: a player opens it in a voice channel (the Activities button, or the PlayerTwo bot’s Play in Discord), is signed in as their Discord account, and picks a game. It plays the build PlayerTwo keeps, through Discord, with the SDK as on PlayerTwo. A game on its own site doesn’t play there yet. What is different inside Discord:

- **Storage.** Your game has an origin of its own that no other page shares, and no browser storage of its own: `localStorage` and `sessionStorage` work, kept in the page while it plays, and PlayerTwo copies `localStorage` to the player’s cloud saves and puts it back the next time, as on PlayerTwo ([Saves](https://playertwo.plus/docs/hosting#saves)). Cookies, IndexedDB and service workers don’t work; keep what must last in `localStorage` or `p2.saves`.
- **Your files.** Paths from the root (Vite’s `/assets/`, a `fetch("/sfx/...")`) reach your build as on PlayerTwo. A worker made from a file doesn’t start; one made from a Blob does. Nothing outside PlayerTwo is reachable: Discord lets an Activity reach only the addresses it maps, so your own servers, other sites and CDNs are blocked (pack fonts and libraries into your build).
- **No inline scripts.** Discord’s policy runs only scripts from files: a `<script>` with code inside it, or an `onclick=` in your HTML, doesn’t run. Inline styles are fine. Builds from Vite and most bundlers have none; Unity’s and Godot’s templates do.
- **Multiplayer.** Rooms work. A plain match (`p2.rooms.join({ mode, size })`) seats only the players in the same Discord Activity (the same voice channel’s), together in one room up to its size, then a second; a room by its code, a private room, a skill match and a world are as on PlayerTwo. Discord has no WebRTC, so rooms use their socket alone (no fast lane) and voice chat in rooms says `no-voice`.
- **Buying** stays on PlayerTwo: `p2.store.buy` and `p2.store.pay` reject with `no-store`, and PlayerTwo offers the player **Buy on PlayerTwo**, which opens your game’s page in their browser. Travel, donations, notifications, feeds and moments aren’t in Discord either; `p2.params` is `null`.
- **Not yet:** cross-origin isolation (SharedArrayBuffer), a paid game’s trial (a paid game plays for its owners; anyone else is sent to buy it on PlayerTwo), and a page of your build other than its first (a link to another `.html` of your build doesn’t open inside Discord).

## Limits

_A web build's limits_

|  | Up to |
| --- | --- |
| A pushed folder | 5 GB, 20,000 files |
| One file in it | 512 MB |
| A zip in the submit form | 5 GB and 20,000 files unpacked, 512 MB a file |
| A zip from an agent (upload_web_build) | 100 MB; 300 MB and 3,000 files unpacked |
| A linked GitHub repository at a commit | 250 MB; its game's folder 300 MB and 3,000 files |
| One .html page | 10 MB |
| A player's copy of localStorage, and of IndexedDB | 2 MB each |
| A build read for secret keys | 512 MB a file unpacked; 3 GB and 3 minutes a build |
| A build its owners can keep in a browser to play offline | 2 GB, 20,000 files |
| A build's test run | 90 seconds, 1.5 GB of memory; run again 6 times a day a game |
| Outside hosts a game names | 20 it loads scripts from, 20 it connects to, 800 characters in all |

The submit form’s zip is opened in your browser, never sent whole: it is unpacked and sent as a push is, only the files PlayerTwo doesn’t hold yet (a file your other builds have is copied, not sent), each straight to PlayerTwo’s file store, and checked there once they have all arrived. Choose the same zip again after a stop and only what hadn’t arrived goes. Its index.html is at the top, or inside one folder that holds everything; folders such as `__MACOSX` and files such as `.DS_Store` are left out; a zip locked with a password, or packed other than the usual way (stored or deflate, what every computer’s own Compress makes), is refused. A build sent this way is kept for the game whose page names it once you save; one no game names within 7 days goes. Up to 20 such builds, and 25 GB of them, a day.

Paths are the folder’s own: none may go outside it. A build a game no longer plays is kept 30 days after another takes its place, or as one of the last 20 it played, whichever keeps more, to try or make live again (its studio’s Builds, or list_builds); then its files go.
