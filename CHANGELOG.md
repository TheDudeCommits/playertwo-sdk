# Changelog: the PlayerTwo SDK

Every change to the SDK (its runtime at https://playertwo.plus/sdk/v1.js, the npm packages and the engines' bridges), newest first, as PlayerTwo's public changelog has it (https://playertwo.plus/changelog, which also has the platform's and PlayerTwo DB's). The runtime is served from one address and changes for every game the day it ships; the npm package carries its types and README.

## 2026-12-11

- **Clips with sound, marked by your game** (new). Clip it now keeps your game's sound in the clip, and your game can keep its own moments: p2.clips.mark("heroic-kill", { title: "Heroic kill" }) the moment it happens, then p2.clips.offer() on your results screen. p2.clips.setup sets how long a clip runs (15 to 30 seconds) and whether PlayerTwo also keeps one for a new best or a rare trophy.
- **Your studio's games, together** (new). Every game of one studio now knows a player by the same studio id (p2.studio.player) and shares eight save slots for them (p2.studio.saves), so a character made in one of your games is there in the next with nothing for the player to do. A write made on an old copy is refused instead of overwriting, your other games and tabs hear when a slot changes, it works offline and catches up after, and a guest's studio saves move to their account when they sign up. Identities and receipts now carry std and ssub, the studio and that id, for your servers.

## 2026-12-10

- **playertwo-sdk 0.2.20** (new). Its README now covers every call of the SDK, and how the SDK works: one script, a sign-in that never reaches the game, your own servers, and the multiplayer rooms.

## 2026-12-08

- **playertwo-sdk 0.2.19** (new). Adds the types and README docs for p2.build: which build a game is on, whether a newer one is live, and onNewer.
- **Know when a newer build is live** (new). p2.build tells a game which build it's on and which one is live. p2.build.live() says whether a newer build is out, and p2.build.onNewer(fn) calls your game once a newer build goes live while it's open, so it can reload to it from its menu with p2.reload(). The npm package has its types from version 0.2.19.

## 2026-12-07

- **playertwo-sdk 0.2.18** (new). Adds the types and README docs for bots that fill a match, the touch controls and haptics, bug reports with a replay, p2.reload() and p2.screen.edges().
- **Starts a game says itself** (improved). A game that sends its own gameplay.start is now counted by those alone: PlayerTwo's own guess (a first press in the game) is left out of its players and its funnel, so a press in a menu followed by leaving isn't counted as play. Games that never send one still have it guessed.
- **A black box for bug reports** (new). Every bug report from PlayerTwo's player now carries your game's black box: its console's last 80 lines, what failed to load, its frame rate second by second over the last minute, what happened around it (the tab hidden, resizes, WebGL's context lost, how the player was playing) and the SDK calls it made. Say where the player is with p2.bugs.context({ level: 3 }) and it goes with every report. Agents read a report whole with get_bug_report, and turn the replay off with init({ replay: false }).
- **Bug reports for agents and webhooks** (new). PlayerTwo's MCP server has a new prompt, fix_bugs, that walks an agent through a game's open bug reports, with the fix going live, to its testers first, or waiting for your word. close_bug_report can now keep a note on a report without closing it, so nobody is told; get_bug_reporter_messages reads a player's answers to your questions without marking them read; and webhooks have a Bug reports event with the player's words, the build and a link to the report.
- **Bots that fill a match** (new). A match that hasn't filled can now start with bots: p2.rooms.join({ mode, size, bots: { after: 20 } }) gives every empty seat to a bot once a player has waited 20 seconds, keeping teams even. Each bot is in the room's players with bot: true, a name and a critter of its own. Your room code moves them, or in a room without code the host's page does. With replace: true a player who comes later takes a bot's seat. Bots never count for ratings, trusted scores, server trophies or who you played with.
- **Touch controls and haptics** (new). p2.touch.controls() draws a stick and buttons over your game on phones and tablets, clear of the notch and the screen's edges. Give them keys and the SDK sends your game those key presses, so a game made for the keyboard plays on a phone with one line. p2.haptics.tap() and pulse() buzz Android phones; iPhones don't let web pages vibrate, so there they quietly do nothing. From Unity and Godot too.
- **Loading progress, and where loading stalls** (new). A game can now say how far its loading is with p2.loading.progress(fraction). While a game loads, the SDK watches the files it fetches, and when loading stalls the player is told and the studio's bug report names the file, its status and size.
- **Play begun, even without gameplay.start** (improved). A game that never calls p2.gameplay.start() now counts the player's first key, click, touch or gamepad press as the start of play, so its funnel in Analytics goes past opened. Analytics says how many starts were counted this way, and stops counting them once the game calls start() itself.
- **Reload to the newest version** (new). A game can now open itself again on its newest version with p2.reload(), its saves sent first. Call it at a quiet moment, like your menu or while the tab is hidden, so players who left a game open for days get the build everyone else plays.
- **The whole screen on a phone** (new). A game that keeps its own buttons clear of a phone's notch and rounded corners can now take the whole screen with p2.screen.edges(true). PlayerTwo moves its own bar out of the way and tells the game how much of each side is under the notch, already turned the way the game is held.
- **Live rooms say which you can join** (improved). Each room from p2.rooms.live() now says its build and whether this player could be seated there, and { joinable: true } returns only those, so a playing-now count shows only the players someone can actually meet.
- **A lone player's room can move to them** (improved). Room code can now call room.between() with one player in the room to move it near them, at a moment a quick reconnect doesn't hurt. Slow-call warnings also no longer count the moment a quiet room starts its code again after sitting idle.

