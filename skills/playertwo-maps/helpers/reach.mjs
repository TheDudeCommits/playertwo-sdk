/**
 * reach: walks a map as numbers. Where can a player get to, which targets are cut off, which gaps are too tight,
 * how far is each spawn from each goal. No dependencies.
 *
 *   node reach.mjs --test
 *
 *   const map = {
 *     min: [-40, -40], max: [40, 40],               // x and z, metres
 *     height: (x, z) => 0,                          // the ground you stand on (null: nothing there)
 *     solid: (x, z) => false,                       // a wall at body height
 *   };
 *   // Distances follow a grid walked eight ways, so they read up to 8% long.
 *   walk(map, { from: [0, 0], goals: { flag: [30, 12] }, cell: 0.25, body: 0.35, step: 0.4 })
 */
export function walk(map, { from, goals = {}, cell = 0.25, body = 0.35, step = 0.4 } = {}) {
  const [x0, z0] = map.min, w = Math.ceil((map.max[0] - x0) / cell), d = Math.ceil((map.max[1] - z0) / cell);
  const xAt = (i) => x0 + (i + 0.5) * cell, zAt = (j) => z0 + (j + 0.5) * cell, id = (i, j) => j * w + i;
  const high = new Float32Array(w * d), wall = new Uint8Array(w * d);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const h = map.height(xAt(i), zAt(j));
    high[id(i, j)] = h ?? NaN;
    wall[id(i, j)] = h == null || map.solid?.(xAt(i), zAt(j)) ? 1 : 0;
  }
  // The body is wider than a point: keep its centre `body` away from every wall.
  const shut = Uint8Array.from(wall), r = Math.ceil(body / cell);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (wall[id(i, j)]) {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (i + a >= 0 && i + a < w && j + b >= 0 && j + b < d && Math.hypot(a, b) * cell < body) shut[id(i + a, j + b)] = 1;
    }
  }
  const cellOf = ([x, z]) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i < 0 || j < 0 || i >= w || j >= d ? -1 : id(i, j); };
  const far = new Float64Array(w * d).fill(Infinity), start = cellOf(from);
  if (start < 0 || shut[start]) return { ok: false, blockedSpawn: true, reached: 0, goals: {}, lost: Object.keys(goals), far, w, d };
  // Nearest first, eight ways, cost in metres; a drop is fine, a climb over `step` is not.
  far[start] = 0;
  const heap = [[0, start]];
  const push = (e) => { let k = heap.push(e) - 1; while (k && heap[(k - 1) >> 1][0] > heap[k][0]) { const p = (k - 1) >> 1; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; for (let k = 0; ;) { const l = 2 * k + 1, m = l + 1 < heap.length && heap[l + 1][0] < heap[l][0] ? l + 1 : l; if (l >= heap.length || heap[m][0] >= heap[k][0]) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  while (heap.length) {
    const [c, n] = pop();
    if (c > far[n]) continue;
    const i = n % w, j = (n - i) / w;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if ((!a && !b) || i + a < 0 || i + a >= w || j + b < 0 || j + b >= d) continue;
      const m = id(i + a, j + b);
      if (shut[m] || high[m] - high[n] > step) continue;
      if (a && b && (shut[id(i + a, j)] || shut[id(i, j + b)])) continue; // no squeezing past a corner
      const cost = c + Math.hypot(a, b) * cell;
      if (cost < far[m] - 1e-6) { far[m] = cost; push([cost, m]); }
    }
  }
  let open = 0, reached = 0;
  for (let n = 0; n < w * d; n++) if (!shut[n]) { open++; if (far[n] < Infinity) reached++; }
  const out = {}, lost = [];
  for (const [name, at] of Object.entries(goals)) { const c = cellOf(at), m = c < 0 ? Infinity : far[c]; if (m === Infinity) lost.push(name); else out[name] = Math.round(m * 10) / 10; }
  return { ok: !lost.length, blockedSpawn: false, reached: reached / open, goals: out, lost, far, w, d };
}
/** The widest body that still gets everywhere it should: walk again with fatter bodies until something is cut off. */
export function tightest(map, opts, from = 0.2, to = 3) {
  let last = 0;
  for (let body = from; body <= to; body += opts.cell ?? 0.25) { if (!walk(map, { ...opts, body }).ok) break; last = body; }
  return last * 2; // metres across
}
/** Can a sees b, eye to eye? solidAt(x, y, z) answers whether that point is inside something. */
export function sees(a, b, solidAt, stepLength = 0.1) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / stepLength);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)) return false; }
  return true;
}

function selfTest() {
  // two rooms and a wall between them with a door 1.2 m wide at z = 5; a ledge 1 m high in a corner
  const map = { min: [-10, -10], max: [10, 10], height: (x, z) => (x > 7 && z < -7 ? 1 : 0), solid: (x, z) => Math.abs(x) < 0.3 && Math.abs(z - 5) > 0.6 };
  const goals = { near: [-5, -5], far: [5, -5] }, o = { from: [-8, 0], goals, cell: 0.1 };
  const r = walk(map, { ...o, body: 0.35 }), shut = walk({ ...map, solid: (x) => Math.abs(x) < 0.3 }, { ...o, body: 0.35 });
  const wide = tightest(map, { ...o, cell: 0.1 });
  const checks = [
    ["both goals reached through the door", r.ok && r.goals.far > r.goals.near],
    ["the way round, 20.6 m by hand, is right to within the grid's 8%", r.goals.far >= 20.6 && r.goals.far <= 20.6 * 1.083],
    ["with the door shut, the far goal is cut off", shut.lost.join() === "far"],
    ["a body too wide for the door is stopped", !walk(map, { ...o, body: 0.7 }).ok],
    ["the door measures about 1.2 m", wide > 0.9 && wide < 1.4],
    ["a 1 m ledge can't be climbed, a ramp's worth of step can", walk(map, { ...o, goals: { ledge: [9, -9] } }).lost.length === 1 && walk(map, { ...o, goals: { ledge: [9, -9] }, step: 1.1 }).ok],
    ["a spawn in the wall is told", walk(map, { ...o, from: [0, 0] }).blockedSpawn],
    ["a wall blocks sight, the door does not", !sees([-3, 1.7, 0], [3, 1.7, 0], (x, y, z) => map.solid(x, z)) && sees([-3, 1.7, 5], [3, 1.7, 5], (x, y, z) => map.solid(x, z))],
  ];
  for (const [what, ok] of checks) console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  return checks.every(([, ok]) => ok);
}
if (typeof process !== "undefined" && process.argv?.includes("--test") && process.argv[1]?.endsWith("reach.mjs")) process.exitCode = selfTest() ? 0 : 1;
