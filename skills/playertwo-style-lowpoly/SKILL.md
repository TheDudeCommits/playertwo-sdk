---
name: playertwo-style-lowpoly
description: Make clean, warm low-poly 3D that looks designed instead of unfinished. Covers silhouettes, even facet sizes, a small palette painted by face direction, baked soft shade, warm light with coloured shadows, dressing a scene, and drawing it all in few calls, with a helper that facets and paints any mesh. Use for stylised low-poly games, or when simple models look like placeholders.
license: MIT
---

# Low-poly by design

Few triangles are not a style. Unfinished models have few triangles too. What makes low-poly look intended is care in
the shapes, a small set of colours, and soft light. All three are cheap, and all three are decisions.

`helpers/lowpoly.mjs` turns any mesh into hard facets, paints it from a palette and bakes soft shade.

```js
import { facet, paint, shadeCorners, toThree } from './helpers/lowpoly.mjs';
const rock = facet(geometry.attributes.position.array, geometry.index?.array);
const colours = paint(rock, { top: '#8fae5d', side: '#8a7d6b', under: '#4d4a5a', vary: 0.04, seed: 7 });
shadeCorners(rock, colours, { ground: 0, reach: 0.6 });
const mesh = new THREE.Mesh(toThree(THREE, rock, colours), new THREE.MeshLambertMaterial({ vertexColors: true }));
```

## In order of effect

### 1. Silhouette

Fill the model with black and look at it at the size it has in play. You must know what it is. Then push it: thicker
trunk, larger wheels, a roof that hangs over, a leaning fence. Real proportions look thin and poor at this level of
detail.

- Exaggerate one thing in each model, and let the rest be calm.
- Nothing perfectly straight or parallel in nature or old buildings. Move corners by 3 to 8%.
- Thin things (railings, twigs, ropes) become fewer and thicker. Under two pixels they flicker.

### 2. Even facets

**All facets on screen should be of similar size,** give or take a factor of three. A stone of 20 large faces beside a
fence of 400 tiny ones looks like two games. Give large flat surfaces some cuts, take detail out of small things.

Either all hard edges or clearly divided: rock, wood and leaves faceted; balls, faces and water smooth. Half-smooth by
accident is the commonest sign of a placeholder.

**Cut the corners of what people made.** One small bevel (2 to 4% of the size) on crates, tables and walls catches the
light along the edge. It costs a few triangles and does more than any texture.

### 3. A small palette, painted by direction

- 12 to 20 colours for the whole world, in warm and cool pairs. Every model picks from it. No exceptions "just for this
  one".
- **Tops lighter and warmer, sides middle, undersides darker and cooler.** The helper does it from each face's
  direction. It reads as sunlight before there is a light.
- **Vary each face a little,** 3 to 6% in lightness. None looks like plastic; over 10% looks like noise.
- Large areas of ground: two or three neighbouring colours in soft patches of 3 to 10 m, not one.
- No photo textures. If you need a pattern (planks, tiles), build it as shapes or colour single faces.

**Colours in vertices must be linear.** `paint` converts them. If your dark brown comes out pale and dusty, you gave the
engine raw hex values.

### 4. Soft shade in the corners

Baked shade makes the thing sit on its ground. Darken corners toward the ground and inner angles, up to 30 to 45%, with
the shadow's colour, not black. `shadeCorners` does the ground part. For inner corners bake occlusion into the vertex
colours in your 3D tool, or have a script cast 32 rays from each corner.

Without this step everything seems to float, in any light.

### 5. Warm light, coloured shadow

- One warm sun, 35 to 50 degrees up, from the side. A sky light from above in blue, a ground light in the colour of the
  ground.
- Shadows soft at the edge, blue or violet, never deeper than about half.
- Fog in the colour of the horizon, starting early, very light. It parts the layers of the scene like paper.
- Matt surfaces. No shine except on water, glass and metal, where it should be strong.

Early morning or late afternoon beats noon in nearly every scene.

### 6. Dress the scene

Empty ground is what makes low-poly look unfinished, more than any model.

- **Clusters, not scatter:** one large, two middle, five small, touching each other. Then a gap.
- Something at the foot of each wall and tree: grass, stones, a crate, fallen leaves.
- Three sizes of everything, turned at random, 10% apart in size.
- Paths, worn edges, a fence with a gap: signs that somebody lives there.
- Movement: leaves in the wind, smoke, a bird, water. A few lines in the vertex shader bring a still scene to life.

## Characters

Large head (a third to a quarter of the height), large hands and feet, no separate fingers unless they do something. Two
dots for eyes are better than a bad face. Squash and stretch in the movement does the acting: 10 to 15%, keeping the
volume.

## How it goes wrong

| What you see | Cause |
| --- | --- |
| "Placeholder" | boxes with sharp corners, one flat colour a model, no soft shade |
| "Asset pack" | models from three sources with other facet sizes and palettes: repaint and re-cut them all |
| Plastic | shiny material, no variation between faces, grey shadow |
| Noise | too much variation, tiny triangles far away |
| Pale and dusty | hex colours used as linear |
| Flat | noon sun, or fill as strong as the sun |
| Flicker in the distance | thin triangles: simpler models from 40 m on, merged |

## Check it in motion

From the gameplay camera:

- [ ] Black silhouettes of all models in one row: each one known at once.
- [ ] Turn round once in each place: no view with bare ground up to the horizon.
- [ ] A slow walk: no flicker in trees and fences at 30 m and more.
- [ ] Shadow map off: things still stand on the ground.
- [ ] A grey screenshot: hero and enemies apart from the ground (`readable.mjs` in `playertwo-look`).
- [ ] Beside your target game, at the same size: the facets, not the count, look alike.

## What it costs

It is one of the fastest looks there is, if you use what it offers: no textures and one material for everything.

- **Merge what stands still** into one mesh for each area of 30 to 50 m. **Instance what repeats:** trees, stones,
  grass.
- Aim for under 100 to 200 draws and 200,000 to 500,000 triangles on an ordinary laptop, half of that on a phone.
- Hard facets need three corners for each triangle, about two to three times as many as a smooth mesh: 36 bytes each
  with floats, 20 or fewer if you pack normals and colours into bytes.
- The largest single cost is usually the shadow map, since it draws everything again: leave grass and small stones out
  of it.

Do faceting and painting in a build step, save as glb, and pack it with `node p2.mjs shrink dist --meshopt`
([shrink](https://playertwo.plus/docs/hosting#shrink)).