## 2026-12-06

- **playertwo-sdk 0.2.16** (new). Adds the types and README docs for PlayerTwo.transfer() and p2.saves.import, to bring players' progress from before PlayerTwo.
- **Bring players' progress from before PlayerTwo** (new). A game that had players somewhere else first can now bring their progress with it. Its old site hands PlayerTwo a player's saves or localStorage with PlayerTwo.transfer, or its own server does from its database, and gets a one-time code and a link. In the game on PlayerTwo, p2.saves.import brings that progress in, once, for the player with the code. One old account goes to one PlayerTwo player. Studios list the old site under How it's served, Where it played before.

## 2026-12-04

- **playertwo-sdk 0.2.15** (new). Adds the types and README docs for the ready-made shop screen, the daily deal, starter packs and calls with a secret.

## 2026-12-03

- **p2.scores.challenge** (new). A game's leaderboard screen can make a Beat my score link from the player's best with p2.scores.challenge(board), to share in the same press. When a friend beats it on that board, PlayerTwo tells the player.
- **A ready-made shop screen, a daily deal and starter packs** (new). p2.store.open() shows PlayerTwo's shop screen beside your game with your studio's products, and p2.store.onTryOn shows what the player looks at on them, from Unity and Godot too. Turn on a daily deal in your studio: one product a UTC day at the share off you set, 20% unless you say, also in p2.store.deal(). A product can be sold only as a player's first purchase in the game (firstPurchase), for starter packs.
- **Calls with a secret** (new). A game can call an outside API for a signed-in player, an AI model or a translation say, without its key ever being in the build: the studio's agent sets the call up once, with the inputs a player may send, limits for each player and a daily cap, and the game makes it with p2.calls.run. PlayerTwo keeps the key sealed, and the studio reads each call's log.
- **Unity and Godot in the browser** (new). A Unity WebGL build or a Godot 4 web export hosted on PlayerTwo can call the SDK from C# or GDScript: trophies, leaderboards, stats, cloud saves, the store, rooms and the rest. Get the Unity plugin or the Godot add-on at playertwo.plus/docs/sdk/engines.

## 2026-12-02

- **p2.notify and p2.device** (new). p2.notify lets a game ask a player for consent and send notifications, and p2.device gives device information.
- **playertwo-sdk 0.2.14** (new). Adds p2.notify, p2.device and a guest's kept trophies and bests.

## 2026-11-27

- **p2.moments.offer** (new). A game calls p2.moments.offer when its results show, and the share sheet opens over it with the session's best moment. Hoop It, Foot It and SwordArt use it.
- **Store access, counts, on-sale dates and what players own in rooms** (new). p2.store.access tells a game who may buy, p2.store.sold and owner counts report sales, products get on-sale dates and a coming flag, packs can sell to players with none of their pieces, and rooms know what a player owns.
- **playertwo-sdk 0.2.13** (new). Adds types for p2.moments, the donation sheet and frames, and the new store calls, with README coverage.

## 2026-11-23

