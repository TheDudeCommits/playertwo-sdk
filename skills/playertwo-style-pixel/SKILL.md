---
name: playertwo-style-pixel
description: Make pixel art that holds up in motion, in 2D or as low-resolution 3D. Covers one pixel grid for everything, whole-number scaling to any window, movement and cameras without shaking, palettes and ramps, animation timing, light and effects that stay on the grid, and readable text. Use for pixel-art games, or when sprites shimmer, shake, blur, have pixels of different sizes, or lose their colours.
license: MIT
---

# Pixel art in motion

A single sprite can be lovely and the game can still look wrong. What gives it away is always the same: pixels of
different sizes, sprites that shake against the ground, and effects that ignore the grid. Fix the grid first. It is
code, not art.

`helpers/pixel.mjs` has the grid, the scaling, the palette lookup and a test for screenshots.

## 1. One grid for everything

**Every pixel on screen has the same size and sits on the same grid.** World, characters, effects, light, interface. No
sprite is scaled, turned or moved by part of a pixel.

- Draw the whole game on a small canvas, then enlarge that canvas once, by a whole number, without smoothing.
- Need a bigger enemy? Draw a bigger enemy. A doubled sprite has doubled pixels, and everybody sees it.
- Turning: draw the angles (8 or 16), or turn at low resolution and clean up. A smooth turn at screen resolution breaks
  the grid.

```js
import { fitStage, onGrid } from './helpers/pixel.mjs';
const s = fitStage(innerWidth, innerHeight, devicePixelRatio, { lines: 270 });
canvas.width = s.width; canvas.height = s.height;
canvas.style.cssText = `width:${s.cssWidth}px;height:${s.cssHeight}px;image-rendering:pixelated`;
ctx.imageSmoothingEnabled = false;
```

`fitStage` picks the whole number that comes closest to your design height and fills the window by showing a little more
or less of the world. At 1920 by 1080 with 270 lines one art pixel is 4 screen pixels. Never fill a window by a factor
like 3.7: some pixels become 3 wide and some 4, and they ripple when the camera moves.

Choose the height once: 180 lines for a chunky look, 270 for room and detail, 360 when much text has to fit.

## 2. Move without shaking

Keep true positions as fractions. Round once, when drawing, **after** taking the camera away:

```js
ctx.drawImage(sprite, ...onGrid(thing.x, thing.y, camera));      // floor(thing - camera + 0.5)
```

Rounding the thing and the camera apart gives two roundings that disagree: a hero the camera follows jumps back and
forth by a pixel. In our test over 400 steps the followed runner stays on one column with the first form and wanders
with the second.

- **Diagonals:** at equal speed in x and y, let both step in the same frame, or the path looks like stairs.
- **Slow movement:** under one pixel each few frames it stutters. Move clouds and far layers in even steps, such as a
  pixel every 4 frames.
- **Smooth camera on a coarse grid:** render one pixel more on each side and shift the enlarged canvas by the camera's
  leftover fraction, in screen pixels. The whole picture slides smoothly and the grid inside stays whole.
- **Feet:** the walk moves the body by whole pixels each drawing, and the planted foot stays on its ground pixel. Take
  the distance per drawing from the art, then set the speed. Not the other way round, or the hero skates.

## 3. Palette

- **Few colours, chosen as ramps.** 16 to 48 for a game. Each material gets 3 to 5 steps from dark to light.
- **Shift the hue along the ramp:** shade toward blue or violet, light toward yellow. A ramp in one hue looks like
  plastic. Look at each step: brown to skin can pass through pink by accident.
- **The darkest step isn't black, the lightest isn't white.** Keep both for eyes, sparks and text.
- **The background uses fewer steps in a narrower range** than the actors. That is how actors stand out.
- If you convert pictures or 3D to a palette, compare colours the way the eye does (`nearest()` does it in OKLab) and
  add the colours of thin marks to the palette by hand. Otherwise a thin red scar is swallowed by the nearest skin tone.
- Dither where two large areas meet, in still backgrounds. On things that move it boils.

## 4. Animation

- **Fewer, stronger drawings.** A run in 6 to 8, a blow in 4 to 6: one to get ready, one or none in between, one long
  hold on contact, one or two back.
- Rates: 8 to 12 drawings a second for walking and standing, up to 24 for fast fights.
- Give each drawing its own length in ticks. An even rate is what makes an animation look mechanical.
- **Whole pixels inside the figure too.** Heads that bob move by one pixel. A line that slides by half a pixel has to
  change colour instead: that is sub-pixel animation, drawn by hand, for breathing and slow cloth.
- **Slow motion:** play the drawings slower, but keep drawing the camera and effects at the full rate. Otherwise the
  picture freezes for a sixth of a second at a time and looks like a crash.

## 5. Light and effects on the grid

- Light: move a colour along its ramp by one or two steps. A smooth gradient over pixel art makes new colours by the
  hundred.
- Glows and shadows: 2 or 3 flat rings with a dithered edge, drawn on the small canvas.
- Particles are 1 to 4 pixels, of palette colours, moving on the grid. They shrink or change colour; they don't fade.
- Screen shake moves by whole art pixels, 1 to 3, for a few frames.
- Transparent sprites give colours outside the palette: use a dither pattern, or swap the ramp.

## 6. Low-resolution 3D as pixel art

Render the scene at 270 lines or so, without smoothing, then enlarge.

- Snap the camera to the size of a pixel in the world and shift the picture by the remainder, as in section 2, or all
  edges crawl.
- Flat light in 2 or 3 steps, simple textures of about one texel a pixel, a dark line at the outline.
- Bring the result to the palette in the last pass. In an orthographic view this can pass for drawn art; with
  perspective, distant things turn to noise: hide them in fog of one colour.

## 7. Text

- A pixel font drawn for its size, at that size or an exact multiple. Capitals at least 5 pixels high, small letters
  readable at about 7 with their tails.
- On a small screen check the real size: under 9 screen pixels high, nobody reads it.
- Long texts and settings may use a clear normal font. Better readable than pure.

## 8. Check it

```js
import { checkScreenshot } from './helpers/pixel.mjs';
checkScreenshot(rgba, width, height, scale);   // { mixed: 0, colours: 34, where: [] }
```

Give it a screenshot at the screen's own size. `mixed` counts art pixels that aren't one colour: something was scaled,
turned, smoothed or drawn between pixels. `where` says where. `colours` shows light that left the palette.

In motion, from the gameplay camera:

- [ ] Follow the hero for ten seconds: the hero doesn't shake against the screen, nor the ground against the hero.
- [ ] A strip of 12 frames of a walk: the planted foot stays on its pixel.
- [ ] Resize the window slowly: pixels stay square and equal at every size.
- [ ] `mixed` is 0 in a fight, with effects and interface on.
- [ ] In a grey screenshot at normal size the hero and the danger stand out.

If you use the sliding camera of section 2, take the screenshot with its shift at 0.

## 9. What it costs

Almost nothing: 480 by 270 is a sixteenth of the pixels of 1080p. What can cost is thousands of `drawImage` calls (put
sprites in one atlas; above about 2,000 a frame use WebGL), reading pixels back each frame, and a palette lookup in
JavaScript: do it once when loading, or in a shader. On phones keep the small canvas in whole multiples of device
pixels, not CSS pixels: `fitStage` does.

**Usual mistakes:** art drawn at three different sizes; a smooth light on top; `image-rendering` forgotten, so
everything is soft; a camera that follows with smoothing and rounds in the wrong place.
