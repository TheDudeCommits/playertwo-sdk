/**
 * Print screens that carry the right tone: dots, lines and cross-hatching whose ink covers exactly as much paper as the
 * picture is dark, in JavaScript (for canvas and tests) and GLSL (for a material or a last pass).
 *
 *   import { INK_GLSL, inkUniforms, screenOrigin } from './ink.mjs'
 *   // fragment shader: INK_GLSL + your main(), with `dark` from 0 (paper) to 1 (solid ink)
 *   //   vec2 cell = inkCell(gl_FragCoord.xy, uInkOrigin, uInkCell, 0.785);    // dots at 45 degrees
 *   //   float ink = inkDots(cell, dark);
 *   //   gl_FragColor = vec4(mix(uPaper, uInk, ink), 1.0);
 *   // once a frame, for each thing that carries its own screen, so the dots ride along with it:
 *   screenOrigin(THREE, mesh, camera, height, width, material.uniforms.uInkOrigin.value);
 *
 * Self-test: node ink.mjs --test
 */

/** How high the dot shape must be cut for ink to cover `dark` of the paper (fitted to the shape below, within 1%). */
export const cut = (dark) => { const s = Math.min(1, Math.max(0, dark)) * 2 - 1, a = Math.abs(s); return -Math.sign(s) * (0.3957 * a + 0.7144 * a ** 2 - 0.1328 * a ** 3 + 0.0241 * a ** 8); };
/** The dot shape: ink where it is over the cut. Dots grow, meet corner to corner at half, and turn into holes. */
export const shape = (u, v) => 0.5 * (Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v));

export const dots = (u, v, dark) => (shape(u, v) > cut(dark) ? 1 : 0);
/** Straight strokes: width follows the tone. */
export const lines = (v, dark) => (Math.abs(v - Math.floor(v) - 0.5) * 2 < dark ? 1 : 0);

/** Moves a pixel into the screen's own cells: turned by `angle`, `cell` pixels wide, fixed to `origin`. */
export const cellAt = (x, y, [ox, oy], cell, angle) => { const c = Math.cos(angle), s = Math.sin(angle), a = (x - ox) / cell, b = (y - oy) / cell; return [a * c + b * s, b * c - a * s]; };

export const INK_GLSL = /* glsl */ `
float inkCut(float dark) {
  float s = clamp(dark, 0.0, 1.0) * 2.0 - 1.0, a = abs(s), a2 = a * a, a4 = a2 * a2;
  return -sign(s) * (0.3957 * a + 0.7144 * a2 - 0.1328 * a2 * a + 0.0241 * a4 * a4);
}
vec2 inkCell(vec2 pixel, vec2 origin, float cell, float angle) {
  vec2 p = (pixel - origin) / cell; float c = cos(angle), s = sin(angle);
  return vec2(p.x * c + p.y * s, p.y * c - p.x * s);
}
// Each returns 0 (paper) to 1 (ink), one pixel soft at its edge.
float inkDots(vec2 cell, float dark) {
  float h = 0.5 * (cos(6.2831853 * cell.x) + cos(6.2831853 * cell.y)), w = max(fwidth(h), 1e-4) * 0.7;
  return smoothstep(inkCut(dark) - w, inkCut(dark) + w, h) * step(0.004, dark);
}
float inkLines(vec2 cell, float dark) {
  float d = abs(fract(cell.y) - 0.5) * 2.0, w = max(2.0 * fwidth(cell.y), 1e-4) * 0.7;
  return (1.0 - smoothstep(dark - w, dark + w, d)) * step(0.004, dark);
}
// Hatching in up to three directions, one more as it gets darker: a woodcut's shadow.
float inkHatch(vec2 pixel, vec2 origin, float cell, float dark) {
  float a = inkLines(inkCell(pixel, origin, cell, 0.6), min(dark * 1.5, 0.55));
  float b = inkLines(inkCell(pixel, origin, cell, -0.7), clamp((dark - 0.35) * 1.4, 0.0, 0.55));
  float c = inkLines(inkCell(pixel, origin, cell, 1.6), clamp((dark - 0.7) * 1.8, 0.0, 0.6));
  return max(a, max(b, c));
}
`;

export const inkUniforms = (THREE, { ink = 0x1b1f3b, paper = 0xf2e8d5, cell = 7 } = {}) => ({ uInk: { value: new THREE.Color(ink) }, uPaper: { value: new THREE.Color(paper) }, uInkCell: { value: cell }, uInkOrigin: { value: new THREE.Vector2() } });

/** The thing's middle on screen, in gl_FragCoord pixels: the screen's origin, so its dots do not slide over it as it moves. */
export function screenOrigin(THREE, object, camera, height, width, out = new THREE.Vector2()) {
  const p = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld).project(camera);
  return out.set((p.x * 0.5 + 0.5) * width, (p.y * 0.5 + 0.5) * height);
}

if (globalThis.process?.argv?.[1]?.endsWith('ink.mjs') && process.argv.includes('--test')) {
  const N = 400; let worst = 0, last = -1;
  for (let d = 0; d <= 1.0001; d += 0.05) {
    let ink = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) ink += dots((x + 0.5) / N, (y + 0.5) / N, d);
    ink /= N * N; worst = Math.max(worst, Math.abs(ink - d)); if (ink < last) throw new Error('darker is not darker at ' + d); last = ink;
  }
  if (worst > 0.012) throw new Error('the dots carry the wrong tone, off by ' + worst.toFixed(3));
  for (const d of [0.1, 0.5, 0.9]) { let ink = 0; for (let y = 0; y < 1000; y++) ink += lines((y + 0.5) / 100, d); if (Math.abs(ink / 1000 - d) > 0.02) throw new Error('lines at ' + d); }
  const a = cellAt(130, 90, [100, 50], 7, 0.785), b = cellAt(163, 71, [133, 31], 7, 0.785); // the thing and its pixel moved together
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9) throw new Error('the dots slide over a moving thing');
  const inJs = [...cut.toString().matchAll(/0\.\d{4}/g)].join(), inShader = [...INK_GLSL.slice(0, INK_GLSL.indexOf('inkCell')).matchAll(/0\.\d{4}/g)].join();
  if (inJs !== inShader) throw new Error('the shader and the JavaScript cut differently');
  console.log('ink.mjs: ok (dots within ' + (worst * 100).toFixed(1) + '% of the tone asked for)');
}
