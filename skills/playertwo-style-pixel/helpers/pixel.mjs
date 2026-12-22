/**
 * The rules of a pixel grid that holds up in motion, as small functions. No packages, any engine.
 *
 *   import { fitStage, onGrid, nearest, checkScreenshot } from './pixel.mjs'
 *   const s = fitStage(innerWidth, innerHeight, devicePixelRatio, { lines: 270 });
 *   canvas.width = s.width; canvas.height = s.height;                         // draw the game at this size
 *   canvas.style.cssText = `width:${s.cssWidth}px;height:${s.cssHeight}px;image-rendering:pixelated`;
 *   ctx.drawImage(sprite, ...onGrid(thing.x, thing.y, camera));               // every sprite, tile and effect the same way
 *
 * Self-test: node pixel.mjs --test
 */

/**
 * The stage for a window: one art pixel is always a whole number of screen pixels, and the whole window is filled by
 * showing a little more or less of the world, never by stretching. `lines` is the height you design for.
 */
export function fitStage(cssW, cssH, dpr = 1, { lines = 270, min = lines * 0.8 } = {}) {
  const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
  let scale = Math.max(1, Math.round(h / lines));
  while (scale > 1 && h / scale < min) scale--;
  const width = Math.ceil(w / scale), height = Math.ceil(h / scale);
  return { scale, width, height, cssWidth: (width * scale) / dpr, cssHeight: (height * scale) / dpr };
}

/**
 * Where to draw a thing: round once, after the camera is taken away. Rounding the thing and the camera apart makes a
 * sprite the camera follows shake by a pixel. Keep the true positions as fractions; round only here.
 */
export const onGrid = (x, y, camera) => [Math.floor(x - camera.x + 0.5), Math.floor(y - camera.y + 0.5)];

const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function lab(r, g, b) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** The palette colour closest to the eye, not in raw RGB. palette: [[r, g, b], ...]. Returns its index. */
export function nearest(r, g, b, palette) {
  const c = lab(r, g, b); let best = 0, far = Infinity;
  palette.forEach((p, i) => { const q = lab(...p), d = (c[0] - q[0]) ** 2 * 1.4 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2; if (d < far) { far = d; best = i; } });
  return best;
}

/**
 * Reads a screenshot's raw RGBA at the screen's own size and says what broke the grid: blocks of scale x scale pixels
 * that are not one colour (something drawn between pixels, scaled or smoothed), and how many colours are on screen.
 */
export function checkScreenshot(rgba, width, height, scale) {
  const colours = new Set(); let mixed = 0, blocks = 0; const where = [];
  for (let y = 0; y + scale <= height; y += scale) for (let x = 0; x + scale <= width; x += scale) {
    const first = (y * width + x) * 4; let same = true; blocks++;
    for (let j = 0; j < scale && same; j++) for (let i = 0; i < scale && same; i++) { const k = ((y + j) * width + x + i) * 4; same = rgba[k] === rgba[first] && rgba[k + 1] === rgba[first + 1] && rgba[k + 2] === rgba[first + 2]; }
    if (!same) { mixed++; if (where.length < 10) where.push([x, y]); }
    colours.add((rgba[first] << 16) | (rgba[first + 1] << 8) | rgba[first + 2]);
  }
  return { blocks, mixed, share: mixed / Math.max(1, blocks), where, colours: colours.size };
}

if (globalThis.process?.argv?.[1]?.endsWith('pixel.mjs') && process.argv.includes('--test')) {
  const ok = (c, m) => { if (!c) throw new Error(m); };
  for (const [w, h, d] of [[1920, 1080, 1], [1470, 956, 2], [1024, 768, 2], [390, 844, 3], [844, 390, 3], [1366, 768, 1], [3840, 2160, 1]]) {
    const s = fitStage(w, h, d);
    ok(Number.isInteger(s.scale) && s.cssWidth >= w - 0.01 && s.cssHeight >= h - 0.01, 'the window is not filled at ' + [w, h, d]);
    ok((s.cssWidth * d) / s.width === s.scale, 'an art pixel is not whole at ' + [w, h, d]);
  }
  ok(fitStage(1920, 1080).scale === 4 && fitStage(1920, 1080).height === 270, '1080p');
  // a camera that follows a runner: the runner must stand still on screen
  const seen = new Set(), apart = new Set();
  for (let i = 0; i < 400; i++) { const x = i * 0.37, cam = { x: x - 100.3, y: 0 }; seen.add(onGrid(x, 0, cam)[0]); apart.add(Math.round(x) - Math.round(cam.x)); }
  ok(seen.size === 1 && apart.size > 1, 'the followed runner shakes');
  ok(nearest(250, 240, 230, [[0, 0, 0], [255, 0, 0], [255, 255, 255]]) === 2, 'nearest');
  const img = new Uint8ClampedArray(16 * 16 * 4).fill(255); ok(checkScreenshot(img, 16, 16, 4).mixed === 0, 'a clean picture was faulted');
  img[(5 * 16 + 5) * 4] = 0; const bad = checkScreenshot(img, 16, 16, 4); ok(bad.mixed === 1 && bad.where[0].join() === '4,4', 'a half pixel was missed');
  console.log('pixel.mjs: ok');
}
