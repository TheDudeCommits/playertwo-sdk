---
name: playertwo-sdk
description: Connect a browser game to PlayerTwo with its SDK. Covers the script tag and npm package, init and a late start, the localhost stand-in, test mode, who is playing, guests, the overlay, loading and play calls, errors and a map of every call. Use when a game first gets PlayerTwo, when init fails or a call is refused, or when you need the right p2 call for something.
license: MIT
---

# Connect a game to PlayerTwo

The SDK is one script. It gives your game `p2`: who is playing, saves, trophies, leaderboards, rooms, the store and the
rest. Your game never sees the player's sign-in.

The one rule behind everything here: **the game must play when PlayerTwo isn't there.** On your own site, in a test, on
a bad connection, `init` is refused and the game carries on.

## 1. Put it in

Pick one.

**A game hosted on PlayerTwo.** The SDK is already in every page of the build, first in the head. You still want the tag
while you build, so the same page works on localhost. Having both is fine.

```html
<script src="https://playertwo.plus/sdk/v1.js"></script>
```

**A bundled game (Vite, webpack, esbuild).**

```js
// npm install playertwo-sdk
import { init, on } from "playertwo-sdk";
```

**Unity or Godot.** Use the plugin instead: see the `playertwo-engines` skill.

**An offline or desktop copy made with web tech.** Ship `https://playertwo.plus/sdk/v1.full.js` in your files. `v1.js`
loads its parts (rooms, the stand-in, clips) from PlayerTwo when they are first needed; the full file loads nothing more.

## 2. Start it once, and let it arrive late

`init()` answers in a moment on PlayerTwo. Elsewhere it is refused after 1.5 seconds with the code
`not-on-player-two`. On a slow line PlayerTwo can answer after that, so listen for `ready` too.

```js
let p2 = null;
function goLive(found) {
  if (p2) return;            // once, whichever way it came
  p2 = found;
  showName(p2.player ? p2.player.name : "Player");
}
PlayerTwo.init({ timeout: 1500 }).then(goLive, (e) => playAlone(e.code));
PlayerTwo.on("ready", goLive);
startTheGame();              // now, not after init: never hold the first screen for it
```

`helpers/p2-boot.mjs` does this, with a safe way to make calls before, during and without PlayerTwo.

When it arrives late:

- Read the player's saves before you write one. They may have newer progress than the game started with.
- Send what was earned meanwhile: a trophy once, the best score once. Nothing is earned in a session's first ten seconds.
- Join rooms at the next match, not in the middle of one.
- Call `p2.loading.done()` and, if a round is under way, `p2.gameplay.start()`. What you said before went nowhere.
- Add your `p2.on(...)` listeners now.

## 3. Build on localhost

On localhost a stand-in answers every call from memory. Tell it what your game has, and it refuses a wrong key as
PlayerTwo would.

```js
const p2 = await PlayerTwo.init({
  local: {
    trophies: [{ key: "first-win", name: "First win", tier: 1 }],
    products: [{ key: "gold-skin", kind: "skin", name: "Gold skin", price: 2.99 }],
    params: { room: "482913" },
  },
});
```

- Two tabs are two players in a room. Put them side by side: a hidden tab stops sending.
- `?p2-party` in the address makes the open tabs one party.
- `?p2-net=150,30,0.02` adds a bad line: 150 ms lag, 30 ms jitter, 2% lost.
- `PlayerTwo.env` says where you are: `"p2"`, `"local"` or `"disabled"`.
- In TypeScript, `products` isn't in the `local` type of playertwo-sdk 0.2.24 yet. It works; cast the object.

## 4. Say when it is loading and playing

```js
p2.loading.progress(0.4);   // 0 to 1, as your files arrive
p2.loading.done();          // the first screen is ready to use
p2.gameplay.start();        // a round, level or run begins
p2.gameplay.stop();         // it ends, or the player pauses
p2.gameplay.won();          // the player won
```

PlayerTwo adds no loading screen over your game: until your page draws, the player sees black. So put a title and a bar
in the HTML and CSS of the page, before any script. See the `playertwo-loading` skill.

If you call neither, your analytics can't tell a slow load from a player who left.

