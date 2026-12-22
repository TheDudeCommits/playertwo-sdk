---
name: playertwo-capture
description: Make a browser game that can be filmed and tested frame by frame. Covers a clock you step by hand, repeatable seeds, a scripted player, a free camera, a clean feed, frame-exact capture to video, sound rendered with it, and letting players clip their own play. Use before making a trailer, screenshots or visual tests, when captured video stutters, or when a bug has to be shown the same way twice.
license: MIT
---

# Stepping a game for film and tests

Screen recording drops frames, shows the mouse and never gives the same take twice. A game that can be stepped gives
perfect frames on any machine, and the same setup gives you screenshot tests, bug reports you can replay, and trailers.
Build it early: it takes an afternoon, and later it takes a week.

## 1. A clock you step by hand

Everything in the game must take its time from one place. In normal play that is the browser. In film mode it is a
counter that moves only when the capture script says so.

```js
// first thing in the page, before any game code
import { installFilmClock } from './film-clock.mjs';
const seed = new URLSearchParams(location.search).get('film');
if (seed !== null) window.__film = installFilmClock(window, { fps: 60, seed: Number(seed) });
```

`helpers/film-clock.mjs` replaces `requestAnimationFrame`, `performance.now`, `Date.now`, the timers and `Math.random`.
One `__film.step(1)` is exactly 1/60 s to the game, whether the frame took 3 ms or 3 s to draw.

- **One frame is one simulation step and one draw.** If your loop runs a fixed step inside a variable frame, check that
  it does exactly one step per film frame. Two steps, then none, looks like stutter in the film.
- **Hit stop and slow motion are part of the game's time,** scaled from the same clock. A second clock drifts.
- **What the helper can't hold:** CSS animations, `<video>`, workers, physics that run on their own thread, sound. Keep
  them out of a take or drive them from `__film.now()`.

**Film mode must never be on by accident.** Read it from the address, show nothing for it in the menus, and refuse to
submit scores or save while it is on.

## 2. The same take twice

- **Every random number comes from a seeded stream.** Use one stream for the rules and another for looks (sparks, dust),
  so an extra spark never changes who wins.
- **Nothing depends on how fast things load.** Wait for everything, then start the clock.
- **Order counts.** Loop over arrays, not over things whose order changes with timing.

**Test:** run a seed twice for 600 frames and compare a hash of the game's state every 60 frames, then compare the
frames themselves. If they part at frame 240, look at what happened at 239. The first cause is nearly always a forgotten
`Math.random`, a timer or a load that finished in between.

## 3. Someone to play

You need play that looks like a person's. Two ways:

- **Record inputs** from a real run: the tick and the press. Play them back with the same seed. Best for feel.
- **A scripted player** that presses the same buttons as a person, through the same input code. Best for many takes.

A scripted player gives itself away. Limit how fast it turns, let it look before it acts, make it miss now and then, and
give it 0.2 s to react. A camera that snaps onto each target in one frame looks like a cheat, because it is one.

**Film many, keep few.** Run 50 seeds without drawing, log what happens in each (streaks, near misses, the last second),
rank them, then draw only the best five.

## 4. Cameras and a clean feed

| Switch | What it does |
| --- | --- |
| `?film=<seed>` | film clock, seeded, no saves, no scores |
| `&hud=0` | no interface, no names, no hints, no debug text |
| `&cam=<name>` | the player's camera, or one of a few named ones: low, side, orbit, wide |
| `&at=<state>` | starts at a named moment: level 3, boss, last wave |
| `&size=1920x1080` | a fixed picture size whatever the window |

- **Two feeds of one take:** with the interface and without. The seed gives you both.
- **Most shots use the player's camera.** That is the game people will get. A free camera is for scale and for place.
- **A free camera moves like a thing with weight:** it eases in and out, keeps its height above the ground, never goes
  through a wall.
- **Frame for tall video as well.** Keep the action in the middle third, and one take serves 16:9 and 9:16.

Say when the game can be filmed: set `window.__filmReady = true` once the first real frame is on screen.

## 5. Capture

```sh
node helpers/film.mjs --url "http://localhost:5173/?film=7&hud=0" --seconds 12 --skip 3 --out take-07.mp4
```

It opens Playwright's own Chromium without a window, steps the clock, reads each frame and pipes it to ffmpeg. Expect it
to run far slower than real time: that is fine, every frame is right. The rules it follows, and yours should too:

- **Hard limits on every ffmpeg call:** a frame count, a file size and a time limit. A filter that pads sound without an
  end once wrote 23 GB of silence on our disk.
- **A stand-in for pointer lock.** On a Mac, a page that locks the pointer can take the real mouse, even with no window.
  The helper answers the game without locking anything.
- **Frames are found with `Math.round(t * fps)`, never by cutting off.** Cutting off repeats one frame and skips the
  next several times a second, and it looks like a slow game.
- **Never the person's own browser.** Use the one that comes with Playwright.
- A browser without a window may draw with the processor instead of the graphics chip. Log the renderer's name, and
  compare one frame with a real browser before you film everything.

## 6. Sound for a stepped film

Sound can't be recorded while frames are stepped. Log it, then render it:

1. In film mode write a line for each sound: film time, name, take, level, pan, pitch.
2. After the take, play the list into an `OfflineAudioContext` (or mix it with a script) through the same buses.
3. Join the two. Check one hard contact: sound and picture within one frame.

## 7. Check the film, not the code

Look at a strip of consecutive frames (`playertwo-quality-bar` has the tool), then measure:

- **Doubled frames:** `check-film.mjs` in `playertwo-trailer` counts them. In a stepped film it must say 0.
- **Shake:** the whole picture shouldn't move back and forth between frames. Ours stays under 3 px at 4K.
- **Same seed, same film:** two takes match.

Filming finds real bugs. The first clean film of one of our games showed that most footsteps were missing and
that the camera lurched. Neither had been noticed in play.

## 8. Tests from the same setup

- **Picture tests:** five named states, a fixed seed, one frame each, compared with a kept picture. Allow a small
  difference, since graphics chips round differently. Look at each change before you accept it as the new one.
- **Bug reports with a seed:** put the seed, level and build into every report. On PlayerTwo: `p2.bugs.context({ seed,
  level })` sends them along with the player's words ([bug reports](https://playertwo.plus/docs/sdk#bug-reports)).

## 9. Players film too

Turn on clips and PlayerTwo keeps the last seconds of play for a player who wants to share them:

```js
await p2.clips.setup({ seconds: 20 });
if (p2.clips.available()) p2.clips.mark('last-stand', { title: 'One left, no health', after: 2 });
```

It records the page's largest canvas, at least 320 by 180, at 30 frames a second, not the HTML above it. So a score that
matters in a clip has to be drawn in the canvas. How to choose the moments is in `playertwo-clips`; the calls are in
[clips](https://playertwo.plus/docs/sdk#clips).

## What it costs

Nothing in play: the film clock is never installed. In a clip-enabled game the browser encodes a second picture while
the player plays; check your frame times with clips on, on a mid-range laptop.

## Check

- [ ] The same seed gives the same 600 frames twice.
- [ ] A captured take has 0 doubled frames and the exact frame count you asked for.
- [ ] No interface, cursor or debug text in the clean feed.
- [ ] Film mode can't save, score or spend.
- [ ] One contact, checked frame by frame, has its sound within a frame.