- **Fixed: the starter and npm create playertwo-game wrote nothing** (fixed). The Three.js starter's file list was out of date, so npm create playertwo-game and p2.mjs new created no files. They work again.
- **playertwo-sdk 0.2.11: p2.donate** (new). The SDK adds p2.donate (available, open and a donate button) with types and README docs.
- **playertwo-sdk 0.2.12 and create-playertwo-game 0.1.4** (improved). Every address in the SDK, CLI, docs and starters now points to playertwo.plus.

## 2026-11-22

- **p2.signUp: a game can ask a guest to sign up** (new). A game played by a guest can call p2.signUp so PlayerTwo's own card asks them to sign up and keep their play. Studios also get a notice when store calls in their game fail.

## 2026-11-21

- **Test a party in tabs on localhost** (new). On localhost, ?p2-party and PlayerTwo.local.party let you test a party with several tabs. A tester's build plays its own copy of each world.
- **room.stats() counts stalls; room.past capped at 350 ms** (new). The SDK counts connection stalls in room.stats(), and room.past never goes more than 350 ms back unless a game sets its own rewindMax (rooms r28).

## 2026-11-20

- **p2.party: the leader's picks reach members live** (new). With p2.party, a leader's choices reach party members' games as they happen. The SDK's ping is now the median of recent round trips, and guests can read live rooms.

## 2026-11-19

- **p2.track events and automatic error reports (SDK 0.2.10)** (new). p2.track(name, data) records a moment your game names itself, and the SDK reports uncaught errors by default (p2.errors.off() stops it). Both appear in the studio's analytics and through the agent API. playertwo-sdk 0.2.10 adds the types.
- **Feeds: outside data your game can read** (new). A game can set up to three feeds of outside data that PlayerTwo fetches on a schedule, signs and serves. The game reads them with p2.feeds.get(name), and room code can check items with checkFeedItem. A {{ago:N}} placeholder in a feed's address asks for a recent time window.
- **world.js: code for a game's worlds alone** (new). A world.js at a build's root runs code only for its worlds, so a game can keep other rooms code-free on the fast lane. The docs and the agent guide describe it.

## 2026-11-18

- **Games may keep a phone's screen on** (new). Game frames can request the screen wake lock, so a phone's screen stays on during play. The hosting docs say what a frame may use.

## 2026-11-17

- **Fixed: room code starting again after the room was put down** (fixed). A room whose code was put down while idle now starts the code again with its players and saved state, instead of running on blank data (rooms r26).

## 2026-11-16

- **Keep a world's area in its region's best data center** (new). p2.rooms.world(name, { area, region }) keeps an area in the best data center of its region for all its players. An open area moves there with everything it keeps.

## 2026-11-14

- **Fast lane ping between players, room.stats().peers** (new). The SDK measures the round trip to each other player over the fast lane and reports it in room.stats().peers. The studio's Rooms panel lists every player's ping to the room and over the lane.
- **Set a room's message rate and read it with room.rate** (new). Developers can set how many messages a second each player may send, from 10 to 240, in the studio's Rooms panel. The SDK exposes it as room.rate so a game can pace its inputs.

## 2026-11-12

- **Test players for automated game tests** (new). A game's agent key can hand out short-lived play links for up to 8 test players, so release tests can run real online matches and check trophies, boards and saves end to end. Test players cannot pay and never appear on boards or in activity.

## 2026-11-10

- **Developer tools find PlayerTwo wherever it is live** (improved). The p2 command (1.7.0), create-playertwo-game 0.1.2 and the SDK package 0.2.6 now check the site's live address instead of assuming one, and --site still overrides it.
- **Rooms move closer to players only when it measurably helps** (improved). room.between() now moves a room only to regions where measured round trips show the furthest player gains at least 10 ms, and code in a room can read room.where.

## 2026-11-08

- **Public tools for AI agents, and OAuth sign-in for apps** (new). Agents can now search games, list games, read a game's facts, read the SDK docs and ask where to publish with no key. Studio tools accept OAuth 2.1 sign-in, with apps listed and revoked in the studio's Agents. The npm packages playertwo-sdk 0.2.5 and create-playertwo-game 0.1.1 have updated READMEs.
- **Fixed: hearing the same player twice in game voice** (fixed). Fixed: a party playing together and also in party voice heard each other twice when someone held V. The game's room voice now leaves out anyone you already hear through the party, and games can check with room.voice.viaParty.

