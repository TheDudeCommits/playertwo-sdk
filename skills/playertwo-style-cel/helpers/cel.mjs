/**
 * Cel shading for three.js (WebGLRenderer): one flat light tone and one flat shadow tone, the same shadow tone for the
 * side turned from the sun and for what is cast onto it, plus an ink line round the shape. Skinned and instanced meshes work.
 *
 *   import * as THREE from 'three'
 *   import { celMaterial, inkLine, heldTime } from './cel.mjs'
 *   mesh.material = celMaterial(THREE, { map: texture, sun: sunDirection });      // one Vector3 shared by all, toward the sun
 *   mesh.castShadow = mesh.receiveShadow = true;
 *   mesh.parent.add(inkLine(THREE, mesh, { width: 2.5 }));                         // width in pixels of a 1080-line picture
 *   mixer.setTime(heldTime(now, 12));                                              // poses held at 12 a second, camera at full rate
 *
 * The scene needs one DirectionalLight with castShadow for the cast shadows to appear. For WebGPURenderer write the
 * same two tones in TSL: ShaderMaterial does not run there.
 * Self-test of the parts that need no GPU: node cel.mjs --test
 */

/** Time held on a drawing: heldTime(t, 12) moves twelve times a second. `offset` keeps a crowd from stepping together. */
export const heldTime = (t, fps = 12, offset = 0) => (Math.floor((t + offset) * fps + 1e-6) - Math.floor(offset * fps + 1e-6)) / fps;

/** Normals averaged over every vertex at the same place, so an outline does not split open at hard edges. */
export function smoothNormals(position, normal) {
  const sums = new Map(), out = new Float32Array(normal.length), key = (i) => [0, 1, 2].map((a) => Math.round(position[i + a] * 1e4)).join();
  for (let i = 0; i < position.length; i += 3) {
    const k = key(i), s = sums.get(k) ?? sums.set(k, [0, 0, 0, new Set()]).get(k), n = [normal[i], normal[i + 1], normal[i + 2]], id = n.map((v) => v.toFixed(2)).join();
    if (s[3].has(id)) continue; // the same face direction counts once, however many triangles share it
    s[3].add(id); for (let a = 0; a < 3; a++) s[a] += n[a];
  }
  for (let i = 0; i < position.length; i += 3) {
    const s = sums.get(key(i)), l = Math.hypot(s[0], s[1], s[2]);
    for (let a = 0; a < 3; a++) out[i + a] = l > 1e-6 ? s[a] / l : normal[i + a];
  }
  return out;
}

const VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
varying vec3 vN; varying vec2 vPic;
void main() {
  vPic = uv;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>
  vN = inverseTransformDirection(transformedNormal, viewMatrix);
}`;
const FRAGMENT = /* glsl */ `
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uColour, uShade, uSun, uFlash; uniform float uEdge, uLitFace;
#ifdef CEL_MAP
uniform sampler2D uMap;
#endif
varying vec3 vN; varying vec2 vPic;
void main() {
  vec3 base = uColour;
  #ifdef CEL_MAP
    base *= texture2D(uMap, vPic).rgb;
  #endif
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float d = dot(N, normalize(uSun));
  float soft = max(fwidth(d) * 0.75, 0.002);             // one pixel of smoothing, near or far
  float lit = smoothstep(uEdge - soft, uEdge + soft, d);
  lit = max(lit, uLitFace);                               // 1 on a face: never cut in half by its own shadow
  lit *= smoothstep(0.35, 0.65, getShadowMask());         // a cast shadow lands in the same tone, with a hard edge
  gl_FragColor = vec4(mix(base * uShade, base, lit) + uFlash, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function celMaterial(THREE, { color = 0xffffff, map = null, shade = 0x8a7bb0, sun, edge = 0.12, litFace = 0, side = THREE.FrontSide } = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
  Object.assign(uniforms, {
    uColour: { value: new THREE.Color(color) }, uShade: { value: new THREE.Color(shade) }, uFlash: { value: new THREE.Color(0, 0, 0) },
    uSun: { value: sun ?? new THREE.Vector3(0.4, 0.8, 0.45) }, uEdge: { value: edge }, uLitFace: { value: litFace }, uMap: { value: map },
  });
  return new THREE.ShaderMaterial({ name: 'Cel', uniforms, lights: true, fog: true, side, defines: map ? { CEL_MAP: 1 } : {}, vertexShader: VERTEX, fragmentShader: FRAGMENT });
}

/** A shell behind the mesh, pushed out by a width in pixels, thinner far away. Add it beside the mesh, under the same parent. */
export function inkLine(THREE, mesh, { width = 2.5, color = 0x1a1420, height = 1080, fadeFrom = 12, fadeTo = 60 } = {}) {
  const g = mesh.geometry;
  if (!g.attributes.inkNormal) g.setAttribute('inkNormal', new THREE.BufferAttribute(smoothNormals(g.attributes.position.array, g.attributes.normal.array), 3));
  const material = new THREE.ShaderMaterial({
    name: 'Ink', side: THREE.BackSide, uniforms: { uWidth: { value: width / height }, uInk: { value: new THREE.Color(color) }, uFade: { value: new THREE.Vector2(fadeFrom, fadeTo) }, uAspect: { value: 16 / 9 } },
    vertexShader: /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 inkNormal; uniform float uWidth, uAspect; uniform vec2 uFade;
void main() {
  vec3 objectNormal = inkNormal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vec2 push = (projectionMatrix * vec4(transformedNormal, 0.0)).xy;
  push.x *= uAspect; push = push / max(length(push), 1e-4); push.x /= uAspect;   // the same width across as up
  float far = 1.0 - 0.65 * smoothstep(uFade.x, uFade.y, -mvPosition.z);
  gl_Position.xy += push * uWidth * 2.0 * far * gl_Position.w;
}`,
    fragmentShader: `uniform vec3 uInk;\nvoid main() {\n  gl_FragColor = vec4(uInk, 1.0);\n  #include <colorspace_fragment>\n}`,
  });
  const line = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(g, material) : mesh.isInstancedMesh ? new THREE.InstancedMesh(g, material, mesh.count) : new THREE.Mesh(g, material);
  if (mesh.isSkinnedMesh) line.bind(mesh.skeleton, mesh.bindMatrix);
  if (mesh.isInstancedMesh) line.instanceMatrix = mesh.instanceMatrix;
  line.position.copy(mesh.position); line.quaternion.copy(mesh.quaternion); line.scale.copy(mesh.scale);
  line.onBeforeRender = (renderer, scene, camera) => { material.uniforms.uAspect.value = camera.aspect ?? 16 / 9; };
  return line;
}

export const SHADERS = { VERTEX, FRAGMENT };

if (globalThis.process?.argv?.[1]?.endsWith('cel.mjs') && process.argv.includes('--test')) {
  const ok = (c, m) => { if (!c) throw new Error(m); };
  ok(new Set(Array.from({ length: 60 }, (_, i) => heldTime(i / 60, 12))).size === 12, 'not twelve drawings a second');
  ok(heldTime(0.5, 12) === 0.5 && heldTime(1 / 12, 12) === 1 / 12, 'a drawing comes late');
  ok(heldTime(0, 12, 0.05) === 0, 'an offset shifts the start');
  // two faces of a box corner: the shared vertex must point out between them, both copies the same way
  const p = new Float32Array([1, 1, 0, 1, 1, 0, 5, 0, 0]), n = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), s = smoothNormals(p, n);
  ok(Math.abs(s[0] - Math.SQRT1_2) < 1e-6 && s[0] === s[3] && s[1] === s[4] && s[8] === 1, 'the corner splits: ' + s);
  for (const src of [VERTEX, FRAGMENT]) ok((src.match(/{/g) ?? []).length === (src.match(/}/g) ?? []).length, 'braces');
  console.log('cel.mjs: ok');
}
