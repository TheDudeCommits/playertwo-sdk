---
name: playertwo-start
description: Start here for any work on a browser game that is, or will be, on PlayerTwo. Finds out what the person wants (a new game, bringing over one that exists, making one better, releasing it, fixing something) and says which playertwo skills to load, in what order, and what done looks like. Use when someone asks to make, improve, publish, market or repair a game and it isn't clear which skill fits.
license: MIT
---

# Where to start

PlayerTwo ([PlayerTwo.plus](https://playertwo.plus)) is a store and a home for games played in the browser. It hosts the
build and gives it accounts, saves, trophies, multiplayer rooms, payments and players.

Load few skills: the one for the job, then the next when you get there. Two or three at a time is right. Reading all of
them first leaves no room for the game.

## 1. Look before you ask

Find out what you can by yourself: is there a game in this folder, what is it made with, does it run, is the SDK in it
(`playertwo.plus/sdk` or `playertwo-sdk`), is there a build folder? Then ask the person at most three things in one
message, each with a suggestion:

1. What do you want at the end of today?
2. Who is it for, and on what: a computer, a phone, both?
3. A game or a film it should feel like?

## 2. Pick the way

| They want | Go to |
| --- | --- |
| A new game | A |
| To bring over a game that exists | B |
| A game on PlayerTwo made better | C |
| To release, or release again | D |
| Something fixed | E |
| A trailer, pictures, a better page | F |

### A. A new game

1. `playertwo-production`: agree what the game is in one page, and in what order to build it.
2. Start from the template: `npm create playertwo-game@latest my-game` (three.js, with trophies, a board, saves and a
   room). `playertwo-sdk` explains what is in it.
3. **The one thing the player does, until it is fun with grey boxes**: `playertwo-controls`, `playertwo-game-feel`. Then by
   kind:

   | Kind | Load |
   | --- | --- |
   | Shooter | `playertwo-weapons`, `playertwo-enemies`, `playertwo-maps` |
   | Fighting, action | `playertwo-characters`, `playertwo-enemies` |
   | Racing, sports | `playertwo-physics`, `playertwo-maps` |
   | Rhythm | `playertwo-rhythm`, `playertwo-audio` |
   | Played online | `playertwo-rooms`, `playertwo-netplay`: before the rules are written, not after |

4. The look: `playertwo-look`, then **one** style: `playertwo-style-cel`, `-pixel`, `-ps1`, `-lowpoly`, `-ink` or
   `-painted`. Then `playertwo-assets`, `playertwo-lighting`.
5. A reason to stay: `playertwo-depth`, `playertwo-progress`, `playertwo-saves`.
6. Around the game: `playertwo-front-end`, `playertwo-audio`, `playertwo-accessibility`.
7. Make it hold: `playertwo-loading`, `playertwo-performance`, `playertwo-phone`, `playertwo-stability`.
8. `playertwo-quality-bar` and `playertwo-verify`, then way D.

Done: a stranger plays ten minutes without help, and starts another round.

### B. A game that exists

1. Run it as it is. Write down what works, so you can prove that nothing got lost.
2. `playertwo-engines` for Unity, Godot, Unreal or WebAssembly. Otherwise `playertwo-sdk`.
3. Take out what can't come: another store's checkout, ad networks, tracking scripts, secret keys. `playertwo-earn` and
   `playertwo-deploy` say what the rules are.
4. Accounts of its own: see [Connect](https://playertwo.plus/docs/sdk/connect#accounts). Progress of its players:
   `playertwo-saves`, "Bringing progress over".
5. `playertwo-deploy`, kept private. Play it there before adding anything.
6. Then, one at a time: `playertwo-progress`, `playertwo-rooms` in place of its own server if that helps,
   `playertwo-phone`.
7. `playertwo-listing`. A page on itch.io, Steam or GitHub Pages fills most of the form by itself.

Done: it plays at least as well as where it came from, and old players keep their progress.

### C. Make it better

1. `playertwo-analytics` if it has players: the biggest drop is the first job. If it has none, `playertwo-quality-bar`.
2. One thing at a time, from this list:

   | They say, or the numbers say | Load |
   | --- | --- |
   | "It feels weak", "floaty" | `playertwo-game-feel`, `playertwo-controls` |
   | "It looks cheap" | `playertwo-look`, `playertwo-lighting` |
   | "I got bored" | `playertwo-depth`, `playertwo-enemies` |
   | "I didn't know what to do" | `playertwo-front-end` |
   | They leave before playing | `playertwo-loading` |
   | They leave on phones | `playertwo-phone`, `playertwo-performance` |
   | Things float, sink or flicker | `playertwo-scene-check`, `playertwo-physics` |
   | "It lags" online | `playertwo-netplay`, `playertwo-rooms` |
   | It sounds empty | `playertwo-audio` |
   | Nobody comes back | `playertwo-progress`, `playertwo-clips` |
   | Nobody pays | `playertwo-earn` |

3. `playertwo-verify`, then way D. Look at the same number a week later.

### D. Release

1. `playertwo-verify`: play it as a player does, on the real build.
2. `playertwo-deploy`: the right folder, testers first, then live.
3. The first time: `playertwo-listing`, `playertwo-trailer`. Every time: a changelog entry.
4. An hour after: errors on the new build (`playertwo-analytics`). If it is worse, go back first.

Done: the live build has been opened from its page by you, played, and its errors read.

### E. Fix something

| What is wrong | Load |
| --- | --- |
| Reports from players | `playertwo-mcp`, part 4 |
| Crashes, freezes, memory | `playertwo-stability` |
| Slow frames | `playertwo-performance` |
| Black or stuck at the start | `playertwo-loading`; on phones `playertwo-phone`; engine games `playertwo-engines` |
| A build is held or refused | `playertwo-deploy`, parts 5 and 6 |
| An SDK call is refused | `playertwo-sdk` and its table of errors |
| Lost progress | `playertwo-saves` |
| A purchase that didn't arrive | `playertwo-earn`, part 3 |
| Broken since the last release | `playertwo-deploy`, part 4: go back, then look |

Make it happen before you change anything. A fix for a bug you never saw is a guess.

### F. Show it

`playertwo-capture` makes the game filmable. `playertwo-trailer` for the launch film, `playertwo-montage` for a cut to
music, `playertwo-listing` for the page they go on.

## 3. How to work, whichever way

- **See it.** After every change to something visible, run the game and look at a picture, at the size a player has.
- **Small steps that run.** Commit when it works. Never leave it broken to go on to something else.
- **Say what you didn't check.** "Not tried on a real iPhone" is useful. "Should work" isn't.
- **Leave to the person**: publishing the first time, prices, anything that costs money, words sent to players, deleting.
- **Keys** stay in the environment. Never in the game, a commit or the chat.
- When this pack and [the docs](https://playertwo.plus/docs) differ, the docs are right. `get_sdk_docs` over MCP reads
  them from your agent.

## 4. All the skills

**The platform**: `playertwo-sdk`, `playertwo-saves`, `playertwo-rooms`, `playertwo-progress`, `playertwo-earn`,
`playertwo-clips`, `playertwo-deploy`, `playertwo-listing`, `playertwo-mcp`, `playertwo-phone`, `playertwo-engines`,
`playertwo-analytics`.

**The craft**: `playertwo-game-feel`, `playertwo-controls`, `playertwo-front-end`, `playertwo-depth`, `playertwo-enemies`,
`playertwo-weapons`, `playertwo-characters`, `playertwo-maps`, `playertwo-physics`, `playertwo-netplay`,
`playertwo-rhythm`, `playertwo-performance`, `playertwo-loading`, `playertwo-stability`, `playertwo-accessibility`,
`playertwo-verify`, `playertwo-scene-check`, `playertwo-production`.

**The look, the sound and the films**: `playertwo-look`, `playertwo-lighting`, `playertwo-assets`, `playertwo-audio`,
`playertwo-capture`, `playertwo-trailer`, `playertwo-montage`, `playertwo-quality-bar`, `playertwo-style-cel`,
`playertwo-style-pixel`, `playertwo-style-ps1`, `playertwo-style-lowpoly`, `playertwo-style-ink`,
`playertwo-style-painted`.
