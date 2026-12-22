/**
 * scene-check: finds floating, buried, overlapping, flickering and broken geometry in a 3D scene.
 * No dependencies. Works on a live three.js scene, a .glb file, or plain arrays.
 *
 *   node scene-check.mjs --test                     builds good and bad scenes and proves each check on both
 *   node scene-check.mjs level.glb --ground floor   checks a file; pieces whose name contains "floor" are the ground
 *
 *   import { fromThree, checkScene } from "./scene-check.mjs";
 *   const r = checkScene(fromThree(scene), { ground: (p) => p.name.startsWith("ground") });
 *   console.log(r.counts, r.skipped); console.table(r.faults);
 *
 * Units are metres, y is up. A piece is { name, positions, index?, matrix?, ground?, floats?, layered?, twoSided? }.
 * In three.js set userData.ground, userData.floats (meant to hang in the air) or userData.check = false (left out).
 */

export const DEFAULTS = {
  touch: 0.01,      // pieces closer than this hold each other up
  buried: 0.5,      // share of a piece's surface under the ground that counts as buried
  overlap: 0.05,    // how deep one solid may stand inside another
  flicker: 0.002,   // same-facing faces closer than this flicker (raised by `view`)
  minArea: 0.0025,  // square metres of shared face worth reporting
  spacing: 0.1,     // distance between sample points on a surface
  maxSamples: 3000, // sample points a piece, at most
  view: null,       // { near, far, distance, bits: 24 }: works out `flicker` for your camera
  ground: null,     // (piece) => boolean, beside piece.ground
  allow: null,      // (a, b, kind) => boolean: pairs that are meant to touch or cross
};

/** The smallest gap a depth buffer can tell apart at a distance (perspective camera, ordinary depth). */
export function depthStep(distance, near, far, bits = 24) {
  return (distance * distance * (far - near)) / (far * near * (2 ** bits - 1));
}

// ---- small vectors ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const apply = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
  return o;
}

// ---- distances between points, segments and triangles ----
function closestOnTriangle(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return add(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
  const n = 1 / (va + vb + vc);
  return add(add(a, ab, vb * n), ac, vc * n);
}
function segmentDistance(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2);
  if (a < 1e-18 || e < 1e-18) return Infinity; // the corner tests cover a segment with no length
  const den = a * e - b * b;
  let s = den > 1e-12 * a * e ? clamp01((b * f - c * e) / den) : 0;
  let t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp01(-c / a); } else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
  return len(sub(add(p1, d1, s), add(p2, d2, t)));
}
/** Where a ray meets a triangle: { t, back } (back: it came out through the inside), or null. */
function rayTriangle(o, d, [a, b, c]) {
  const e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return null;
  const s = sub(o, a), u = dot(s, h) / det;
  if (u < -1e-9 || u > 1 + 1e-9) return null;
  const q = cross(s, e1), v = dot(d, q) / det;
  if (v < -1e-9 || u + v > 1 + 1e-9) return null;
  const t = dot(e2, q) / det;
  return t >= 0 ? { t, back: det < 0 } : null;
}
function triangleDistance(A, B) {
  let best = Infinity;
  for (let i = 0; i < 3; i++) {
    for (const [p, q, T] of [[A[i], A[(i + 1) % 3], B], [B[i], B[(i + 1) % 3], A]]) {
      const hit = rayTriangle(p, sub(q, p), T);
      if (hit && hit.t <= 1) return 0;
      best = Math.min(best, len(sub(p, closestOnTriangle(p, T))));
    }
    for (let j = 0; j < 3; j++) best = Math.min(best, segmentDistance(A[i], A[(i + 1) % 3], B[j], B[(j + 1) % 3]));
  }
  return best;
}

