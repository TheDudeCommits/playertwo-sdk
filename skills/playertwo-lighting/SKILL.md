---
name: playertwo-lighting
description: Light a 3D browser game for play. Covers key, fill and rim that keep characters readable from every side, shadows that don't crawl, contact with the ground, exposure, night scenes and light budgets on WebGL and WebGPU. Use when characters look flat or turn into silhouettes, when shadows shimmer, leave gaps or cost too much, when a night level is too dark to play, or when adding lights slows the game.
license: MIT
---

# Lighting for play

In a film the light is set for one camera. In a game the player turns the camera round. Light that is beautiful from the
front and black from behind fails half the time. Light for the worst side first.

## 1. Start with three lights and nothing else

1. **Key.** One directional light: the sun, the moon, a window. It has a direction the player could point to, and it is
   the only one that casts the main shadow. Place it to the side and above, 35 to 55 degrees up. Straight down hides
   faces; from behind the camera flattens everything.
2. **Fill.** Light from everywhere, from the sky above and the ground below: a hemisphere light or an environment
   picture. It decides how dark the shaded side is. For play, keep the shaded side readable: the light side two to four
   times brighter than the shaded side by day, up to about eight at night.
3. **Rim.** A light edge that separates bodies from what is behind them. For actors only.

Turn all else off. Put the character in the middle of the level, turn the camera all the way round in eight steps and
look at the sheet. In no view may the character be one flat dark shape. Only when that passes, add lamps, fires and
glows.

**Usual mistake:** adding a fourth and fifth light because the shaded side is dark. The fill was too weak, or the
environment picture was missing.

### A rim that is always there

A real light placed behind the actors is only behind them from one side. For actors, put the rim in their material: an
edge term that follows the view, limited to the side the key comes from, so it still looks like light:

```glsl
float edge = pow(1.0 - max(dot(N, V), 0.0), 3.0);
float side = smoothstep(-0.2, 0.6, dot(N, keyDirection));     // toward the key: it belongs to the scene's light
colour += rimColour * edge * side * inLight;                   // inLight: 0 where the key's shadow falls
```

Keep it thin. A rim round the whole outline makes a character look cut out and pasted in.

## 2. Shadows that don't crawl

A shadow map is a picture with square texels. When its box follows the player smoothly, every edge in the world falls on
different texels in each frame, and all shadow edges shimmer. Move the box in whole texels:

```js
import { followSun } from './helpers/stable-shadow.mjs';
sun.shadow.mapSize.set(2048, 2048);
// each frame, before render:
followSun(sun, player.position, { dir: [-0.4, -0.8, -0.45], radius: 22 });
```

We checked it against three.js itself: over 200 small steps a post's place in the shadow map stays on the same fraction
of a texel. Without it, it wanders over the whole texel.

- **Keep the radius and the direction fixed during play.** Changing either moves every texel. If the sun moves, step it
  on a cut or while the screen is dark.
- **Texel size is what you see.** Radius 22 on a 2048 map is 44 m / 2048 = 2.1 cm a texel. A character needs about 2 to
  3 cm. Make the box smaller before you make the map larger.
- **For wide views** use cascades: a small box near the camera, larger ones further out. three.js has them ready in
  `three/addons/lights/SunLight.js`, moved in whole texels already.
- **Shadows from far things can stand still.** Draw the static world's shadow once, and only the moving things each
  frame.

### Gaps and stains

| What you see | Cause | Do this |
| --- | --- | --- |
| Stripes on lit surfaces | bias too small | raise `normalBias` first, a little (0.02 to 0.05), then `bias` |
| Light leaks at the foot of a wall, feet detached from their shadow | bias too large | lower both; give walls thickness; let the back faces cast |
| Hair or a brim stains the face | the body shadows itself in detail it can't resolve | a larger bias for bodies than for the set |
| Edge a staircase | box too large for the map | smaller radius, then a softer edge |
| Edge too soft everywhere | one blur for all | sharp near contact; soft shade only at a distance |

In current three.js (checked in r186) the soft edge is `PCFShadowMap` with `light.shadow.radius`; `PCFSoftShadowMap`
falls back to it with a warning.

## 3. Contact

More than anything, contact makes a scene look solid. A character without a dark spot under the feet floats, in the best
lighting there is.

- Under each character: a soft dark spot that fades as the feet leave the ground. A flat quad with a gradient is enough.
- In corners and where things meet the ground: baked shade in the texture or the vertex colours. Ambient occlusion over
  the whole screen is the fallback, not the first choice.
- Test: hide the shadow map. The scene should still sit on its ground.

## 4. Exposure

Choose one exposure for each place by looking at a character in the shade and one in the light: both must show their
face. Then leave it. If the game moves between indoors and outdoors, change it over about a second as the player passes
the door, not when the sky comes into view. The curve that turns light into screen colour belongs to `playertwo-look`.

## 5. Night

A night level isn't a dark level. People accept a bright picture as night when the colours say so.

- **Blue shade, not black.** The darkest tenth of the picture still shows shapes. Check on a phone in a lit room.
- **Less saturation in the dark, more near lamps.**
- **Small pools of warm light** where the player should go, and darkness where they shouldn't. Lamps are signposts.
- **Enemies against light.** Place lamps behind the places where enemies appear, or give enemies a rim. A dark enemy on
  dark ground is unfair, not frightening.
- **A light on the player,** soft, small and never explained, about two to three body lengths wide. Nobody notices it
  until you take it away.

If players raise their screen's brightness, the level is too dark. Give them a brightness setting with a picture to set
it by, and don't let it change who can see whom in a game between players.

## 6. What it costs

| Thing | WebGL | Note |
| --- | --- | --- |
| Directional light with shadow | one more draw of everything in its box | the largest part is usually draws, not pixels |
| Point light with shadow | six more draws of the scene | one at most; bake or fake the rest |
| Point light, no shadow | paid by every lit pixel, in range or not | keep to about 4 to 8 at once on ordinary laptops |
| Environment picture | nearly free once filtered | the cheapest good fill there is |
| Emissive surface with a glow picture | nearly free | looks like a lamp; lights nothing |

These are starting points: measure your own scene as `playertwo-performance` shows. Real numbers from one of our games, a
frame of 17 to 19 ms at 2940 by 1912 on an Apple M4: shadows from fires 0.9 ms, a wet-ground mirror 0.5 ms,
reflections in the picture 1.4 ms, multisampling at 4 samples 3.7 ms.

- **Keep the number of lights fixed.** In three.js a change in the count builds new shader programs for every lit
  material, in the middle of play: a stall players can see. Keep a pool of lights, move them to where they are needed,
  and turn unused ones to intensity 0.
- **Many lights:** on WebGPU three.js has clustered lighting (`three/addons/lighting/ClusteredLighting.js`) for many
  small lights. On WebGL, draw glows and light pools on the ground as pictures, and keep real lights for what is close
  to the player.
- **Don't ship a WebGPU-only light setup** unless your listing says the game needs WebGPU ([graphics it
  needs](https://playertwo.plus/docs#dev-graphics)).

Settings for weaker devices, in the order to give things up: [references/budgets.md](references/budgets.md).

## Check

- [ ] Eight views round the character, in the light and in the shade: a face or a shape in each.
- [ ] A slow walk past a post in bright light: the shadow's edge doesn't boil.
- [ ] Shadow map off: things still sit on the ground.
- [ ] The darkest place, on a phone, in daylight: you can play it.
- [ ] No new shader programs during play (`renderer.info.programs.length` stays the same after the first minute).
