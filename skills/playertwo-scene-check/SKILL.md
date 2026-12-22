---
name: playertwo-scene-check
description: Finds floating, sunken, overlapping, flickering and broken geometry in a 3D scene with a script that runs on a live three.js scene or a .glb file. Use when props hover or sink, when surfaces shimmer (z-fighting), after placing things by code or by an agent, after an art pass, or as a check before a release.
license: MIT
---

# Scene check

Nobody walks past every crate. This does. [helpers/scene-check.mjs](helpers/scene-check.mjs) needs nothing installed, reads
the real triangles, and names each piece and by how much.

| It says | Meaning | Measured as |
| --- | --- | --- |
| `floating` | touches nothing that stands on the ground | the gap beneath, in metres |
| `buried` | more than half its surface is under the ground | the share |
| `overlap` | two solids stand inside each other | the depth, over 5 cm |
| `flicker` | two faces in the same place, facing the same way | the shared area |
| `broken` | no triangles, no size, or a corner that isn't a number | which |
| `no-ground`, `nothing-checked` | the check couldn't do its job | treated as a fault, never as a pass |

## Run it

On your scene, in the browser's console or a test page:

```js
import { fromThree, checkScene } from "./scene-check.mjs";
const pieces = fromThree(scene);
const r = checkScene(pieces, {
  ground: (p) => p.name.startsWith("ground"),
  view: { near: camera.near, far: camera.far, distance: 60 },      // the furthest you look closely
});
console.log(r.counts, r.skipped);
console.table(r.faults);
```

On a file, before it goes in the game (exit code 1 when it finds something):

```
node scene-check.mjs level.glb --ground floor
node scene-check.mjs --test
```

`--test` runs eighteen small cases, good and bad, and proves that each check finds its fault and is quiet without it. Run it
once before you trust a clean result.

It works without three.js too. A piece is `{ name, positions, index, matrix }`, in metres, y up. Any engine can write that.

## Tell it what you meant

Mark things in the scene, where the next person sees it:

```js
floor.userData.ground = true;          // the ground: things stand on it, or sink into it
lantern.userData.floats = true;        // meant to hang: also holds up whatever hangs from it
sky.userData.check = false;            // leave out
```

Pairs that are meant to cross go in `allow`, by name, one reason each:

```js
checkScene(pieces, { allow: (a, b, kind) => kind === "overlap" && /^root/.test(a.name + b.name) });   // roots grow through rocks
```

Read `r.skipped` every time. Hidden, skinned and batched meshes are left out and listed. A check that quietly skips is how
one of ours called a map clean: it left out every mesh with "terrain" in its name.

## Mend it

- **Floating.** Put it down by the gap it reports. If many float by the same amount, the pivot is wrong: fix the model, not
  each copy. On a slope, sink the piece until its highest corner touches, or tilt it.
- **Buried.** Usually the pivot is in the middle and the code expected the base. Some depth is right: a post a fifth in
  the ground looks planted.
- **Overlap.** Move them apart, or join them into one mesh and delete the hidden faces. Two walls that meet at a corner
  should share it, not pass through.
- **Flicker.** Three cures, best first: delete the hidden face; move one face by more than the depth step below; or draw a
  true decal with `polygonOffset` (the check leaves those out). Moving by a hair cures it near you and not far away.
- **Broken.** Look at what made it: a division by zero in a generator, a scale of 0, an empty export.

## How far apart is far enough

Two faces flicker when the depth buffer can't tell them apart. The smallest step it sees grows with the **square** of the
distance and shrinks as the near plane moves out:

| Distance | near 0.1 m | near 0.5 m |
| --- | --- | --- |
| 10 m | 0.06 mm | 0.01 mm |
| 100 m | 6 mm | 1.2 mm |
| 500 m | 149 mm | 30 mm |

(24 bits, far plane at 1,000 m or more.) So first move the near plane out as far as the game allows: it costs nothing.
`depthStep(distance, near, far)` gives your number. With `view` set, the check uses four times that.

## What it can't see

- Bodies in motion. For characters, bake a pose to plain geometry and check that, or measure limbs as in
  `playertwo-characters`.
- Whether a gap looks like a mistake. A 3 cm gap in grass is nothing; under a chair in the opening shot it isn't.
- Flicker from shadows or from thin things far away. Film a slow camera move and watch.
- Files packed with Draco or meshopt: check before you pack.
- Whether a player can get through. That is `playertwo-maps`.

It takes seconds for some hundred pieces and longer for detailed ones, so run it on the level, not on one with every
character loaded. For big worlds go tile by tile, with the tile's ground.

## Before you call it done

- [ ] `--test` passes on your machine.
- [ ] `counts` shows the number of pieces you expect, `skipped` holds no surprise.
- [ ] Push one crate up by 10 cm: the check names it.
- [ ] No faults, or each one that is left has a reason in `allow`.
- [ ] Then look: one slow flight round the level, filmed, watched full size.