// ---- a box tree over one piece's triangles ----
function boxOf(tris, ids) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const i of ids) for (const p of tris[i]) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  return { lo, hi };
}
function tree(tris, ids = tris.map((_, i) => i)) {
  const box = boxOf(tris, ids);
  if (ids.length <= 6) return { ...box, ids };
  const size = sub(box.hi, box.lo), k = size.indexOf(Math.max(...size));
  const mid = (i) => tris[i][0][k] + tris[i][1][k] + tris[i][2][k];
  const sorted = [...ids].sort((a, b) => mid(a) - mid(b)), half = sorted.length >> 1;
  return { ...box, left: tree(tris, sorted.slice(0, half)), right: tree(tris, sorted.slice(half)) };
}
const boxGap = (a, b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, a.lo[k] - b.hi[k], b.lo[k] - a.hi[k])));
const pointGap = (p, b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b.lo[k] - p[k], p[k] - b.hi[k])));
function rayHitsBox(o, d, b, far) {
  let t0 = 0, t1 = far;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-12) { if (o[k] < b.lo[k] || o[k] > b.hi[k]) return false; continue; }
    const u = (b.lo[k] - o[k]) / d[k], v = (b.hi[k] - o[k]) / d[k];
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 <= t1 + 1e-9;
}
function firstHit(piece, o, d, from = 0) {
  let best = null;
  const walk = (n) => {
    if (!rayHitsBox(o, d, n, best ? best.t : Infinity)) return;
    if (!n.ids) { walk(n.left); walk(n.right); return; }
    for (const i of n.ids) { const h = rayTriangle(o, d, piece.tris[i]); if (h && h.t >= from && (!best || h.t < best.t)) best = h; }
  };
  walk(piece.tree);
  return best;
}
function distanceTo(piece, p) {
  let best = Infinity;
  const walk = (n) => {
    if (pointGap(p, n) >= best) return;
    if (!n.ids) { const [x, y] = pointGap(p, n.left) < pointGap(p, n.right) ? [n.left, n.right] : [n.right, n.left]; walk(x); walk(y); return; }
    for (const i of n.ids) best = Math.min(best, len(sub(p, closestOnTriangle(p, piece.tris[i]))));
  };
  walk(piece.tree);
  return best;
}
/** Calls fn(i, j) for triangle pairs whose boxes are within `gap`; stops when fn answers true. */
function eachPair(a, b, gap, fn) {
  const walk = (m, n) => {
    if (boxGap(m, n) > gap) return false;
    if (m.ids && n.ids) { for (const i of m.ids) for (const j of n.ids) if (fn(i, j)) return true; return false; }
    if (n.ids || (!m.ids && len(sub(m.hi, m.lo)) >= len(sub(n.hi, n.lo)))) return walk(m.left, n) || walk(m.right, n);
    return walk(m, n.left) || walk(m, n.right);
  };
  return walk(a.tree, b.tree);
}

// ---- the pieces ----
const areaOf = ([a, b, c]) => len(cross(sub(b, a), sub(c, a))) / 2;
function prepare(raw, opt) {
  const p = { name: raw.name || "(no name)", ground: !!raw.ground || !!opt.ground?.(raw), floats: !!raw.floats, layered: !!raw.layered, twoSided: !!raw.twoSided, tris: [], samples: [] };
  const pos = raw.positions, m = raw.matrix || IDENTITY;
  if (!pos || pos.length < 9) return { ...p, broken: "has no triangles" };
  for (const v of m) if (!Number.isFinite(v)) return { ...p, broken: "has a position, turn or size that is not a number" };
  for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) return { ...p, broken: `has a corner that is not a number (value ${i})` };
  const count = pos.length / 3, idx = raw.index || Array.from({ length: count }, (_, i) => i);
  const flip = dot(cross([m[0], m[1], m[2]], [m[4], m[5], m[6]]), [m[8], m[9], m[10]]) < 0;
  const at = (i) => apply(m, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let i = 0; i + 2 < idx.length; i += 3) {
    if (idx[i] >= count || idx[i + 1] >= count || idx[i + 2] >= count) return { ...p, broken: "points at a corner it does not have" };
    const t = flip ? [at(idx[i]), at(idx[i + 2]), at(idx[i + 1])] : [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])];
    if (areaOf(t) > 1e-12) p.tris.push(t);
  }
  if (!p.tris.length) return { ...p, broken: "has no size (all its triangles are empty)" };
  p.tree = tree(p.tris);
  if (!p.ground) sample(p, opt);
  return p;
}
function sample(p, opt) {
  const area = p.tris.reduce((s, t) => s + areaOf(t), 0);
  const step = Math.max(opt.spacing, Math.sqrt(area / opt.maxSamples) * 1.5);
  const corners = p.tris.length <= opt.maxSamples; // so a gap is measured from the lowest corner
  for (const [a, b, c] of p.tris) {
    if (corners) for (const v of [a, b, c]) p.samples.push({ p: v, area: 0 });
    const n = Math.max(1, Math.min(200, Math.ceil(Math.max(len(sub(b, a)), len(sub(c, a)), len(sub(c, b))) / step)));
    const each = areaOf([a, b, c]) / (n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const k of j < n - i - 1 ? [1 / 3, 2 / 3] : [1 / 3]) {
      p.samples.push({ p: add(add(a, sub(b, a), (i + k) / n), sub(c, a), (j + k) / n), area: each });
    }
  }
}

