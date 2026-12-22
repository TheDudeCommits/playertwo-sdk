#!/usr/bin/env node
/**
 * A sun shadow that does not crawl as the camera moves. The shadow box follows the player in whole shadow-map texels,
 * so every edge in the world falls on the same texels from frame to frame.
 *
 *   import { followSun } from './stable-shadow.mjs'
 *   const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
 *   scene.add(sun, sun.target);
 *   // each frame, before render:
 *   followSun(sun, player.position, { dir: [-0.4, -0.8, -0.45], radius: 22 });
 *
 * `dir` is the way the light travels. Keep `radius` and `dir` fixed during play: changing either moves every texel.
 * A turning sun: step `dir` a little every few seconds, or hold it during play and turn it on a cut.
 * Self-test: node stable-shadow.mjs --test
 */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** The light camera's own axes: the same ones three.js builds when it turns the shadow camera to its target. */
export function lightAxes(dir) {
  const z = norm(dir.map((v) => -v));
  const up = Math.abs(z[1]) > 0.9999 ? [0, 0, 1] : [0, 1, 0];
  const x = norm(cross(up, z));
  return { x, y: cross(z, x), z };
}

/** The centre moved to the nearest whole texel across the light's view. Never further than one texel's diagonal. */
export function snapCentre(centre, dir, radius, mapSize) {
  const { x, y, z } = lightAxes(dir), texel = (2 * radius) / mapSize;
  const u = Math.round(dot(centre, x) / texel) * texel, v = Math.round(dot(centre, y) / texel) * texel, w = dot(centre, z);
  return [0, 1, 2].map((i) => x[i] * u + y[i] * v + z[i] * w);
}

/** Puts a three.js DirectionalLight and its shadow camera over `centre`. */
export function followSun(light, centre, { dir, radius, distance = radius * 3 }) {
  const c = snapCentre([centre.x, centre.y, centre.z], dir, radius, light.shadow.mapSize.x), d = norm(dir);
  light.target.position.set(...c);
  light.position.set(...c.map((v, i) => v - d[i] * distance));
  light.target.updateMatrixWorld();
  const cam = light.shadow.camera;
  if (cam.right !== radius || cam.far !== distance * 2) {
    Object.assign(cam, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: distance * 2 });
    cam.updateProjectionMatrix();
  }
}

if (globalThis.process?.argv?.[1]?.endsWith('stable-shadow.mjs') && process.argv.includes('--test')) {
  const dir = [-0.4, -0.8, -0.45], radius = 22, map = 2048, texel = (2 * radius) / map, { x, y } = lightAxes(dir), post = [3.21, 0, -7.7];
  // where a fixed post in the world lands inside its shadow texel, for a player walking in small steps
  const phase = (centre) => [x, y].map((axis) => { const t = (dot(post, axis) - dot(centre, axis)) / texel; return t - Math.floor(t + 1e-6); });
  const spread = (snap) => {
    const seen = Array.from({ length: 200 }, (_, i) => { const p = [i * 0.0137, 0, i * 0.0091]; return phase(snap ? snapCentre(p, dir, radius, map) : p); });
    return Math.max(...[0, 1].map((a) => Math.max(...seen.map((s) => s[a])) - Math.min(...seen.map((s) => s[a]))));
  };
  if (spread(true) > 1e-4) throw new Error('the post moves inside its texel: ' + spread(true));
  if (spread(false) < 0.5) throw new Error('the test proves nothing: it never crawled');
  const moved = snapCentre([5, 1, 9], dir, radius, map).map((v, i) => v - [5, 1, 9][i]);
  if (Math.hypot(...moved) > texel) throw new Error('snapped too far');
  if (snapCentre([1, 2, 3], [0, -1, 0], 10, 1024).some(Number.isNaN)) throw new Error('straight down breaks');
  console.log('stable-shadow.mjs: ok');
}
