#!/usr/bin/env node
/**
 * One tone curve for the whole game, with its inverse, in JavaScript and GLSL.
 * Middle grey (0.18) comes out as 0.18, black as black, and nothing goes over 1. `contrast` is the only knob.
 * The inverse answers a question every stylised game has: "which scene colour comes out as this palette colour?"
 *
 *   import { tone, untone, sceneColourFor, TONE_GLSL } from './tone.mjs'
 *
 * Use it once, in the last pass, on linear colour, before the sRGB step. Turn the renderer's own tone mapping off.
 * Self-test: node tone.mjs --test
 */
const MID = 0.18;
const k = (contrast) => MID ** contrast * ((1 - MID) / MID);

/** Linear scene value to linear display value, one channel. */
export const tone = (x, contrast = 1.25) => { const p = Math.max(x, 0) ** contrast; return p / (p + k(contrast)); };
/** Linear display value (0 to under 1) back to the scene value that gives it. */
export const untone = (y, contrast = 1.25) => { const v = Math.min(Math.max(y, 0), 0.985); return ((v * k(contrast)) / (1 - v)) ** (1 / contrast); };

export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** "#rrggbb" on screen to the linear [r, g, b] to light the scene or paint an unlit sky with, at exposure 1. */
export const sceneColourFor = (h, contrast = 1.25) => hex(h).map((c) => untone(toLinear(c), contrast));

export const TONE_GLSL = /* glsl */ `
// c: linear scene colour, already times the exposure. uContrast: the same number as in JavaScript.
vec3 toneCurve(vec3 c, float contrast) {
  float mid = 0.18;
  float k = pow(mid, contrast) * (1.0 - mid) / mid;
  vec3 p = pow(max(c, vec3(0.0)), vec3(contrast));
  return p / (p + k);
}
`;

if (globalThis.process?.argv?.[1]?.endsWith('tone.mjs') && process.argv.includes('--test')) {
  const near = (a, b, e = 1e-6) => { if (Math.abs(a - b) > e) throw new Error(`${a} is not ${b}`); };
  near(tone(0), 0); near(tone(MID), MID); near(tone(MID, 1.6), MID);
  for (let x = 0.001, last = -1; x < 60; x *= 1.3) { const y = tone(x); if (y <= last || y >= 1) throw new Error('not rising to 1'); last = y; }
  for (const y of [0.01, 0.2, 0.5, 0.9, 0.97]) near(tone(untone(y)), y);
  // a palette colour survives the trip through the curve
  const back = sceneColourFor('#e8a33d').map((c) => Math.round(toSrgb(tone(c)) * 255).toString(16).padStart(2, '0')).join('');
  if (back !== 'e8a33d') throw new Error('palette colour came back as ' + back);
  console.log('tone.mjs: ok');
}