// ---- the checks ----
const RAYS = [[0.577, 0.578, 0.576], [-0.571, -0.583, 0.578], [-0.579, 0.573, -0.58], [0.581, -0.575, -0.576]];
/** Inside a closed solid: every way out goes through the back of a face. An open sheet never counts. */
const inside = (piece, p) => pointGap(p, piece.tree) === 0 && RAYS.every((d) => firstHit(piece, p, d)?.back);

function sharedFace(A, B, gap, twoSided) {
  const na = cross(sub(A[1], A[0]), sub(A[2], A[0])), nb = cross(sub(B[1], B[0]), sub(B[2], B[0]));
  const ua = na.map((x) => x / len(na)), ub = nb.map((x) => x / len(nb)), facing = dot(ua, ub);
  if ((twoSided ? Math.abs(facing) : facing) < 0.9999) return 0;
  if (B.some((p) => Math.abs(dot(sub(p, A[0]), ua)) > gap)) return 0;
  const x = sub(A[1], A[0]).map((v) => v / len(sub(A[1], A[0]))), y = cross(ua, x);
  const flat = (p) => [dot(sub(p, A[0]), x), dot(sub(p, A[0]), y)];
  const clip = A.map(flat);
  let poly = B.map(flat);
  for (let i = 0; i < 3 && poly.length; i++) {
    const p = clip[i], q = clip[(i + 1) % 3], side = (r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), out = [];
    poly.forEach((r, k) => {
      const s = poly[(k + 1) % poly.length], dr = side(r), ds = side(s);
      if (dr >= 0) out.push(r);
      if (dr * ds < 0) out.push([r[0] + ((s[0] - r[0]) * dr) / (dr - ds), r[1] + ((s[1] - r[1]) * dr) / (dr - ds)]);
    });
    poly = out;
  }
  return Math.abs(poly.reduce((s, r, k) => { const n = poly[(k + 1) % poly.length]; return s + r[0] * n[1] - n[0] * r[1]; }, 0)) / 2;
}

