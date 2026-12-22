---
name: playertwo-style-ink
description: Make a game look printed or inked. Covers a two or three ink palette, large black shapes, halftone dots, hatching and woodcut lines that carry the right tone and don't shimmer when things move, paper, misprint, and keeping enemies readable, with shader functions and JavaScript twins. Use for comic, poster, woodcut, risograph or newspaper looks, or when a halftone effect crawls, moires or hides the action.
license: MIT
---

# Ink and print

Print is a look of leaving out: a few inks, flat areas, one bold drawing. The dots and lines come last. Most failed
attempts begin with a dot filter over an ordinary 3D picture, and that is the one part you could do without.

`helpers/ink.mjs` has dots, lines and hatching in GLSL and JavaScript.

## In order of effect

### 1. Choose the inks

Two or three inks and the paper. That is the whole palette, interface included.

- **Paper:** warm off-white, or a middle tone (kraft, pale green).
- **The dark ink:** almost black with a hue: blue-black, brown-black. It carries drawing and shade.
- **The loud ink:** red, orange, yellow. **It belongs to the game:** danger, enemy, goal. If it is also on the roofs, it
  says nothing.
- A third ink for places or times of day. Change it between levels: a new level for the price of a colour.
- Where two inks overlap they multiply. Red over blue gives a dark third tone, free.

### 2. Large shapes of black

Shade is a shape, not a gradient. One hard edge between light and shade, large and simple, across all objects in the
scene. A wall in shade is one flat dark area with the window cut out in paper colour.

- 25 to 40% of the picture dark, in few pieces. Squint: three or four large areas, no more.
- Details inside the dark: a few lines in paper colour, not many.
- Skies as in a poster: a flat colour, a big sun, stripes, one cloud with a hard edge.

### 3. Keep the actors loud

This look hides enemies better than any other, since all things share the same inks. One of our games was scored well on
stills, round after round, and was hard to play for this reason. So:

- **World calm, actors loud.** World in paper and one light ink; actors in full dark ink with the loud ink on them.
- A paper-coloured edge of 2 to 4 pixels round each actor, like a cut-out. It works in front of anything.
- No pattern on actors, or a much coarser one than behind them.
- Avoid night with dark inks for fighting. If it must be night, turn it round: dark paper, light actors.
- Test with `readable.mjs` in `playertwo-look`: 0.15 or more between each actor and its background.

### 4. Line

Bold for the outside of actors, thin or none for the world. A line that changes in width looks cut or drawn: thicker on
the shaded side, open on the lit side. For woodcut, end the lines in points.

### 5. Dots and hatching, last

Use a pattern for one thing: the middle tone between paper and ink. Large quiet areas (sky, walls, far ground), never
everywhere.

```glsl
// INK_GLSL from ink.mjs goes above; dark: 0 is paper, 1 is solid ink
vec2 cell = inkCell(gl_FragCoord.xy, uInkOrigin, uInkCell, 0.785);   // 45 degrees
float ink = inkDots(cell, dark);
gl_FragColor = vec4(mix(uPaper, uInk, ink), 1.0);
```

- **The right tone.** Dots of a radius taken straight from the darkness come out too light or too dark. The helper's
  dots cover exactly the share of paper you ask for (within 0.1% in our test, about 1.5% on a graphics chip at 7 pixels
  a cell), so your light stays your light.
- **Cell size:** 6 to 10 screen pixels at 1080p. Under 5 it turns grey or makes moire on another screen; over 14 it eats
  the shapes.
- **Angles:** one ink 45 degrees, the second 75, the third 15. Equal angles give stripes.
- **Hatching** in up to three directions, one more as it gets darker (`inkHatch`). Its tone is approximate: it is for
  shade, not for portraits.

## Patterns that don't crawl

This decides whether the game can be played. A pattern fixed to the screen stands still while the world moves behind it,
like a dirty window. A pattern fixed to the surface shrinks to noise in the distance. What works:

- **Tie the pattern to the thing on screen.** Take the object's middle, in pixels, as the origin of its grid, each
  frame. The dots ride along and keep their size:

```js
import { screenOrigin } from './helpers/ink.mjs';
screenOrigin(THREE, wall, camera, drawingHeight, drawingWidth, wall.material.uniforms.uInkOrigin.value);
```

- **When the camera comes closer, don't scale the cells smoothly.** Keep their size, or double it in one step at a cut.
- **For the ground and the sky:** flat tones without pattern, or lines painted in the texture.
- **While the camera turns quickly,** pull the pattern toward flat tone. Nobody misses it, and the picture calms down.
- **Judge at the lowest resolution your settings may choose.** Our dots turned to mush when a laptop lowered its
  resolution. Set the cell in real screen pixels, or switch the pattern off at that step.

## Paper and misprint

- Paper grain at 2 to 4%, fixed to the screen, still. Animated grain is film, not print.
- Shift the loud ink by 1 to 3 pixels in one direction, for the whole picture, always the same. It makes the look at
  once. Leave it off text and small icons.
- Rough edges: move the threshold between ink and paper by a little noise that is fixed to the object.
- If you want it to live, redraw the noise 6 to 8 times a second, on menus and big moments only.

## Movement

Few drawings: 8 to 12 poses a second for bodies, the camera at full rate. Effects are cut-outs: a star of loud ink for
two or three drawings, smoke as flat shapes with a hard edge. Never a soft particle and never half-transparent.

## How it goes wrong

| What you see | Cause |
| --- | --- |
| A photo behind a dot filter | gradients and textures left underneath: flat shapes first |
| Shimmer, headaches | pattern fixed to screen or surface; cells too small |
| Grey soup | pattern everywhere: no clean paper, no solid ink |
| Where is the enemy? | loud ink spent on the world; same inks for all |
| Moire in videos | cells under 6 px; video compression makes it worse: look at a compressed clip |
| Colours wrong | tone curve over the inks: write them straight to the screen, or use `sceneColourFor` in `playertwo-look` |

## Check it in motion

- [ ] Walk past a wall with a pattern: the dots go with the wall.
- [ ] Turn the camera quickly and slowly: no flicker, no moving stripes.
- [ ] Ten seconds of a fight, muted, at half size: a stranger points at every enemy.
- [ ] A strip of 12 frames: patterns on a moving thing look the same in each.
- [ ] The same clip after compression to 5 Mbit/s: still clean.
- [ ] Without the pattern the picture still looks like print. If not, go back to steps 1 to 3.

## What it costs

Flat colours are as cheap as it gets. Dots, lines or three-way hatching over the whole 1920 by 1080 picture each take
about 0.15 ms on an Apple M4. Measure on your weakest device. The lines found from depth and normals cost more: a second
set of pictures plus a full-screen pass.
