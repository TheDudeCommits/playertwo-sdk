/**
 * The late 1990s console look for three.js (WebGLRenderer): corners that jump on a coarse grid, pictures that swim
 * because they are laid on without perspective, and 15-bit colour with an ordered dither.
 *
 *   import { ps1 } from './ps1.mjs'
 *   const look = ps1(THREE, { width: 320, height: 240 });
 *   scene.traverse((o) => o.isMesh && look.material(o.material));               // MeshLambertMaterial or MeshBasicMaterial
 *   // each frame, instead of renderer.render(scene, camera):
 *   look.render(renderer, scene, camera);
 *
 * Give the look a dial, not a switch: look.set({ wobble: 0.5 }) halves the jump of the corners, { affine: 0 } stops the swim.
 * For WebGPURenderer three.js ships a RetroPassNode (three/addons/tsl/display) to start from.
 * Self-test of the parts that need no GPU: node ps1.mjs --test
 */

/** The console's own dither: added to each 8-bit channel before the low three bits are dropped. */
export const DITHER = [[-4, 0, -3, 1], [2, -2, 3, -1], [-3, 1, -4, 0], [3, -1, 2, -2]];

/** An 8-bit colour as the console would show it at pixel x, y. */
export const to15bit = (rgb, x, y) => rgb.map((c) => { const v = Math.max(0, Math.min(255, Math.round(c) + DITHER[y & 3][x & 3])) >> 3; return (v << 3) | (v >> 2); });

/** A clip-space corner on the grid. wobble 1: whole pixels; 0.5: half pixels; 0: not at all. */
export function snapCorner([x, y, z, w], width, height, wobble = 1) {
  if (wobble <= 0 || w <= 0) return [x, y, z, w];
  const gx = width / 2 / wobble, gy = height / 2 / wobble;
  return [(Math.round((x / w) * gx) / gx) * w, (Math.round((y / w) * gy) / gy) * w, z, w];
}

const PARS = /* glsl */ `
uniform vec3 uGrid; uniform float uAffine;`;
const SNAP = /* glsl */ `
#include <project_vertex>
if (uGrid.z > 0.0 && gl_Position.w > 0.0) {
  vec2 g = uGrid.xy * 0.5 / uGrid.z;
  gl_Position.xy = floor(gl_Position.xy / gl_Position.w * g + 0.5) / g * gl_Position.w;
}
#ifdef USE_MAP
  float swimW = mix(1.0, max(gl_Position.w, 0.001), uAffine);
  vSwim = vec3(vMapUv * swimW, swimW);
#endif`;
const DITHER_GLSL = /* glsl */ `
uniform sampler2D uPicture; varying vec2 vAt;
void main() {
  vec3 c = texture2D(uPicture, vAt).rgb;
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  mat4 m = mat4(-4., 2., -3., 3., 0., -2., 1., -1., -3., 3., -4., 2., 1., -1., 0., -2.);   // m[column][row]
  vec3 v = floor(clamp(floor(c * 255.0 + 0.5) + m[p.x][p.y], 0.0, 255.0) / 8.0);
  gl_FragColor = vec4((v * 8.0 + floor(v / 4.0)) / 255.0, 1.0);
}`;

export function patchShader(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader.replace('void main() {', `${PARS}\n#ifdef USE_MAP\nvarying vec3 vSwim;\n#endif\nvoid main() {`).replace('#include <project_vertex>', SNAP);
  // every later read of the picture's place goes through the un-corrected one
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', '#ifdef USE_MAP\nvarying vec3 vSwim;\n#define vMapUv (vSwim.xy / vSwim.z)\n#endif\nvoid main() {');
  return shader;
}

export function ps1(THREE, { width = 320, height = 240, wobble = 1, affine = 1 } = {}) {
  const uniforms = { uGrid: { value: new THREE.Vector3(width, height, wobble) }, uAffine: { value: affine } }, done = new WeakSet();
  // the 3D picture is kept in linear half floats, so the only loss of colour is the one this pass makes
  const target = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType });
  const small = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), at = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (fragmentShader, texture) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uPicture: { value: texture } }, vertexShader: at, fragmentShader, depthTest: false, depthWrite: false }))); return s; };
  const dither = pass(DITHER_GLSL, target.texture), show = pass('uniform sampler2D uPicture; varying vec2 vAt; void main() { gl_FragColor = texture2D(uPicture, vAt); }', small.texture);
  return {
    target, uniforms,
    material(m) {
      for (const one of [].concat(m)) {
        if (done.has(one)) continue;
        done.add(one); one.onBeforeCompile = (s) => patchShader(s, uniforms); one.customProgramCacheKey = () => 'ps1';
        if (one.map) { one.map.magFilter = THREE.NearestFilter; one.map.minFilter = THREE.NearestFilter; one.map.generateMipmaps = false; one.map.needsUpdate = true; }
        one.needsUpdate = true;
      }
      return m;
    },
    set({ wobble: a = uniforms.uGrid.value.z, affine: b = uniforms.uAffine.value } = {}) { uniforms.uGrid.value.z = a; uniforms.uAffine.value = b; },
    render(renderer, scene, cam) {
      renderer.setRenderTarget(target); renderer.render(scene, cam);
      renderer.setRenderTarget(small); renderer.render(dither, camera);     // dithered at the small size, so the pattern is made of whole art pixels
      renderer.setRenderTarget(null); renderer.render(show, camera);
    },
    dispose() { target.dispose(); small.dispose(); },
  };
}

if (globalThis.process?.argv?.[1]?.endsWith('ps1.mjs') && process.argv.includes('--test')) {
  const ok = (c, m) => { if (!c) throw new Error(m); };
  // a flat colour between two steps comes out, on average, as itself
  for (const v of [37, 100, 133, 200]) { let s = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) s += to15bit([v, v, v], x, y)[0]; ok(Math.abs(s / 16 - v) < 5, `${v} came out as ${s / 16}`); }
  ok(to15bit([255, 0, 255], 1, 2).join() === '255,0,255', 'white and black must stay');
  const m = [-4, 2, -3, 3, 0, -2, 1, -1, -3, 3, -4, 2, 1, -1, 0, -2]; // the shader's table, column by column
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) ok(m[x * 4 + y] === DITHER[y][x], 'the shader has another dither');
  const c = snapCorner([0.3333, -0.7777, 1, 2], 320, 240); ok(Math.abs(((c[0] / 2) * 160) % 1) < 1e-9 && c[3] === 2, 'not on the grid');
  ok(snapCorner([0.3333, 0, 1, 2], 320, 240, 0)[0] === 0.3333, 'wobble 0 still moves');
  const s = patchShader({ uniforms: {}, vertexShader: 'void main() {\n#include <project_vertex>\n}', fragmentShader: 'void main() { texture2D(map, vMapUv); }' }, { uGrid: 1 });
  ok(s.vertexShader.includes('vSwim = ') && s.fragmentShader.includes('#define vMapUv') && s.uniforms.uGrid === 1, 'the patch did not take');
  console.log('ps1.mjs: ok');
}