export function checkScene(raw, options = {}) {
  const opt = { ...DEFAULTS, ...options }, faults = [], skipped = raw.skipped || [];
  if (opt.view) opt.flicker = Math.max(opt.flicker, 4 * depthStep(opt.view.distance, opt.view.near, opt.view.far, opt.view.bits));
  const say = (kind, name, other, amount, text) => faults.push({ kind, name, other, amount: Math.round(amount * 1e4) / 1e4, text });
  const all = raw.map((p) => prepare(p, opt));
  for (const p of all) if (p.broken) say("broken", p.name, null, 0, `${p.name} ${p.broken}`);
  const pieces = all.filter((p) => !p.broken), ground = pieces.filter((p) => p.ground), props = pieces.filter((p) => !p.ground);
  // A check that looked at nothing must not pass.
  if (!props.length) say("nothing-checked", "(scene)", null, 0, "no pieces to check: is the scene empty, hidden, or all marked as ground?");
  if (!ground.length) say("no-ground", "(scene)", null, 0, "no piece is marked as the ground, so floating and buried could not be checked");
  const fine = (a, b, kind) => !!opt.allow?.(a, b, kind);

  // Which pieces hold each other: the nearest corners, edges and faces, not just boxes.
  const near = pieces.map(() => []), pairs = [], gap = Math.max(opt.touch, opt.flicker);
  const order = pieces.map((_, i) => i).sort((a, b) => pieces[a].tree.lo[0] - pieces[b].tree.lo[0]);
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
    const a = order[i], b = order[j];
    if (pieces[b].tree.lo[0] > pieces[a].tree.hi[0] + gap) break;
    if (boxGap(pieces[a].tree, pieces[b].tree) <= gap) pairs.push([a, b]);
  }
  for (const [a, b] of pairs) {
    const A = pieces[a], B = pieces[b];
    if (eachPair(A, B, opt.touch, (i, j) => triangleDistance(A.tris[i], B.tris[j]) <= opt.touch)) { near[a].push(b); near[b].push(a); }
  }

  if (ground.length) {
    const held = new Set(), todo = pieces.map((p, i) => (p.ground || p.floats ? i : -1)).filter((i) => i >= 0);
    while (todo.length) { const i = todo.pop(); if (!held.has(i)) { held.add(i); todo.push(...near[i]); } }
    pieces.forEach((p, i) => {
      if (p.ground) return;
      let under = 0, total = 0, drop = Infinity, onto = null;
      for (const s of p.samples) {
        total += s.area;
        let up = null, down = null;
        for (const g of ground) { const h = firstHit(g, s.p, [0, 1, 0]); if (h && (!up || h.t < up.t)) up = h; }
        if (up?.back && up.t > opt.touch) under += s.area;
        if (held.has(i)) continue;
        for (const q of pieces) if (q !== p) { const h = firstHit(q, s.p, [0, -1, 0]); if (h && (!down || h.t < down.t)) down = { ...h, q }; }
        if (down && down.t < drop) { drop = down.t; onto = down.q.name; }
      }
      const share = under / total;
      if (share > opt.buried) say("buried", p.name, null, share, `${p.name} is ${Math.round(share * 100)}% under the ground`);
      else if (!held.has(i)) say("floating", p.name, onto, onto ? drop : 0, onto ? `${p.name} hangs ${drop.toFixed(3)} m above ${onto}` : `${p.name} touches nothing and has nothing under it`);
    });
  }

  for (const [a, b] of pairs) {
    const A = pieces[a], B = pieces[b];
    if (!A.ground && !B.ground && !fine(A, B, "overlap")) {
      let deep = 0;
      for (const [x, y] of [[A, B], [B, A]]) for (const s of x.samples) if (inside(y, s.p)) deep = Math.max(deep, distanceTo(y, s.p));
      if (deep > opt.overlap) say("overlap", A.name, B.name, deep, `${A.name} and ${B.name} stand ${deep.toFixed(3)} m inside each other`);
    }
    flicker(A, B);
  }
  for (const p of pieces) flicker(p, p);
  /** An underside lying on the ground: nobody can see it. */
  function resting(t) {
    const n = cross(sub(t[1], t[0]), sub(t[2], t[0]));
    if (n[1] > -0.99 * len(n)) return false;
    const mid = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
    return ground.some((g) => distanceTo(g, mid) <= opt.touch);
  }
  function flicker(A, B) {
    if (A.layered || B.layered || fine(A, B, "flicker")) return;
    let area = 0;
    eachPair(A, B, opt.flicker, (i, j) => { if ((A !== B || i < j) && !resting(A.tris[i])) area += sharedFace(A.tris[i], B.tris[j], opt.flicker, A.twoSided || B.twoSided); });
    if (area > opt.minArea) say("flicker", A.name, B.name, area, `${A.name}${A === B ? "" : ` and ${B.name}`}: ${area.toFixed(3)} square metres of faces in the same place`);
  }
  return { ok: !faults.length, faults, skipped, counts: { pieces: props.length, ground: ground.length, triangles: pieces.reduce((s, p) => s + p.tris.length, 0), skipped: skipped.length } };
}

// ---- where the pieces come from ----
/** Every drawn mesh of a three.js object, in world space. What it leaves out is listed in `.skipped`, with why. */
export function fromThree(root) {
  const out = [], skipped = [];
  root.updateMatrixWorld?.(true);
  const walk = (o, ground, floats) => {
    if (o.visible === false) { skipped.push({ name: o.name || o.type, why: "hidden" }); return; }
    if (o.userData?.check === false) { skipped.push({ name: o.name || o.type, why: "userData.check is false" }); return; }
    ground ||= !!o.userData?.ground; floats ||= !!o.userData?.floats;
    if (o.isSkinnedMesh || o.isBatchedMesh) skipped.push({ name: o.name || o.type, why: o.isSkinnedMesh ? "skinned: check a baked pose" : "batched" });
    else if (o.isMesh) {
      const g = o.geometry, pos = g?.attributes?.position, mats = [o.material].flat().filter(Boolean);
      const positions = [];
      for (let i = 0; i < (pos?.count ?? 0); i++) positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      let index = g?.index ? Array.from(g.index.array) : null;
      const range = g?.drawRange;
      if (range && (range.start || Number.isFinite(range.count))) index = (index ?? positions.slice(0, positions.length / 3).map((_, i) => i)).slice(range.start, range.start + range.count);
      const base = { positions, index, ground, floats, layered: mats.some((m) => m.polygonOffset || m.depthTest === false), twoSided: mats.some((m) => m.side === 2) };
      const world = o.matrixWorld.elements;
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) out.push({ ...base, name: `${o.name || g.type}[${i}]`, matrix: multiply(world, Array.from(o.instanceMatrix.array.slice(i * 16, i * 16 + 16))) });
      else out.push({ ...base, name: o.name || o.parent?.name || g?.type || "mesh", matrix: Array.from(world) });
    }
    for (const c of o.children ?? []) walk(c, ground, floats);
  };
  walk(root, false, false);
  out.skipped = skipped;
  return out;
}

