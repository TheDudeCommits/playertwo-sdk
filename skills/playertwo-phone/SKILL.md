---
name: playertwo-phone
description: Make a browser game good on real phones and in PlayerTwo's iPhone app. Covers starting without a keyboard or mouse, touch sticks and buttons, the notch and safe areas, orientation, sizes a thumb can hit, picture resolution and frame rate, tab memory, sound that starts, the first screen, and testing. Use when a game is black, silent, slow, reloads itself or can't be started on a phone, or needs touch controls.
license: MIT
---

# Good on a phone

About a third of the games played on PlayerTwo are played on a phone or a tablet. When 36 games there were tried on a
simulated iPhone, these were the problems, worst first: it couldn't be started; there was nothing to steer with; it was
slow because it drew too many pixels; it was too heavy to load; it was black for too long. Work in that order.

## 1. It has to start

Play it on a phone from its page, using one thumb. These four each made a game impossible to play:

- **Waiting for the mouse to lock.** There is no pointer lock on an iPhone. Never wait for `pointerlockchange` to begin.
- **"Press any key".** Start on `pointerdown` as well. Better: any press, on anything.
- **A start-up check that only Safari fails.** Test in Safari's engine: Playwright has it as `webkit`.
- **A sign-in screen of its own.** The player is signed in already: use `p2.player`.

```js
const touch = p2 ? p2.touch.device() : matchMedia("(pointer: coarse)").matches;
startButton.addEventListener("pointerdown", () => { startGame(); if (!touch) canvas.requestPointerLock?.(); });
```

And change the words: "Press Space" on a phone tells the player the game isn't for them.

## 2. Something to steer with

One line makes a keyboard game playable:

```js
p2.touch.controls({ stick: "wasd", buttons: [{ label: "Jump", key: "Space" }, { label: "Dash", key: "Shift" }] });
```

Real key events go to your page, so nothing else changes. Or read the pad yourself:

```js
const pad = p2.touch.controls({ stick: { side: "left" }, buttons: [{ id: "fire", label: "Fire" }] });
// each frame
const { x, y } = pad.stick();            // -1 to 1, right and down positive
if (pad.pressed("fire")) fire();
// in a menu
pad.hide();
```

- **Four buttons at most.** Up to 8 fit; nobody finds the fifth. Do the rest by itself: aim assist, auto-reload, tap a
  thing to use it.
- Put the button used most under the thumb's rest, in the bottom corner. That is the first in the list.
- A shooter or a 3D camera: the stick moves, a drag on the other half looks around. Everything a thumb touches outside the
  pad still reaches your game.
- Your own controls: follow each `pointerId`, and let go on `pointercancel` as well as `pointerup`. A finger lost to a
  notification otherwise leaves the player running for ever.
- Put `touch-action: none` on the canvas, and `user-select: none` on everything, or the page scrolls and selects.

## 3. The edges of the screen

`env(safe-area-inset-*)` is 0 inside PlayerTwo's player. Ask instead:

```js
async function fit() {
  const { insets } = await p2.screen.edges(true);        // the picture goes under the notch, your buttons don't
  hud.style.padding = `${insets.top}px ${insets.right}px ${insets.bottom}px ${insets.left}px`;
}
fit(); addEventListener("resize", fit);
```

- On your own site, fall back to `env(safe-area-inset-*)` in the CSS.
- Keep small targets out of the left 20 pixels: a swipe from that edge leaves the game in the app.
- Size to the window you are given (`innerWidth`, `innerHeight`), and never to `screen.width`.

## 4. Which way up

Say it in the listing: `orientation` is `landscape`, `portrait` or `any`. A landscape game held upright is turned for you:
your page sees a wide window. So don't show your own "turn your phone" screen when the window is already wide.

## 5. Sizes

- Anything pressed: 44 pixels or more each way, 8 apart.
- Text that matters: 12 pixels or more; 14 to read a sentence.
- Test at 844×390, 667×375 and 863×360. The last two are where panels fall off the bottom.
- When the keyboard is up, the window is shorter. Scroll the box being typed in into view, on `resize`.

`helpers/phone-check.mjs` finds small buttons, small text, controls under the notch and a canvas drawn too large. Paste it
into the browser's console, or run it from Playwright.

