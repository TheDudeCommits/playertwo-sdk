#!/usr/bin/env node
/**
 * Does the player stand out from the ground behind them? Compares two boxes of a screenshot in OKLab.
 * Needs ffmpeg on the PATH.
 *
 *   node readable.mjs frame.png --subject 900,420,120,220 --ground 700,420,160,220
 *   (boxes are x,y,width,height in the picture's own pixels)
 *
 * Prints the difference in lightness (dL, 0 to 1) and in colour (dC). Our starting points, not a standard:
 * dL of 0.15 or more reads at a glance; 0.08 to 0.15 needs a clear colour difference (dC over 0.08) or a rim;
 * under 0.08 the subject is found by its movement only.
 * Self-test: node readable.mjs --test
 */
import { spawnSync } from 'node:child_process';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Linear sRGB [0..1] to OKLab. */
export function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Raw rgb24 bytes to their mean, averaged in linear light, in OKLab. */
export function meanLab(bytes) {
  const sum = [0, 0, 0], n = bytes.length / 3;
  for (let i = 0; i < bytes.length; i += 3) for (let c = 0; c < 3; c++) sum[c] += lin(bytes[i + c] / 255);
  return oklab(sum.map((v) => v / n));
}

export function separation(subject, ground) {
  const a = meanLab(subject), b = meanLab(ground);
  const dL = Math.abs(a[0] - b[0]), dC = Math.hypot(a[1] - b[1], a[2] - b[2]);
  const verdict = dL >= 0.15 ? 'reads at a glance' : dL >= 0.08 && dC >= 0.08 ? 'reads by colour: check it for a colour-blind player' : dL >= 0.08 ? 'weak: add a rim or change the ground' : 'lost: found by movement only';
  return { dL: +dL.toFixed(3), dC: +dC.toFixed(3), verdict };
}

function box(file, spec) {
  const [x, y, w, h] = spec.split(',').map(Number);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `crop=${w}:${h}:${x}:${y}`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { timeout: 30_000, maxBuffer: 1 << 27 });
  if (r.status !== 0) throw new Error(String(r.stderr || r.error));
  return r.stdout;
}

const args = process.argv[1]?.endsWith('readable.mjs') ? process.argv.slice(2) : [];
if (args.includes('--test')) {
  const flat = (r, g, b) => Uint8Array.from({ length: 300 }, (_, i) => [r, g, b][i % 3]);
  const white = meanLab(flat(255, 255, 255));
  if (Math.abs(white[0] - 1) > 0.001 || Math.abs(white[1]) > 0.001) throw new Error('white is ' + white);
  if (!separation(flat(230, 220, 200), flat(70, 80, 90)).verdict.startsWith('reads at a glance')) throw new Error('light on dark');
  if (!separation(flat(90, 95, 80), flat(85, 88, 84)).verdict.startsWith('lost')) throw new Error('grey on grey');
  console.log('readable.mjs: ok');
} else if (args.includes('--subject')) {
  const at = (k) => args[args.indexOf(k) + 1];
  console.log(separation(box(args[0], at('--subject')), box(args[0], at('--ground'))));
}