/** The pieces of a .glb's bytes. Geometry packed with Draco or meshopt is refused: check the file before you pack it. */
export function fromGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a .glb file");
  const size = view.getUint32(12, true), doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + size))), bin = 28 + size;
  const packed = (doc.extensionsRequired ?? []).filter((e) => /draco|meshopt/i.test(e));
  if (packed.length) throw new Error(`packed geometry (${packed.join(", ")}): check the file before packing it`);
  const KIND = { 5120: [1, "getInt8", 127], 5121: [1, "getUint8", 255], 5122: [2, "getInt16", 32767], 5123: [2, "getUint16", 65535], 5125: [4, "getUint32", 1], 5126: [4, "getFloat32", 1] };
  const read = (id, wide) => {
    const a = doc.accessors[id], v = doc.bufferViews[a.bufferView], [step, get, max] = KIND[a.componentType], out = [];
    if (a.sparse || !v) throw new Error("sparse geometry is not read");
    for (let i = 0; i < a.count; i++) for (let k = 0; k < wide; k++) {
      const x = view[get](bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? step * wide) + k * step, true);
      out.push(a.normalized ? Math.max(-1, x / max) : x);
    }
    return out;
  };
  const place = (n) => {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], s = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
  };
  const out = [], skipped = [];
  const walk = (id, parent, name) => {
    const n = doc.nodes[id], m = multiply(parent, place(n));
    name = n.name || name;
    if (n.mesh !== undefined && n.skin !== undefined) skipped.push({ name, why: "skinned: check a baked pose" });
    else if (n.mesh !== undefined) doc.meshes[n.mesh].primitives.forEach((q, i) => {
      if ((q.mode ?? 4) !== 4) { skipped.push({ name, why: "not plain triangles" }); return; }
      out.push({ name: doc.meshes[n.mesh].primitives.length > 1 ? `${name}/${i}` : name, positions: read(q.attributes.POSITION, 3), index: q.indices === undefined ? null : read(q.indices, 1), matrix: m, ground: !!n.extras?.ground, floats: !!n.extras?.floats, twoSided: !!doc.materials?.[q.material]?.doubleSided });
    });
    for (const c of n.children ?? []) walk(c, m, name);
  };
  for (const id of doc.scenes[doc.scene ?? 0].nodes ?? []) walk(id, IDENTITY, `node ${id}`);
  out.skipped = skipped;
  return out;
}

