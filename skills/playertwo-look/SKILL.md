---
name: playertwo-look
description: Make a game's picture read as one image instead of many parts. Covers readability of player, enemy and pickup first, a palette with jobs, one tone curve, fog, sky and horizon, and post effects that don't smear. Use when a scene looks flat, muddy, noisy or mismatched, when enemies are hard to see, when colours come out wrong, or before adding any more detail.
license: MIT
---

# One image

A good-looking game isn't one with good-looking parts. It is one where every part agrees about the light, the colours
and what matters. Work from the whole picture down, in this order. Each step makes the next one easier.

## 1. Readability comes first

In half a second a player must find: themselves, what can hurt them, what they can take, where they can go. Check before
any styling, with everything drawn in flat colours, and after every change of palette, fog or light.

```sh
node helpers/readable.mjs frame.png --subject 612,340,60,140 --ground 520,340,60,140
```

It compares a patch on the subject with a patch of what is behind it, in a colour space close to the eye. Our starting
points, for a subject the size of an enemy at fighting distance:

| Difference in lightness | It reads |
| --- | --- |
| 0.15 or more | at a glance |
| 0.08 to 0.15 | only with a clear difference in colour as well (0.08 or more) |
| under 0.08 | lost, whatever its colour |

**Lightness before hue.** Turn a screenshot grey. If the enemy is gone, a red coat won't save it: not in fog, not on a
cheap screen, not for the one man in twelve who sees red and green poorly.

**Three layers.** Decide which is brightest: ground, actors or sky. Keep that order everywhere. A calm world with loud
actors nearly always beats the reverse. In one of our games the enemies were drawn in the same few inks as the street,
at night: it looked good as a poster and nobody could play it.

**Give each role a colour nothing else may have.** Danger, pickup, goal, your team. If the danger colour also appears on
a door, it stops meaning danger.

## 2. A palette with jobs

Pick by job, not by taste, and write it down where the code can read it:

| Job | How many | Rule |
| --- | --- | --- |
| World | 3 to 5 close neighbours | low in saturation, covers most of the picture |
| Shade | 1 | the colour shadows lean to; never black, never plain grey |
| Light | 1 | the colour of the main light, opposite in warmth to the shade |
| Actors | 1 or 2 each | lighter or darker than the world by the table above |
| Signals | 2 or 3 | the strongest colours in the game; danger, pickup, goal |

Warm light with cool shade, or the reverse, does more for a scene than any texture. When both are neutral, everything
looks like plastic.

**Usual mistake:** a palette chosen on a white page. Choose it on a frame of the game, at the size it will have there.

## 3. One tone curve, once

Light in the engine goes far above 1; a screen stops at 1. The curve between them decides the contrast of the whole
game. There must be exactly one, in the last pass, on linear colour, before the sRGB step.

`helpers/tone.mjs` has a curve that keeps middle grey in place, with contrast as its only knob, in JavaScript and GLSL:

```js
renderer.toneMapping = THREE.NoToneMapping;           // the last pass does it, nobody else
// in that pass: vec3 c = toneCurve(texture2D(scene, uv).rgb * exposure, 1.25);  then linear to sRGB
import { sceneColourFor } from './helpers/tone.mjs';
fog.color.setRGB(...sceneColourFor('#c9b79a'));       // the scene colour that comes out as exactly this on screen
```

`sceneColourFor` is the answer to "I typed the palette colour and got another one". Use it for fog, sky, flat-shaded
surfaces and anything that must match the interface.

Signs that the curve is applied twice or not at all: grey blacks, burnt skin, colours that change when a pass is turned
off. **Colours typed as hex are sRGB.** Vertex colours, uniforms and data textures are read as linear by most engines.
Not converting them is why a dark brown comes out pale grey.

## 4. Exposure is set for the actors

Set exposure so the player's character sits near the middle of the range, then make the sky and the ground fit around
it. A meter that reads the whole picture will darken the hero each time the sky comes into view.

If you use automatic exposure, hold it inside about one stop either way, move it over a second or more, and freeze it in
a fight.

## 5. Fog, sky and horizon are one thing

- **Fog has the colour of the sky at the horizon,** not the sky's average. If you can see the line where the ground
  ends, the two don't match. Compare the pixels just above and below the line: they should be within a few levels.
- **Fog is depth, not weather.** Let it start behind the fight. If the enemy you are fighting is fogged, it starts too
  near.
- **Toward the sun it is warmer and lighter.** Blend the fog colour by the angle between view and sun. It is one line in
  the shader and gives a flat plain its depth.
- **The sun in the sky and the light on the ground come from the same place.** If you light with a picture of a sky,
  find its brightest point and put your sun there. Players won't name it, but they notice when the shadow points the
  wrong way.
- **Something must stand on the horizon.** A skyline, hills, a tree line. An empty edge says the world ends there.

## 6. Post effects, one at a time

Each effect must win on a sheet with and without it, moving. Most scenes need two or three.

| Effect | Keep it to | How it goes wrong |
| --- | --- | --- |
| Bloom | things that are light sources | a threshold under 1 fogs the whole picture: put it on linear colour, above white |
| Ambient occlusion | contact and corners, a small radius | dark halos around characters: leave the sky and the actors out |
| Grain | under 2% | hides banding in dark skies; more looks like a fault and ruins the video players share |
| Vignette | barely visible | the corners hold the health bar |
| Motion blur | fast weapons and wheels, not the camera | aiming becomes guessing |
| Depth of field | menus and cut scenes | in play it hides what the player is about to look at |
| Temporal smoothing | still scenes with fine detail | trails behind fast fighters: it needs correct motion for skinned bodies, or leave them out |

**Nothing between the lens and the action.** Smoke, sparks, light shafts and screen dirt that cross the fight look rich
in a still and are in the way in play. Let them start behind the actors, and let a hit effect be gone in a few frames.

**No full-screen flashes** except for the rarest moment in the game, and never more than three in a second: it can cause
a seizure. Follow `(await p2.device.get()).reducedMotion` on PlayerTwo, or the browser's own setting, and drop them for
players who asked for calm.

## 7. How sharp it needs to be

The picture you judge must be the picture players get. A thin line or a fine pattern that is fine on a large retina
screen can turn to mush when a laptop runs at 60% of its pixels. Look at every fine detail at the lowest scale your
quality settings may choose. If it breaks there, make it thicker or take it out for that setting.

`p2.device.get()` gives a starting tier for a device ([device](https://playertwo.plus/docs/sdk#device)); what a setting
should cost is in `playertwo-performance`.

## 8. What it costs

Measured on an Apple M4 at 1920 by 1080, the whole last pass (curve and conversion) is about a quarter of
a millisecond. Fog by angle is free in practice. What costs is every separate full-screen pass with many samples: large
blurs, reflections, occlusion. Put curve, grade, grain and vignette in the one last pass.

## Check

- [ ] Grey version: player, enemy and pickup found at once, in the darkest and the brightest place.
- [ ] `readable.mjs` on three ordinary fights: no subject under 0.08.
- [ ] One tone curve; a palette colour typed in the code reads the same on screen, within 2 levels.
- [ ] No visible line at the horizon, looking in eight directions.
- [ ] Every effect switched off once on a moving sheet, and missed.
