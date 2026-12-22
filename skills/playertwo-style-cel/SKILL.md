---
name: playertwo-style-cel
description: Build a 3D game that looks like drawn animation. Covers two flat tones with one hard shadow shared by form and cast shadow, coloured shade, ink lines that keep their width, faces that stay clean, poses held at 12 a second, drawn effects and calm backgrounds, with a three.js material and outline. Use for anime, cartoon or cel-shaded games, or when a toon shader looks like plain 3D with bands.
license: MIT
---

# Cel shading

A toon shader alone looks like cheap 3D. Drawn animation is a set of decisions: few tones, clear shapes, lines where a
hand would put them, and movement in held drawings. Do them in this order. The first three are most of the look.

`helpers/cel.mjs` has the material, the outline and the held clock for three.js.

```js
import * as THREE from 'three';
import { celMaterial, inkLine, heldTime } from './helpers/cel.mjs';
const sun = new THREE.Vector3(0.4, 0.8, 0.45);          // toward the light; every material shares this one
body.material = celMaterial(THREE, { map: skin, sun, shade: 0x8a7bb0 });
body.castShadow = body.receiveShadow = true;
body.parent.add(inkLine(THREE, body, { width: 2.5 }));
```

## 1. Two tones, one edge, one shadow

- **One light tone and one shade tone.** A third band is where it starts to look like a 3D render with steps.
- **The edge is hard,** one pixel soft for clean lines and no more, near or far.
- **The side turned from the sun and the shadow cast on it are the same tone.** This is the rule most toon shaders
  break. In three.js, `MeshToonMaterial` bands the form and then multiplies the cast shadow on top: two different darks
  that overlap. A painter would draw one shape. The helper puts both into one light value before it picks the tone.
- Let the light take a little more than half of each body: put the edge at about 0.12 to 0.16 of the angle term, not at
  0.

## 2. Shade is a colour

Multiply the base by a cool violet or blue, never by grey. Then raise the saturation a little (we use about 1.2). Skin
goes toward red-violet, white cloth toward blue, black hair toward dark blue. If you give a palette by hand, choose the
shade for each material: that is how it is done on paper.

Textures: flat areas of colour, no baked light, no noise, no fine grain. If you can see the weave of the cloth, it isn't
a drawing.

## 3. Line

- **Outline:** a copy of the mesh, turned inside out and pushed out along smoothed normals. Set the width in pixels, not
  in metres, so the line stays a line at any distance, and thin it out for far figures. The helper averages the normals:
  without that the line splits open at every hard edge.
- **Inside lines** where a colour area ends, at the collar, the jaw, the fingers. Draw them in the texture, or give each
  area an id and draw a line where ids meet.
- **Bold on actors, thin or none on the world.** The line says who matters.
- **Ink isn't black.** A very dark violet or brown sits better. A line in a darker tone of the area looks softer still.
- See-through bodies: use an ordered dither and switch the line off, or you see the inside of the shell.

## 4. Faces

Light on a face from normals gives dirty triangles on the nose and cheeks. Keep the face in the light tone at all times
(`litFace: 1` for the head's material) and let only cast shadow darken it, from a hat or a wall. Better, but more work:
replace the normals of the face by those of a simple sphere, so the shadow crosses it in one clean curve.

Eyes, brows and mouth are flat drawings. Draw the eyes over the hair if your style does so.

## 5. Movement in held drawings

- **Hold poses at 12 a second,** 24 for the fastest blows. The camera, the ground and moving through the world stay at
  full rate, or it reads as a slow computer.

```js
const t = heldTime(game.time, 12, fighter.offset);     // another offset for each body, or a crowd moves in step
mixer.setTime(t);
```

- **Take away the in-between.** Fast into the blow (one or two drawings), a long hold on contact, slow back.
- **Smears:** for one drawing, stretch the weapon or limb along its path. For one only.
- The shadow edge may move a little with each drawing. In a game of ours it is redrawn 12 times a second with a small
  noise, and it looks hand-made.

Rules still run on the full clock. Hit tests and input never wait for the next drawing.

## 6. Shine, hair and rim as shapes

- Hair: one bright band across the head that slides when the head turns. No soft highlight.
- Metal: two or three hard stripes, light and dark, set by the view.
- Rim: a hard band on the side of the light only, thin, for actors only.

## 7. Backgrounds and effects

- **Backgrounds are softer than actors:** less contrast, lighter shade, thinner or no line, a little painted texture.
  The actors must be the crispest thing on screen.
- **Effects are drawings too:** two or three flat tones, a clear outline shape, 6 to 10 drawings at 12 or 24 a second,
  no transparent soft particles. Fire, smoke, dust and water splashes should share the same edge as the bodies.
- **An impact frame** (two colours for one or two frames) is for the biggest blow in a match. Not a full white flash,
  not every hit.

## 8. How it goes wrong

| What you see | Cause |
| --- | --- |
| "3D with bands" | three or more tones, soft textures, movement at full rate |
| Two shadows in different darks | cast shadow multiplied over the bands: section 1 |
| Shadow edge full of teeth | shadow map too coarse, or low-poly normals: smooth the normals, shrink the shadow box |
| Lines open at corners | hard normals used for the hull |
| Lines thick on far figures, a black lump in a crowd | width in metres, or no thinning with distance |
| Washed out, colours not as picked | a film tone curve over flat colours: use none, or its inverse (`playertwo-look`) |
| Clean on the monitor, jagged on a laptop | fewer pixels there: lines under 1.5 px break up; keep multisampling or make them wider |

## 9. Check it in motion

From the gameplay camera, not close up:

- [ ] A strip of 12 frames of a walk (`playertwo-quality-bar`): poses change every fifth frame at 60 a second, the
  ground every frame.
- [ ] Turn the camera round a standing figure: the shadow edge moves smoothly; the line neither flickers nor changes
  width.
- [ ] A hand's shadow on a chest has exactly the tone of the chest's own shaded side. Pick both with a colour picker.
- [ ] In a fight with four figures you find yourself at once.
- [ ] At the lowest quality setting the lines are still lines.

## 10. What it costs

- The material is cheaper than a physical one: one texture, one shadow lookup, no environment.
- The outline draws each actor twice. For ten actors of 15,000 triangles that is 150,000 more, small on a computer,
  noticeable on a phone: use a simpler hull there, or outline only the player and what is close.
- Lines found on the whole screen (from ids and normals) cost full-screen passes instead. In one of our games the full
  drawn picture, with inks and paint passes, took 10.5 ms a frame where a plainer version took 7.4, on the same machine
  at 1600 by 900.

On WebGPU, write the same light value in TSL: `ShaderMaterial` and `onBeforeCompile` don't run in `WebGPURenderer`.