// ---- the self-test: each check must find its fault, and must stay quiet once it is mended ----
function selfTest() {
  const box = (name, [x, y, z], [w, h, d], extra) => {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], c = [];
    for (let i = 0; i < 8; i++) c.push(X[i & 1], Y[(i >> 1) & 1], Z[(i >> 2) & 1]);
    return { name, positions: c, index: [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5], ...extra };
  };
  const floor = { name: "floor", ground: true, positions: [-20, 0, -20, -20, 0, 20, 20, 0, 20, 20, 0, -20], index: [0, 1, 2, 0, 2, 3] };
  const cases = [
    ["a crate on the floor", [box("crate", [0, 0, 0], [1, 1, 1])], []],
    ["a crate 10 cm up", [box("crate", [0, 0.1, 0], [1, 1, 1])], ["floating"]],
    ["two stacked crates 10 cm up", [box("low", [0, 0.1, 0], [1, 1, 1]), box("high", [0, 1.1, 0], [0.8, 1, 0.8])], ["floating", "floating"]],
    ["a lamp meant to hang", [box("lamp", [0, 3, 0], [0.3, 0.3, 0.3], { floats: true })], []],
    ["a shelf held by a wall", [box("wall", [0, 0, 0], [4, 3, 0.2]), box("shelf", [0, 1.5, 0.25], [1, 0.05, 0.3])], []],
    ["a beam laid across two posts", [box("a", [-1, 0, 0], [0.2, 2, 0.2]), box("b", [1, 0, 0], [0.2, 2, 0.2]), box("beam", [0, 2, 0], [4, 0.1, 0.1])], []],
    ["a post sunk by a fifth", [box("post", [0, -0.4, 0], [0.2, 2, 0.2])], []],
    ["a post sunk by four fifths", [box("post", [0, -1.6, 0], [0.2, 2, 0.2])], ["buried"]],
    ["two crates 20 cm into each other", [box("a", [0, 0, 0], [1, 1, 1]), box("b", [0.8, 0, 0.3], [1, 1.2, 1])], ["overlap"]],
    ["two beams crossed like a plus", [box("a", [0, 0, 0], [4, 0.3, 0.3]), box("b", [0, 0.05, 0], [0.3, 0.2, 4])], ["overlap"]],
    ["a sheet lying on a table", [box("table", [0, 0, 0], [2, 1, 2]), box("sheet", [0, 0.99, 0], [1, 0.0101, 1])], ["flicker"]],
    ["the same sheet 1 cm higher", [box("table", [0, 0, 0], [2, 1, 2]), box("sheet", [0, 1, 0], [1, 0.01, 1])], []],
    ["two crates with level tops, one inside the other", [box("a", [0, 0, 0], [1, 1, 1]), box("b", [0.98, 0, 0], [1, 1, 1])], ["flicker"]],
    ["one crate drawn twice", [box("a", [0, 0, 0], [1, 1, 1]), box("copy", [0, 0, 0], [1, 1, 1])], ["flicker"]],
    ["a corner that is not a number", [box("crate", [NaN, 0, 0], [1, 1, 1])], ["broken", "nothing-checked"]],
    ["nothing but the floor", [], ["nothing-checked"]],
  ];
  let failed = 0;
  for (const [what, pieces, want] of cases) {
    const got = checkScene([floor, ...pieces]).faults.map((f) => f.kind), ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} ${what}: ${got.join(", ") || "clean"}${ok ? "" : ` (wanted ${want.join(", ") || "clean"})`}`);
  }
  const lost = checkScene([box("crate", [0, 0, 0], [1, 1, 1])]).faults.some((f) => f.kind === "no-ground");
  const step = Math.abs(depthStep(100, 0.1, 1000) - 0.00596) < 1e-4;
  for (const [what, ok] of [["a scene with no ground says so", lost], ["depth step at 100 m, near 0.1 m, is about 6 mm", step]]) { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); }
  console.log(failed ? `${failed} failed` : "all passed");
  return failed;
}

if (typeof process !== "undefined" && process.argv?.[1] && import.meta.url.endsWith(encodeURI(process.argv[1].split(/[\\/]/).pop()))) {
  const args = process.argv.slice(2), after = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args[i + 1]; };
  const file = args.find((a) => a.endsWith(".glb"));
  if (args.includes("--test")) process.exitCode = selfTest() ? 1 : 0;
  else if (!file) { console.log("node scene-check.mjs --test | level.glb [--ground part-of-a-name] [--json]"); process.exitCode = 2; }
  else {
    const { readFileSync } = await import("node:fs"), word = after("--ground");
    let r;
    try { r = checkScene(fromGlb(new Uint8Array(readFileSync(file))), { ground: (p) => !!word && p.name.toLowerCase().includes(word.toLowerCase()) }); }
    catch (e) { console.error(`${file}: ${e.message}`); process.exit(2); }
    if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(`${r.counts.pieces} pieces on ${r.counts.ground} ground, ${r.counts.triangles} triangles, ${r.counts.skipped} left out`);
      for (const s of r.skipped) console.log(`left out  ${s.name}: ${s.why}`);
      for (const f of r.faults) console.log(`${f.kind.padEnd(9)} ${f.text}`);
      if (r.ok) console.log("no faults found");
    }
    process.exitCode = r.ok ? 0 : 1;
  }
}