## 6. Frame rate

Draw fewer pixels first. A phone says `devicePixelRatio` is 3: that is nine times the pixels of 1.

```js
const d = p2 ? await p2.device.get() : { tier: "mid" };
renderer.setPixelRatio(Math.min(devicePixelRatio, d.tier === "low" ? 1 : d.tier === "mid" ? 1.5 : 2));
```

One PlayerTwo game drawing at 3 ran at 13 frames a second on an iPhone. Never go over 2 on a phone.

Then, in this order: shadows off or smaller, post-effects off, fewer draw calls, fewer things alive. In one PlayerTwo game
with 255 bodies on screen, moving the nearest every frame and the rest less often took it from 8 to 48 frames a second.
`playertwo-performance` has the how.

The budget PlayerTwo measures on real phones (`measured.budget` in `get_game_analytics`):

| What | Aim |
| --- | --- |
| Load | 4 s in the middle, 10 s for the slowest tenth |
| Frame rate | 50 in the middle, 30 for the slowest tenth |
| Frames over 25 ms | 10% or fewer |
| Long tasks | 5% of play or less |

## 7. Memory

A phone's browser closes a page that takes too much, and the player sees the game start again. There is no error.

- Near 1 GB in a match, an iPhone may reload the page. Aim for half of that or less.
- Textures are the most of it. A 2,048 picture takes 22 MB on the graphics card however small its file is. Use 1,024 on
  phones, and packed textures (KTX2).
- Free what a level leaves: `geometry.dispose()`, `material.dispose()`, `texture.dispose()`.
- Listen for `webglcontextlost`: call `preventDefault()`, stop drawing, and build again on `webglcontextrestored`.
- Save often. A reload then costs seconds and not the evening.

## 8. Sound

A phone plays nothing until the player has pressed something, and stops when a call comes in.

```js
const wake = () => { if (audio.state !== "running") audio.resume(); };
for (const e of ["pointerdown", "pointerup", "touchend", "keydown"]) addEventListener(e, wake, { passive: true });
document.addEventListener("visibilitychange", () => (document.hidden ? audio.suspend() : wake()));
```

Keep the listeners for the whole game, not for the first press alone. Then check it: `audio.state` is `"running"` after a
tap. In one game it stayed `"suspended"` after every tap, and the game was silent.

## 9. The first screen

Until your page draws, the player sees black (in the iPhone app, your key art). So:

- A title, a picture and a bar in the page's own HTML and CSS, before any script. Under 100 KB.
- Under 15 MB before the first playable moment. Load the rest while they play.
- Never build the whole world in one go. One game was black for 14 seconds; with the work cut into steps and a frame
  between them, its first picture came in about 2.
- `p2.loading.progress(f)` as it goes, `p2.loading.done()` when they can press.

## 10. In PlayerTwo's iPhone app

`p2.app` is `"ios"`. The game always has the whole screen, so hide your full-screen button. `p2.store.buy` works, with the
app's own sheet. Donations, ads, notices and the shop screen aren't there: each says so when asked. Never show a price on
the web or a link to buy there: Apple forbids it.

Vibration (`p2.haptics.tap()`) works on Android and does nothing on an iPhone. Call it anywhere, and never let it be the
only sign that something happened.

## Test it

1. The console at 844×390 with touch on: start, play, pause, buy, leave.
2. WebKit in Playwright: it starts, and has no errors.
3. **A real phone, the one a player has, not yours.** Ten minutes. Is it hot? Did it reload? Can you hear it?
4. Hold it both ways. Turn it in the middle of a round. Take a call.
5. A slow line: 20 Mbps and 60 ms, with the processor slowed four times, is close to a middle Android phone.
6. A week after release, read analytics for phones alone.

If it isn't meant for phones, say so: `"bestOn": "computer"` in the listing. Players are told, and may play on.

## More

Docs: [the whole screen](https://playertwo.plus/docs/sdk#screen-edges), [touch controls](https://playertwo.plus/docs/sdk#touch),
[haptics](https://playertwo.plus/docs/sdk#haptics), [the device](https://playertwo.plus/docs/sdk#device),
[on a phone](https://playertwo.plus/docs/hosting#phone), [best on a computer](https://playertwo.plus/docs#dev-best-on).
