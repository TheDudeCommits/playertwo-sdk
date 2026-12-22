# Light settings by device

Ask once, before the heavy loading, and let the player change it:

```js
const { tier, phone } = await p2.device.get();           // "low" | "mid" | "high"
```

| | low | mid | high |
| --- | --- | --- | --- |
| Main shadow map | 1024, box 15 m | 2048, box 20 m | 2048 in 2 or 3 cascades |
| Who casts | the player and what is near | all actors, large props | everything in the box |
| Shadow redraw | every second frame when nothing is close | every frame | every frame |
| Lights without shadow | 2 | 4 | 8 |
| Lights with a second shadow | none | none | 1 |
| Occlusion | baked only | baked only | baked, plus a small screen pass |
| Contact spot under actors | yes | yes | yes |
| Environment picture | yes, 128 px a side | yes, 256 | yes, 256 |

These are starting values, not measurements of your game.

## What to give up first

1. Pixels. Fewer pixels helps every light at once. In one of our games drawing
   a quarter of the pixels (half the width, half the height) took 9 to 13 ms off a frame of 17 to 19.
2. Screen passes that depend on light: reflections, volumetric shafts, large occlusion.
3. Shadows from anything but the key.
4. The size of the shadow map, then how many things cast.
5. Never the contact spot, the fill or the rim: without them characters stop being readable, and that is the game.

## Fixed rules

- Change settings between rounds, not in a fight: a new light count or shadow type builds shaders.
- Draw one frame with every light, effect and enemy type behind the loading screen, so their programs exist before play.
- Most graphics chips on the web allow 16 pictures in one program. Shadow maps count, and so do environment pictures.
- Judge a setting by its late frames, not its average. Ours steps down when more than a tenth of frames are later than
  1/45 of a second.
