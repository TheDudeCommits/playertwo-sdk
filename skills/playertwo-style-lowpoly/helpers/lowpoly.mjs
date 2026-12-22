/**
 * Low-poly shapes that look designed: hard facets, colour painted per face from a small palette, and soft shade baked
 * into the corners. Works on plain arrays, so it runs in a build script or in the page, in any engine.
 *
 *   import { facet, paint, shadeCorners, toThree } from './lowpoly.mjs'
 *   const rock = facet(geometry.attributes.position.array, geometry.index?.array);
 *   const colours = paint(rock, { top: '#8fae5d', side: '#8a7d6b', under: '#4d4a5a', vary: 0.04, seed: 7 });
 *   shadeCorners(rock, colours, { ground: 0, reach: 0.6, tint: '#3a3550' });
 *   const mesh = new THREE.Mesh(toThree(THREE, rock, colours), new THREE.MeshLambertMaterial({ vertexColors: true }));
 *
 * One material draws every model made this way, so they can all be merged or instanced.
 * Self-test: node lowpoly.mjs --test
 */

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** "#rrggbb" to linear rgb. Vertex colours are read as linear: hand over raw hex and every dark colour comes out pale. */
export const rgb = (hex) => [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
const random = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Every triangle on its own three corners, with one normal each. Triangles with no area are dropped. */
export function facet(position, index) {
  const n = index ? index.length : position.length / 3, p = [], normal = [], at = (i) => { const k = (index ? index[i] : i) * 3; return [position[k], position[k + 1], position[k + 2]]; };
  for (let i = 0; i + 2 < n; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...x);
    if (l < 1e-10) continue;
    p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) normal.push(x[0] / l, x[1] / l, x[2] / l);
  }
  return { position: new Float32Array(p), normal: new Float32Array(normal) };
}

/** One flat colour a face, by which way it looks. `vary` is how far a face may drift in lightness: 0.03 to 0.06 is plenty. */
export function paint({ position, normal }, { top, side, under = side, vary = 0.04, seed = 1, steep = 0.65 }) {
  const [t, s, u] = [top, side, under].map(rgb), r = random(seed), out = new Float32Array(position.length);
  for (let f = 0; f < position.length; f += 9) {
    const up = normal[f + 1], c = up > steep ? t : up < -0.25 ? u : s, k = 1 + (r() * 2 - 1) * vary * 2.2; // about 2.2 in linear light for one in the eye's
    for (let i = 0; i < 9; i++) out[f + i] = Math.min(1, c[i % 3] * k);
  }
  return out;
}

/** Soft shade near the ground, by height: it seats a thing on its floor. Changes `colours` and returns it. */
export function shadeCorners({ position }, colours, { ground = 0, reach = 0.6, amount = 0.45, tint = '#3a3550' } = {}) {
  const t = rgb(tint).map((v) => v / Math.max(...rgb(tint)));
  for (let i = 0; i < position.length; i += 3) {
    const near = Math.max(0, 1 - Math.max(0, position[i + 1] - ground) / reach), k = near * near * amount;
    for (let a = 0; a < 3; a++) colours[i + a] *= 1 - k * (1 - t[a] * 0.35);
  }
  return colours;
}

export function toThree(THREE, { position, normal }, colours) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

if (globalThis.process?.argv?.[1]?.endsWith('lowpoly.mjs') && process.argv.includes('--test')) {
  const ok = (c, m) => { if (!c) throw new Error(m); };
  // a cube: 8 corners, 12 triangles, and one more triangle with no area
  const p = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1], ix = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5, 0, 0, 1];
  const f = facet(p, ix); ok(f.position.length === 12 * 9, 'the empty triangle stayed');
  const o = { top: '#ffffff', side: '#808080', under: '#000000', vary: 0.04, seed: 3 }, c = paint(f, o);
  let tops = 0; for (let i = 0; i < c.length; i += 9) if (f.normal[i + 1] === 1) { tops++; ok(c[i] > 0.9, 'a top face is not the top colour'); } else if (f.normal[i + 1] === -1) ok(c[i] === 0, 'an under face');
  ok(tops === 2 && Math.abs(rgb('#808080')[0] - 0.2159) < 1e-3, 'hex is not read as sRGB');
  ok(paint(f, o).every((v, i) => v === c[i]), 'the same seed gives other colours');
  const before = c.slice(); shadeCorners(f, c, { reach: 0.5 });
  for (let i = 0; i < c.length; i += 3) ok(f.position[i + 1] === 1 ? c[i] === before[i] : c[i] <= before[i], 'shade in the wrong place');
  console.log('lowpoly.mjs: ok');
}
