# Changelog: the PlayerTwo SDK

Every change to the SDK (its runtime at https://playertwo.plus/sdk/v1.js, the npm packages and the engines' bridges), newest first, as PlayerTwo's public changelog has it (https://playertwo.plus/changelog, which also has the platform's and PlayerTwo DB's). The runtime is served from one address and changes for every game the day it ships; the npm package carries its types and README.

## 2026-12-22

- **Recording needs nothing from your game** (new). Players can record any web game with the PlayerTwo SDK in it, or save its last moments, from the bar above it, with nothing for you to add. Only your game's picture and sound are recorded. To turn it off for your game, set Record to Off in its editor (playertwo.plus/docs/sdk#record).
- **Find game screens from the command line** (new). node p2.mjs ui "inventory for a survival game" searches our library of real game screens. Give it a screen's name instead and it says how that one is built: as words for your agent, HTML or data, and --save keeps it in a folder with its picture. No agent key needed. Download the tool again to get it (playertwo.plus/docs#agents-ui).
- **Know when your game's errors jump** (new). When far more players than usual hit an error or a freeze in your game, or a new error shows up right after a new build, your studio is told: how many players, on which build, and the error itself, with a button to it. By notification, push and email, each with its own switch, and as a webhook (errors) for Discord or your own tools. Once every 12 hours a game at most, and one line when it's back to normal.
- **Check a build before you push it** (new). node p2.mjs check reads your build and says what would go wrong on PlayerTwo: missing files, names whose capitals differ, addresses on your own computer, secret keys, limits and settings to turn on, each with its file, line and fix. It needs no key and no network, and --json answers for your agent. Every push now does it first and stops at an error, with nothing sent; --force pushes anyway.
- **Music in your game** (new). One call, p2.music.open(), opens PlayerTwo's music panel over your game: world radio, songs, the player's own files and their YouTube links. PlayerTwo's page plays it, so it carries on between your levels and through a reload, and stops when your game closes. Or build your own car radio with stations, search, play, next, volume and duck. The music is never in your players' clips or recordings.
- **Real game screens for your agent to build from** (new). Before your agent designs a menu or a HUD, it can now look at one that works. Ask for what you need in plain words, like "inventory for a survival game", and it finds real screens from our own games: HUDs, menus, inventories, maps, shops, results and phone controls, 104 to begin with. Each comes with its picture and how it is built: where every part sits, its size, fonts and colours. Use the layouts in any game, free. It's two new tools on PlayerTwo's MCP server, search_game_ui and get_game_ui, with no key (playertwo.plus/docs#agents-ui).
- **Leaderboards with columns, splits and past runs** (new). A leaderboard can show up to eight figures beside each score, like kills, rounds or accuracy, and be split by mode, map or character, each with its own places. Send them with the score: p2.scores.submit("arena", 4200, { stats: { kills: 31 }, tags: { map: "docks" } }). A board can also keep each player's past runs, up to 50, or add their scores up. Your boards and calls work as they did. Set it in your studio, under Trophies and boards.
- **Players' clips of your game reach more people** (improved). Clips players share from a game with Clip it on now show in PlayerTwo's clips feed on the web too, with your game's cover and a Play or Buy button on each. Nothing to change in your game.
- **Skills for your coding agent** (new). 45 guides your agent can read before it builds: every part of PlayerTwo (saves, rooms, trophies, the store, releasing) and the craft of a game (feel, menus, speed, phones, enemies, maps, netcode, light, sound, trailers and six art styles). One command adds them to Claude Code, Codex, Cursor and others: npx skills add TheDudeCommits/playertwo-sdk. They're free, under the MIT licence.
- **Shrink your 3D models** (new). A new command, node p2.mjs shrink <folder>, makes the .glb models in your build smaller and checks each is still the same model: every name, empty node, material and clip is kept. It says what it would save and changes nothing until you add --write. On 39 models from our own games it saved 16% with nothing changed in the game, and 38% with one line added to the loader (--meshopt). Proven with three.js.
- **Tips with every push** (new). When you or your agent push a build, the answer now says up to three things worth fixing: 3D models with no compression, .wav sounds, very large pictures, the same file in it twice, freezes your players hit, and slow play on phones. Each comes with what to do and a link to its card on the Dev Sheet. A tip never holds a build. Download p2.mjs again to see them in your terminal.
- **A page for every Dev Sheet card** (improved). Each card on the Dev Sheet now has its own page you can link to and search for, with its code, its prompt for your agent and how to try it (playertwo.plus/dev-sheet/rooms, for example). The sheet is linked from your studio, from Submit and from the tools, and on phones the language tabs above a card's code no longer overlap.

## 2026-12-21

- **Bots in Unity and Godot rooms** (improved). Unity games can now fill a match with bots, as web and Godot games can: set BotsAfter (seconds) and BotsReplace in P2RoomOptions. A bot joins like a player and is marked as a bot. New in both Unity and Godot: room.BotsAt (bots_at() in Godot) tells you when the bots are coming, for a countdown, and room.Fill() (fill()) seats them right away, for a "Play now" button. Your room.js moves them.
- **What the store answers in desktop games** (fixed). The desktop helpers' README said every answer is the same as the web SDK's. That isn't true for the store: in a Unity, Godot or Unreal game the PlayerTwo app starts, the store's reads give PlayerTwo's whole answer. The deal comes inside { deal } and an add-on's yes or no inside { key, owned }, where the web SDK gives you the deal itself and true or false. The README now shows each answer and how to read it in each engine (deal.product.key in Unreal), and so do the helpers' own comments. Nothing changed in how the calls work.
- **Cloud saves from desktop games** (fixed). Saves from a Unity, Godot or Unreal game that the PlayerTwo app starts now reach PlayerTwo. The desktop helpers send a save as base64, the way PlayerTwo keeps it, and read it back as text or bytes (SaveText, save_text, GetSaveText), and PutSave takes the version you read so two computers can't overwrite each other. Before, PlayerTwo refused every one. If your Unreal game encoded its saves itself, stop: Put Save does it now.
- **The Dev Sheet builds your route** (improved). Write what you're making and what you need at the top of the Dev Sheet ("a multiplayer racing game in Godot, with leaderboards and no ads"), and it lays out the cards you need in the order to build them, each with why it's there. It shows what it understood as you type, takes a thing out with one press, leaves out what you said no to, says what isn't in your engine yet or on PlayerTwo at all, and suggests what often goes with it; the link keeps your route. Cards now show their code in C#, GDScript and C++ as well as JavaScript, opening in your engine, with the steps around it: what to set up first, how to try it and what to know. Tick cards off as you go (the sheet remembers, and each route counts how far along you are), copy a whole route for your agent with every step's code, setup and docs, and on a phone the cards come as a list of names you tap to open.
- **What Unity and Godot reach by a call's name** (fixed). The Unity and Godot docs now say exactly what P2.Call and P2.call_sdk reach: the calls PlayerTwo's page answers, such as calls.run, scores.challenge and the studio's saves. They don't reach what the SDK does inside your game's page (clip marks, the recorder, the loading bar, bug report context, the build watch, friend events, a rewarded ad), which stays in JavaScript for now. The Godot notes also say what Discord needs: a build without threads, started from a file and not an inline script.
- **A Dev Sheet that finds what you mean** (improved). The Dev Sheet's search now knows other words for PlayerTwo's (achievements finds trophies, leaderboard finds boards, in-app purchase finds selling) and forgives a typo. Show only the cards for your engine (Web, Unity, Godot or Unreal), only what's recent, or only what's out now; new and changed cards are marked, and an opened card says where it works, when it came out and its changelog day. A link keeps your search, filters and route, / jumps to the search, phones get the search and routes above the cards and open the page much faster, and every card is at /dev-sheet.md as Markdown for your agent.
- **Four more cards on the Dev Sheet** (improved). The Dev Sheet now has 97 cards. New: the Unreal Engine plugin, copy protection set by your agent, friend requests inside your game, and the phone budget in Analytics, each playing what it does, with its code to copy and a prompt for your agent.
- **The Dev Sheet** (new). A new page for game makers beside the docs: every PlayerTwo call, tool and service on one page, 93 cards in nine zones along a road. Each card plays what it does, the problem and then the fix, copies its code with one press, and opens with the code and a prompt to hand your agent.
- **Copy protection from your agent** (new). Your agent can now set a game's copy protection for the PlayerTwo app, and the save folders the app keeps in the cloud, as your studio's Downloads settings do: PUT /api/v1/agent/games/<slug>/desktop with your agent key, and GET to read them. A script that pushes a desktop build can ask in the same run that it start only from the app.

## 2026-12-19

- **Recording waits for your game to load** (improved). Clip it and the bug replay now start recording only once your game has loaded (p2.loading.done, p2.gameplay.start, or 20 seconds), and never on phones with 4 GB of memory or less, where taps waited over a second while it ran.
- **A phone budget in Analytics** (new). Your game's Analytics now has a phone budget beside its times: load time, frame rate and its slowest 10%, slow frames and how much of play the main thread is held, each from real phone sessions over 30 days, met or missed. Agents read it in the analytics answer, under measured.budget.
- **Play time doesn't count a hidden tab** (fixed). A play session's time no longer grows while its tab is hidden or the phone is locked: the heartbeat says so (hidden: true) and the time away isn't counted, in your Analytics or in players' hours.
- **Friend requests inside your game** (new). Players can now send and answer friend requests without leaving your game. p2.friends.add(id) sends one from your own button, p2.friends.status([ids]) says where the player stands with each player in one call, p2.friends.requests() lists the requests waiting, and p2.friends.accept and decline answer them. p2.on("friend-request") and p2.on("friend-added") tell your game as they happen. The same limits, blocks and privacy as the player's profile page apply, and your game learns nothing that page doesn't show. Works in PlayerTwo's player on the web and in the iPhone app.

## 2026-12-18

- **Slow uploads get a clear answer** (fixed). Uploading a picture or trailer by its address from an agent or MCP tool, when that address took over a minute to send the file, ended in a server error. It now answers that the address was too slow, with the other ways to send it.

## 2026-12-17

- **A smaller PlayerTwo SDK** (improved). Games now start with a much smaller PlayerTwo SDK: about a quarter of the download it was for a player who isn't signed in. Online rooms, clips and live watching, bug replays and save transfers load the moment a game first uses them, with no change to your code. If you copy the SDK into an offline build, copy v1.full.js, which still has everything in one file.
- **Your first screen shows at once** (improved). PlayerTwo's player no longer covers your game while it starts. Players see your page as soon as it draws anything, on black until then, so put a loading screen in your HTML and CSS where it shows at once.

## 2026-12-16

- **Fixed: desktop builds sent with p2 push** (fixed). A Windows, Mac or Linux build sent with p2 push --platform could stop at “PlayerTwo couldn't put the build together” once every chunk was in. It now comes together and goes for review. If yours stopped, push it again: the chunks PlayerTwo already has aren't sent twice.
- **More time to load before “isn't responding”** (improved). While your game is still loading, PlayerTwo now waits 20 seconds without an answer before telling the player it isn't responding, up from 8: most of the cards shown in a game's first half minute were games that went on to run. The 8 seconds start once your game calls p2.loading.done() or p2.gameplay.start(), so call them as soon as it's ready.
- **Online play in desktop games made with web tech** (new). A web game that ships as a desktop program (Electron, NW.js or Tauri) and is started by the PlayerTwo app now keeps the PlayerTwo SDK in its page, rooms included: its desktop players and its web players meet in the same matches. For Electron, two small files do it: one checks the launch ticket and passes the page's calls to the app, the other gives the page its way in. Rooms need the game's web build on PlayerTwo, and the room code that runs is the live web build's.
- **The cover lifts as your game draws** (improved). PlayerTwo's player now lifts your game's cover the moment your page first draws something, its first contentful paint, rather than once its last file has loaded. So a loading screen of your own shows as soon as it's up. A page without the SDK keeps the cover until it has loaded, as before.
- **Sell inside your desktop game** (new). A Windows, Mac or Linux game started by the PlayerTwo app can now sell inside itself, as web games do: store.buy, store.pay and store.open open PlayerTwo's own pay card or shop screen in the app's window, in front of the game, with the same products, charges, receipts and 80% to you. Nothing is sold offline. The Unity and Godot helpers have Buy, Pay and Open store.
- **PlayerTwo for Unreal Engine** (new). A plugin for Unreal Engine 5.3 and later brings every PlayerTwo call to C++ and Blueprints in a desktop game: who is playing, trophies, stats, leaderboards, cloud saves, presence, the launch ticket check, and selling inside the game.

## 2026-12-15

- **A lighter bug replay** (improved). The bug replay now records your game at 15 frames a second and at most 1,280 pixels along its longest side, and Clip it at most 1,920, so a big canvas costs your players far less to record: at 4K on a fast Mac, about half what it did, and not much more than not recording at all. A canvas bigger than that is copied smaller as your game draws, so load the SDK before your game makes its canvas's context (PlayerTwo's hosted builds do); otherwise, and for WebGL in Firefox, it is recorded whole, at the lower frame rate.
- **A creator recorder for every game** (new). With Clip it on, your game can open PlayerTwo's own recorder with one call, p2.creator.open(): your players pick YouTube (16:9) or Reels, TikTok and Shorts (9:16), type a hook on the picture for its first two seconds, choose their mic and, with Camera on, their face cam in a frame or cut out of their room, then press the shutter: 3, 2, 1. Stop opens PlayerTwo's share sheet with the video, which ends on a card with its own address; shared, it gets its own page, like a clip, and Record another opens the recorder again as they left it. The camera never leaves your game's frame.

## 2026-12-14

- **Fixed: real play lost to presence updates** (fixed). A game that sets its presence line during play (p2.presence.set) had part of its players' real play left uncounted, so a friend brought by a clip or a link could fall short of the 2 minutes every Clip rewards goal needs. Every minute with the player's input now counts, whatever the game's presence does.
- **Room code: one version across builds, chat safety, checked saves** (new). Say export const roomVersion = "7" in your room.js and every build whose room code says the same version is matched together, so a small fix to your room code no longer splits your players into two queues; each room runs the code of the build that opened it. For your game's own chat, room.blocked(a, b) says whether either of two players blocked the other, room.report and p2.report send a report of a player to PlayerTwo's moderators, and room.clean(text) stars out swearing and slurs (English). room.save(id, data, { rev: player.savedRev }) keeps a save only when no other room saved that player since, and onStale tells your code when one did.
- **Clip and referral numbers for your agent** (improved). The analytics your agent reads (get_game_analytics, and the analytics API) now count your game's clips and the players they bring, a day at a time: clips made, shared, their pages seen and their Play pressed, by the moment your game passed to p2.clips.mark; players brought by a clip or a link, and those who arrived signed out; goals reached, sharers rewarded and products given, and why not. Your event export has a row for each, p2.clip and p2.brought, with the visit and your game's id for the player, so you can follow a brought player from their first session.
- **Games that start late go live** (new). On a slow or filtered connection, init() can give up before PlayerTwo's player answers, and your game plays offline. In PlayerTwo's player the SDK now keeps asking in the background for up to 10 minutes, and PlayerTwo.on("ready", fn) hands your game p2 the moment PlayerTwo answers, so it can go live mid-session. Your Analytics and event export count p2.silent, a hosted game's page that loaded but hadn't reached PlayerTwo 10 seconds later, and p2.late, the starts the retry saved. Bug reports now say how the game's start went.
- **Clips pause while players pay** (improved). Clip it's recording, and the bug replay, now stop while one of PlayerTwo's pay cards, the shop screen or a donation is open over your game, and start again a moment and a half after it closes. What they had kept is let go, so a clip never jumps over that time. Nothing to change in your game.

## 2026-12-13

- **Ratings come from real matches only** (improved). Your room code now knows how its room was made: room.made says whether players were matched into it, joined a private room by its code (rooms.create) or a party's own room (rooms.party), and room.mode and room.size say what it was opened with. room.result now moves ratings only in matched rooms, so nobody can rate themselves up in a private room against a second account of their own. Check room.made before giving a ranked score or trophy.
- **Device and source in your event export** (improved). In your game's event export, each p2.open now says the visit's device (phone, tablet or desktop) and where it came from (Instagram, X, Google, a link's utm_source, or Direct), as your Analytics splits them. Follow phone players or Instagram players across their visits.
- **Know who brought a player** (new). p2.brought tells your game when a new player came through a friend's clip or link, guests included, from their first session: who the friend is, whether it was a clip or a link, and where the friend's reward stands. Welcome them, and tell them what their first match unlocks for their friend.
- **The camera, for a face cam** (new). Turn on Camera in your game's listing and your game can use the camera inside PlayerTwo's player: a face cam in your own recorder, say. The browser asks the player first, and only when your game asks. p2.camera.available() says whether your game may ask. Off unless you turn it on; not in the desktop app, which allows the microphone only.
- **p2.gameplay.won() and p2.gameplay.made()** (new). Tell PlayerTwo when a player wins (p2.gameplay.won()) or makes something of their own, a character by default (p2.gameplay.made("car")). A guest playing without an account is then asked, once a session, to sign up and keep it, as they already are for a trophy or a new best. Both are fire and forget and do nothing for a player with an account.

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
