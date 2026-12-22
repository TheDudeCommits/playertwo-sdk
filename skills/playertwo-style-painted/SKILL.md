---
name: playertwo-style-painted
description: Make a 3D game look painted while it stays readable in play. Covers painting the assets before touching a shader, grouping light into a few masses, broken edges, detail only where the eye should go, strokes fixed to surfaces, and a painter's filter for textures or backgrounds that keeps edges firm. Use for painterly, storybook, gouache or oil looks, or when a brush filter smears characters, boils in motion or eats the frame time.
license: MIT
---

# Painted, and still playable

A painter decides what to leave out. A filter leaves out the same amount everywhere, and then the hero's face is as
vague as the wall. So most of a painted look is made before the shader: in shapes, colours and textures. The filter is
the last ten percent, and only for the background.

`helpers/paint.mjs` has the filter in JavaScript, for textures at build time, and in GLSL.

## In order of effect

### 1. A few large masses of light

Squint at a good painting: three to five areas, each with one main value. Do the same with the scene.

- Decide for each place: what is the lightest area, what is the darkest, where is the hero against them.
- Light side and shade side differ in hue, not only in brightness: warm and cool.
- **Less contrast inside each mass, more between them.** Bring textures down to a narrow range so they don't break up
  the masses.
- Let far things join the sky: lighter, bluer, less detail, in two or three clear steps.

### 2. Paint the textures

The cheapest painted look and the only one that can't shimmer.

- Base in two or three broad colours, then a few strokes along the form: down a trunk, along a plank, round a stone.
- Edges get a lighter stroke, corners a darker, cooler one. That replaces most of the lighting detail.
- Vary the hue in the strokes: green with some ochre and some blue. A painter never uses one green.
- Large strokes for large things. One stroke width in metres for the world, about 5 to 15 cm, half of that for
  characters.

To turn photos or generated textures into strokes, run them through the filter once, when you build:

```js
import { paintFilter } from './helpers/paint.mjs';
const out = paintFilter(rgba, width, height, 5);      // radius in pixels: about half a stroke's width
```

It flattens small detail and keeps edges: in our test speckle falls to under a third while a hard edge keeps 94% of its
step. Filter the colour map. Lower the normal map to a third or leave it out. Roughness: one value for each material.

### 3. Light with a brush

- Two or three soft steps instead of a smooth fall from light to shade. The step is wider than in a cartoon.
- **Break the edge:** add a stroke-shaped noise, fixed to the surface, to the light value before the step. The border
  between light and shade then looks dabbed on.

```glsl
float dab = texture2D(uStrokes, vUv * 3.0).r - 0.5;                 // a tiling picture of brush strokes
float lit = smoothstep(0.05, 0.30, dot(N, sun) * shadow + dab * 0.25);
vec3 colour = base * mix(shadeTint, lightTint, lit);
```

- Shade is a colour. No black, no grey.
- Highlights: few and thick. One dab on the metal, none on the cloth.

### 4. Strokes on the outline

Hard straight edges give the model away. Leaves, grass, roofs and clouds get cards with stroke-shaped cut-outs along the
edge, 1 to 3 strokes wide. Fix them to the thing, turned to face the camera a little. Bushes are balls of such cards
with **the normals of the ball**, or they flicker between light and dark.

### 5. The filter over the picture, for the background only

If you want more, run the painter's filter over the finished background:

1. Draw the world without actors, effects and interface at half size.
2. Filter it with radius 3.
3. Draw it at full size, then draw actors and effects on top, unfiltered, using the world's depth.

The actors stay crisp in front of a painted world. That is also what helps the player: the eye goes to the sharpest
thing.

**Never filter the interface, the aim point or the enemies.**

### 6. Canvas, very little

Paper or canvas structure at 1 to 3%, fixed to the screen. If you notice it after a minute, it is too much.

## Where the detail goes

Three levels, on purpose:

- **Full:** the hero, enemies, what can be picked up, faces.
- **Half:** what is within reach, the path.
- **Little:** everything else. Flat strokes, no small things.

A lantern beside the door you should take gets more strokes than the whole wall. In painting that is composition; in a
game it is also the way sign.

## Patterns that don't boil

- Strokes belong to the surface or to the object, never to the screen. Strokes fixed to the screen make the world swim
  behind glass.
- Strokes redrawn at random each frame boil. If you want life, change them 4 to 8 times a second on a few things:
  flames, water, a portrait.
- A stroke must not get smaller than about 3 pixels: give stroke textures smaller copies whose contrast fades out.
- The filter decides anew for each pixel in each frame. On fine, high-contrast detail (leaves, railings) it flickers
  when the camera moves. Calm the source first: fewer small things, lower contrast.

## How it goes wrong

| What you see | Cause |
| --- | --- |
| "A photo with a filter" | realistic textures and light underneath: steps 1 to 3 first |
| Faces and hands melt | the filter ran over the actors |
| It crawls when walking | screen-fixed strokes, or fine detail under the filter |
| Muddy | shade made with grey; too many middle tones |
| Nothing stands out | the same stroke and the same detail everywhere |
| Frame time doubled | filter at full size: see below |

## Check it in motion

From the gameplay camera:

- [ ] Reduce a frame to 32 by 18 pixels: the masses are clear, and so is the hero's place.
- [ ] Walk forward for ten seconds, then watch a strip of 12 frames: strokes stay on their surfaces.
- [ ] A fight in front of the busiest background: each enemy found at once (`readable.mjs` in `playertwo-look`, 0.15 or
  more).
- [ ] Filter off: it still looks painted. If not, the filter is carrying too much.
- [ ] The lowest quality setting, filter off, is a version you would ship.

## What it costs

Painted textures cost nothing extra. The filter is expensive, so measure before you fall in love with it. On an Apple
M4, the pass alone:

| | radius 3 | radius 4 |
| --- | --- | --- |
| 1920 by 1080 | 7.7 ms | 14.5 ms |
| 960 by 540 | 2.0 ms | 3.6 ms |

Slower chips need several times as long: measure on yours. So: half size, radius 3, background only, and off for the low
and mid tier. Try it on the weakest device you support.

An attempt of ours to save work by writing only to the two sectors a sample touches, with a computed array index, was
three times slower on the same chip. Keep the plain loop unless you have measured something better.
