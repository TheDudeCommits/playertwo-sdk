---
name: playertwo-style-ps1
description: Give a 3D game the look of a late 1990s console. Covers low resolution, corners that jump on a coarse grid, textures without perspective, 15-bit colour with an ordered dither, light at the vertices, near fog, small textures and sparse models, with a three.js helper and a dial for how strong it is. Use for retro 3D, lo-fi horror or 32-bit style games, or when a retro filter looks like a filter.
license: MIT
---

# Late 1990s console 3D

The machines of that time drew triangles without depth precision, without perspective in the textures and with few
colours. The look comes from those limits, all together. A filter over a modern scene doesn't have them: smooth models,
sharp textures and soft light show through. Build within the limits, then add the faults.

`helpers/ps1.mjs` does the three faults for three.js.

```js
import * as THREE from 'three';
import { ps1 } from './helpers/ps1.mjs';
const look = ps1(THREE, { width: 320, height: 240 });
scene.traverse((o) => o.isMesh && look.material(o.material));      // basic or Lambert materials
look.render(renderer, scene, camera);                              // instead of renderer.render
look.set({ wobble: 0.5, affine: 0.6 });                            // the player's own dial
```

## In order of effect

### 1. Few pixels, enlarged hard

320 by 240, or 427 by 240 for a wide screen, enlarged without smoothing. No multisampling. This one step does more than
all the others. Everything must read at that size: a face is 12 pixels wide.

Make the enlarged size a whole multiple where you can (240 lines × 4 = 960), with a black frame for the rest: uneven
pixels shimmer when the camera moves.

### 2. Models and textures made for it

| | Then | Do |
| --- | --- | --- |
| Main character | 400 to 800 triangles | separate limbs may overlap at the joints; hands are mittens |
| Enemy | 200 to 500 | |
| A room | 300 to 1,000 | large walls cut into pieces: see step 4 |
| Texture | 64 to 256 pixels a side, 16 or 256 colours | paint light, folds and dirt into it |

- Paint the texture at its real size. A photo reduced to 128 pixels works for stone, rust and cloth if you raise the
  contrast and cut it to 16 to 64 colours.
- No filtering, no smaller copies (the helper sets both). No normal, roughness or gloss maps at all.
- Faces are painted on, eyes too. A few whole textures swapped for expressions.

### 3. Light at the corners

Light was worked out for each corner and blended over the triangle. In today's three.js `MeshLambertMaterial` works it
out for each pixel, which looks too clean. For the real thing, bake the light into vertex colours and use
`MeshBasicMaterial` with `vertexColors: true`; for a moving lamp, change the colours of the corners near it in
JavaScript or in the vertex shader.

No real shadows: a dark round spot under each figure. Strong, coloured light: green tubes, orange lamps, blue night.

### 4. Textures that swim

Without perspective a texture bends along the triangle's diagonal. The helper does it by carrying the texture's place in
a form that cancels the graphics chip's correction.

It is strong on large triangles close to the camera, so strong that a floor can become unreadable. Games of that time
cut floors and walls near the camera into pieces of 1 to 2 m. Do the same: the swim then stays a charm. A large floor
made of two triangles that runs under the camera tears badly.

### 5. Corners that jump

Corners land on whole pixels, so slow movement makes edges twitch. The helper snaps to the low-resolution grid. At 320
by 240 use `wobble` 0.5 to 1. **Snapping to a coarser grid than your picture**, as many filters do, makes a caricature
and tires the eyes.

Keep the player's own hands or weapon steadier (a separate material without the helper, or a wobble of 0.3): they are on
screen all the time.

### 6. Colour in steps

15-bit colour, 32 steps a channel, with a 4 by 4 dither. The helper uses the console's own pattern, and works at the
small size, so each dot of the pattern is one art pixel. We checked it on a graphics chip against the same sum in
JavaScript: every pixel is equal.

Dither after everything else, once. If your page also applies a tone curve afterwards, the pattern turns into noise.

### 7. Near fog and a short view

Fog in one colour, equal to the background, from about 8 to 25 m. It hides the end of the world, sets the mood and saves
drawing. Black for indoors, grey-green or blue-violet for outside. In a chase game push it further out, or players can't
react.

## Movement

- Animation at 15 to 20 poses a second without blending, bodies made of stiff parts. The camera and the control stay at
  60.
- Don't copy the old frame rate or the old controls. Players remember the look, not the wait.
- Cameras: fixed ones for horror, with slow pans. Cut only when the player leaves the picture, and keep the direction of
  the stick until they let go.

## How it goes wrong

| What you see | Cause |
| --- | --- |
| "A filter" | modern models and textures underneath: do step 2 |
| Everybody feels sick | grid coarser than the picture, or full wobble on the whole screen in first person: turn the dial down |
| Floor unreadable, tearing under the camera | triangles too large near the camera |
| Mud | many textures of middle brown without contrast: raise contrast, light with colour |
| The dither is a fine grey veil | made at full resolution, or enlarged with smoothing |
| Text can't be read | interface drawn into the 240 lines: use a clean pixel font, or draw it above at full size |

## Check it in motion

- [ ] Walk slowly along a wall: the texture swims a little, and you can still follow a sign on it.
- [ ] Stand still: nothing moves. Jumping corners in a still view mean the camera itself trembles.
- [ ] Turn quickly: enemies at fighting distance stay readable.
- [ ] A strip of 12 frames: poses hold for 3 to 4 frames, the camera moves in every one.
- [ ] Ten minutes of play by someone else at your default settings, and nobody asks to switch it off.
- [ ] A screenshot has the small number of pixels, each a clean block.

Put the wobble in the settings and start it lower when the player asked for less motion (`(await
p2.device.get()).reducedMotion` on PlayerTwo).

## What it costs

Very little: 320 by 240 is 27 times fewer pixels than 1080p. The snap and the swim are a few instructions. The dither
pass takes about 0.25 ms even at 1920 by 1080 on an Apple M4, and next to nothing at 240 lines. That makes the look a
good choice for phones. What remains is the number of draws: merge the rooms, share one texture sheet for each area.

On WebGPU, `onBeforeCompile` doesn't run. three.js has a `RetroPassNode` in `three/addons/tsl/display` to start from.