## 2026-11-06

- **Teams, party matching and ratings by mode in rooms** (new). Rooms can now split players into teams, seat a whole party together on one team, and keep a separate rating for each game mode. A room can also award trusted scores and trophies, and the p2 push command can publish a game that lives on its own site by room code alone.
- **Each player's ping in rooms, and room stats for agents** (new). Code running in a room can read every player's ping and jitter. Agents can read a game's busiest rooms, and the docs now cover rooms' network behavior, limits and replays.
- **Fixed: lobby updates arriving out of order** (fixed). Fixed: in busy matchmaking a solo player could be seated on a party's team. A room's updates to its lobby are now ordered and a page hears nothing before its welcome.

## 2026-11-05

- **List a player's charges from a game server** (new). A game's server can read a player's charges, newest first, with each charge's own ref.
- **SDK 0.2.1 and 0.2.2 types** (improved). playertwo-sdk adds types for p2.store, p2.items, p2.avatar, p2.travel and p2.onAir, and the docs now cover about twenty more calls, with an On air section.
- **p2.items in the SDK** (new). Games can list the Plaza shop's items with p2.items.list(), and p2.avatar() shows what the player is wearing.

## 2026-11-04

- **p2.avatar and p2.travel across games** (new). Games can read a player's avatar, level and worn items with p2.avatar(), send players to other games with p2.travel while their party follows, and earn two new trophies, "Through five portals" and "Three games with one party".

## 2026-11-03

- **Scripted rooms, room.sync and the fast lane** (new). A room.js in a build runs on PlayerTwo's servers as the room's authority. room.sync smooths player movement, and an optional fast lane sends quick data over WebRTC. Submit forms and the studio have a Multiplayer choice.
- **Starter project and open-source SDK packages** (new). `p2 new` can copy Press Start, a Three.js starter game. The SDK's npm package is playertwo-sdk, and the packages and starter are MIT licensed.
- **Persistent worlds, saves, voice chat and bigger rooms** (new). Rooms support compiled engines, persistent worlds in areas of 256, room.store and room.save, voice chat, and game frames may use the microphone. Worlds hold crowds at 30 frames a second.
- **Rooms: physics objects, corrections and a bad-connection test** (new). Rooms gain moving objects drawn smoothly on every page, room.correct, physics bodies, big matches of over 16 seats, and p2.rooms.simulate to test a poor connection.
- **Rooms: input-run rooms, skill matching, watching and replays** (new). Rooms can run players' inputs at once and rewind on the server's word, rate players and match by skill, close and reopen to matching, let people watch, and record and replay. The studio shows rooms' connections.
- **Fixed: pings lost around a reconnect** (fixed). A room ping asked just before the line drops now settles, so a game pinging in a loop carries on after a reconnect.

## 2026-11-02

- **Rooms: multiplayer without your own server** (new). p2.rooms lets a game join or create rooms, with codes, party rooms, shared state, messages, host and ping. Studios turn Rooms on in a game's services and see rooms and players there. Documented at /docs/sdk#rooms.

## 2026-10-27

- **Add-ons in the SDK** (new). Games can list a player's add-ons with p2.addons.list and check one with p2.addons.has.

## 2026-10-21

- **Trophies, XP, levels, stats, leaderboards and saves for games** (new). Games can define trophies within an XP budget, track stats, run leaderboards and keep versioned cloud saves for each player. Players earn XP and levels, plus PlayerTwo's own trophies.
- **The web SDK and its docs** (new). One script tag gives a game the p2 browser API; /docs/sdk documents every call with examples, test mode and limits, and a demo game uses each call.
- **Unity and Godot helpers for desktop games** (new). A Unity script and a Godot 4 script let desktop games call every SDK function and check the launch ticket; any other engine can use plain HTTP.
- **Connect: games on your own site in the PlayerTwo player** (new). A game hosted on its own address can play inside PlayerTwo, with a signed player identity its server can verify, trophies and boards, invites and join links. Turn it on in My Studio.
- **Saves follow the player automatically** (new). On hosted games the SDK's auto mode keeps the game's browser storage (localStorage and IndexedDB) in the player's cloud saves, so progress follows them across devices.