## 5. Step back when PlayerTwo is on top

```js
p2.on("overlay", (open) => (open ? pause() : resume()));
p2.on("flush", () => p2.saves.put("slot-1", state));   // closing: waited for, about a second and a half
```

Pause sound and time on `overlay`. In an online match keep the match running and only stop the player's own input.

## 6. Who is playing

| You want | Use |
| --- | --- |
| Their name, picture, level | `p2.player` |
| Something to key data by | `p2.player.id`: theirs for your game only, steady for good |
| To show it isn't a real run | `p2.test` (you, your team, your testers), `p2.demo` |
| To know they have no account | `p2.guest` |
| What link they came by | `p2.params`, or `null` |
| Who brought them | `p2.brought`, or `null` |
| PlayerTwo's iPhone or desktop app | `p2.app`: `"ios"`, `"desktop"` or `null` |
| Proof for your own server | `await p2.identity()`: a signed token, good ten minutes |

Never key data by `handle` or `name`: players change them. Never trust `p2.params`: anyone can make a link.

## 7. Guests

A guest plays without an account, for 10 minutes in all across PlayerTwo. What they earn is kept for them and becomes
theirs when they sign up. The store refuses them with `guest`, so ask first:

```js
async function buy(key) {
  if (p2.guest) return p2.signUp({ why: "To buy the Gold Pack and keep your progress" });
  return p2.store.buy(key);
}
```

After a yes the game closes and opens again signed in. `why` is up to 80 characters. Ask only when the player reaches for
something that needs it, never at the start.

## 8. Refusals

Every call returns a promise. A refusal is an `Error` with a `code` and a `status`. Three rules:

1. No PlayerTwo call may stop the game. Catch each one.
2. Decide by `e.code`, never by the message.
3. Show the player words of your own. `cooldown` means nothing to them.

The codes you will meet are in `references/errors.md`.

## 9. Test mode

Before your game is out, everything you and your testers do is a test: unlocks give no XP, purchases are free, scores show
only to you. After it is out and in your library, you play as anyone does.

For automated checks, your agent asks for test players: up to 8 play links that open in headless Chrome with no sign-in,
each a different player, in test mode, on any build you name. See `playertwo-deploy`.

## How to tell it is right

- Open it by your computer's network address (`http://192.168.1.20:5173`, not localhost). `PlayerTwo.env` is `"disabled"`,
  and the game starts and plays.
- Block `playertwo.plus` in the browser's network tools and load it again. It still starts and plays.
- Open it on localhost. `PlayerTwo.env` is `"local"`, and each call shows in the console as `[PlayerTwo, local]`.
- Open the build from its page on PlayerTwo. `PlayerTwo.env` is `"p2"` and `p2.player.name` is yours.
- Search the code for `await PlayerTwo.init` at the top of the start-up. If the first screen waits for it, move it.

## Usual mistakes

| Mistake | What happens | Instead |
| --- | --- | --- |
| Waiting for `init` before drawing | 1.5 s of black off PlayerTwo | Start the game, let `p2` arrive |
| Opening `your-game.playertwo.cc` to test | The visit goes to the game's page | Play it from its page, or a test player's link |
| Copying `v1.js` into the build | Its parts stop loading about 30 days after a newer SDK | Link it, or ship `v1.full.js` |
| `location.reload()` to get a new build | You get the same build again | `p2.reload()`, at most once in two minutes |
| Treating `p2.studio` as always there | It can be `null` | Check it, keep your own saves as well |

## More

- `references/calls.md`: every call, what it answers, and which skill covers it.
- `references/errors.md`: every refusal code outside rooms and the store.
- Docs: [Starting](https://playertwo.plus/docs/sdk#start), [late start](https://playertwo.plus/docs/sdk#started-late),
  [the stand-in](https://playertwo.plus/docs/sdk#start-local), [every call](https://playertwo.plus/docs/sdk#calls),
  [guests](https://playertwo.plus/docs/sdk#sign-up), [test mode](https://playertwo.plus/docs/sdk#test).
- A game with accounts on its own servers: [PlayerTwo Connect](https://playertwo.plus/docs/sdk/connect#accounts).
