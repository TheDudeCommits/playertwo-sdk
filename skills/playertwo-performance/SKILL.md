---
name: playertwo-performance
description: Keeps frames on time. Covers frame-time tails, finding what is slow, pixel cost, draw calls, pooling and garbage, shader warm-up, picking a quality level with PlayerTwo's device tier, and measuring honestly on a busy machine. Use when a game stutters, runs hot, drops frames in fights or on phones, or before claiming something is faster.
license: MIT
---

# Performance

Players feel the late frames, not the average. A game at "60 fps" that freezes for 200 ms at every first explosion is a
slow game.

## 1. Measure the tail

Record frame times and report the middle, the slowest 5%, the slowest 1%, the worst, the share that came late and the
longest run of late ones. [helpers/frame-stats.mjs](helpers/frame-stats.mjs) does it, in a page or in node:

```js
import { record, summary } from "./helpers/frame-stats.mjs";
const rec = record();
function frame(now) { rec.tick(now); draw(); requestAnimationFrame(frame); }
// after a real fight, not an empty room:
console.table(summary(rec.times()));
```

| On a mid laptop and a mid phone | Aim |
| --- | --- |
| middle frame | under 14 ms for 60 fps |
| slowest 5% | under 20 ms |
| late frames (over 1.5 refreshes) | under 1% |
| worst after the first ten seconds | under 50 ms |

The middle hides alternating frames: 16, 33, 16, 33 has a fine median and looks terrible. One of our quality controllers
judged by the median and sat at 40 to 45 fps, content. Judge by the share of late frames as well.

PlayerTwo shows the real figures from real players, phones and computers apart: https://playertwo.plus/docs/measured

## 2. Find out which side is slow

Do this before touching anything.

1. Draw at a quarter of the pixels (half the width and height). Much faster: you are **pixel bound**. No change: you are
   **processor bound**.
2. Pixel bound: turn passes off one at a time (shadows, bloom, ambient shading, antialiasing) and note what each gives
   back.
3. Processor bound: record a trace, sort by own time. Look at your simulation, then draw calls, then garbage.

In our sword game the frame was 17 to 19 ms and the script only 5 of it. A quarter of the pixels gave back 9 to 13 ms.
No script tuning could have done that.

Write the guess down before you measure. We "knew" that setting shader values was 60% of our main thread. It was 1 to 3%.

## 3. Pixels

- Cap the pixel ratio. 2 is plenty on a phone; a full 3 ran at 13 fps for us, and 1 looked soft.
- Draw solid things front to back, the sky last. Draw a closed body's front faces only. Where both sides are needed, two
  passes (front, then back) saved us 1.5 ms of an 18.5 ms frame against one two-sided pass.
- Big transparent sheets are the dearest thing on the screen: smoke near the lens, full-screen fades, blurred panels over
  the canvas. Shrink them or draw them at half size.
- Don't assume a cache helps. Reusing still shadows halved our draw calls and was slower, because on that laptop copying
  the big shadow picture cost more than drawing it.

## 4. Draw calls and triangles

- Instance everything that repeats. Give the instanced version its own copy of the material: sharing one between
  instanced and plain meshes makes three.js switch programs back and forth. Splitting them took one of our scenes from
  8.0 to 3.2 ms.
- Merge what never moves, by material, in blocks small enough to be left out when off screen.
- Thin with distance, by cost: far traffic in one of our games was most of the picture's triangles (944,000 a frame).
  Simple far versions made it 300,000 with one to three pixels changed.
- Update skeletons, matrices and geometry once a frame, not once a pass. We had 35 render calls, each redoing all of it.
- Send only the part of a particle buffer that is in use: 170 KB a frame became 1.9 KB.

## 5. Garbage

A page that makes several MB a frame will stop to collect it, in the middle of the fight. Make nothing in the frame loop:
no `new`, no array methods that return arrays, no closures, no string building.

- Reuse vectors and arrays. Pool bullets, sparks, sounds and numbers, and size the pool for the worst fight you can stage.
- Keep maths in `Float64Array`s. Plain arrays of numbers made one hot loop produce 4 to 5 MB a frame; typed ones, half a MB.

Check: in the browser's memory tool, record allocations for ten seconds of the busiest fight. Aim under 100 KB a frame.

## 6. First-time stutters

The first time a shader, a picture, a sound or a clip is used, the browser does its preparation in that frame. In our
games the first use of an effect cost 60 to 460 ms, in the middle of a fight.

- **Compile before play, with everything as it will be.** `renderer.compileAsync(scene, camera)` makes programs for the
  current render target, lights and shadows. Bind the real (HDR) target first: we once warmed up for the screen and
  compiled everything again in the first battle.
- **Then draw everything once**, tiny or off to the side, behind the loading screen: each weapon, enemy, effect and
  results screen. One draw also uploads its pictures.
- **Keep one of each alive.** When the last enemy of a kind is removed, its program is freed, and every wave compiles it
  again.
- **Some browsers can't compile in the background.** Without `KHR_parallel_shader_compile`, "is it ready" answers yes at
  once. Compile one at a time, wait on a fence, then use each once.
- **Upload pictures ahead.** `img.decode()` doesn't spare the upload. `createImageBitmap` from a fetched blob took a 2048
  picture from 25 to 83 ms down to 2 to 10.

```js
const target = composer.renderTarget1;        // whatever play really draws into
renderer.setRenderTarget(target);
await renderer.compileAsync(scene, camera);
for (const thing of oneOfEach) { thing.visible = true; renderer.render(scene, camera); thing.visible = false; }
renderer.setRenderTarget(null);
```

Check: count programs after the warm-up and after ten minutes of play (`renderer.info.programs.length`). The difference is
your list of stutters. Name each one.

**It isn't always shaders.** The first play of a clip froze one of our games for 84 to 252 ms. It looked like shaders and was
a search comparing every point with every other point. A trace names the function; read it.

## 7. Pick a level, then let it move

Start from what PlayerTwo knows about the device, before the first frame:

```js
const device = await p2.device.get();                       // ask early: it watches frames for half a second
const level = { low: 0, mid: 1, high: 2 }[device.tier];
renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][level]));
```

https://playertwo.plus/docs/sdk#device

Then a controller that watches play. Ours, after several bad ones:

- Look once a second at the last two seconds. A review fails when more than 8% of frames took over 1.5 refreshes.
- Three failed reviews: one step down. Twelve clean ones: one step up. One change every four seconds at most.
- Undo a step that didn't help. A phone in battery saver runs at 30 whatever you draw; ours cut the picture to the
  floor for nothing.
- Least visible first: a 60 fps cap on 120 Hz screens, pixel ratio, antialiasing, bloom.
- Never switch something that recompiles every material (lights, shadow type) in the middle of play.
- Don't judge during the warm-up.

## 8. Claiming "faster"

Another program using the graphics card can swing the rate two or three times over. So:

- Compare A and B in turn, A B B A, at least six rounds, and change which goes first. In one of our runs whichever ran
  first was slowest in 5 of 6. `compare()` in the helper says "can't tell" when the rounds disagree. Believe it.
- Use the same seed, camera and moment. Freeze time if you can.
- Report milliseconds, not frames a second. A capped 60 hides everything.
- A software-drawn or hidden browser tells you about bytes, counts and script. It says nothing true about frame rate.
- The last word is a real, ordinary laptop on battery and a real phone, warm, ten minutes in.

## Before you call it done

- [ ] `summary()` of the busiest fight, before and after, on one real machine.
- [ ] No new shader programs after the warm-up.
- [ ] Under 100 KB of garbage a frame.
- [ ] The level goes down and comes back up without a visible jump.
- [ ] The picture is the same: compare two frozen frames (see `playertwo-verify`).
