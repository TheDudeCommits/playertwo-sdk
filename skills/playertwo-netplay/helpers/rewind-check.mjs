/**
 * rewind-check: proves a simulation can be rewound and gives the same answer everywhere. Run it before you add netcode.
 * No dependencies.
 *
 *   node rewind-check.mjs --test
 *
 *   rewindCheck({
 *     start: (seed) => state,              // a fresh match
 *     step: (state, inputs, tick) => {},   // one fixed tick, changes state
 *     save: (state) => copy, load: (state, copy) => {},
 *     inputs: (tick) => [...],             // what each player holds
 *   }, { ticks: 1800, back: 8 })           // { ok, parted: null | tick, what }
 */

/** One number for a whole state. Numbers are rounded, so the last bit of a float isn't called a difference. */
export function hashState(value, digits = 5) {
  const k = 10 ** digits;
  let h = 0x811c9dc5;
  const mix = (n) => { for (let i = 0; i < 4; i++) { h = Math.imul(h ^ ((n >>> (i * 8)) & 255), 0x01000193) >>> 0; } };
  const word = (s) => { for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); };
  const walk = (v) => {
    if (typeof v === "number") { if (Number.isNaN(v)) { word("NaN"); return; } const r = Math.round(v * k); mix(r | 0); mix(Math.trunc(r / 4294967296) | 0); }
    else if (v === null || typeof v !== "object") word(String(v));
    else if (Array.isArray(v) || ArrayBuffer.isView(v)) { mix(v.length); for (const x of v) walk(x); }
    else for (const key of Object.keys(v).sort()) { word(key); walk(v[key]); }
  };
  walk(value);
  return h;
}

export function rewindCheck(sim, { ticks = 1800, back = 8, seed = 1 } = {}) {
  const plain = [], s = sim.start(seed);
  for (let t = 0; t < ticks; t++) { sim.step(s, sim.inputs(t), t); plain.push(hashState(sim.save(s))); }
  if (new Set(plain).size < 2) return { ok: false, parted: 0, what: "the state never changed: nothing was tested" };
  // The same match again, in the same page: anything kept outside the state shows here.
  const again = sim.start(seed);
  for (let t = 0; t < ticks; t++) { sim.step(again, sim.inputs(t), t); if (hashState(sim.save(again)) !== plain[t]) return { ok: false, parted: t, what: "a second match in the same page plays out differently: something outlives the match" }; }
  // The same match, rewound `back` ticks and played forward again after every tick.
  const r = sim.start(seed), kept = [];
  for (let t = 0; t < ticks; t++) {
    kept.push(sim.save(r));
    if (kept.length > back) kept.shift();
    sim.step(r, sim.inputs(t), t);
    const from = t - kept.length + 1;
    sim.load(r, kept[0]);
    for (let u = from; u <= t; u++) { if (u > from) kept[u - from] = sim.save(r); sim.step(r, sim.inputs(u), u); }
    if (hashState(sim.save(r)) !== plain[t]) return { ok: false, parted: t, what: "rewinding changed the match: something is not in save() and load()" };
  }
  return { ok: true, parted: null, what: `${ticks} ticks, each replayed ${back} deep` };
}

function selfTest() {
  let outside = 0;
  const make = (fault) => ({
    start: () => ({ x: 0, v: 0, cool: 0, shots: 0 }),
    inputs: (t) => [{ right: t % 50 < 30, fire: t % 7 === 0 }],
    step: (s, [i]) => {
      s.v += (i.right ? 1 : -1) * 0.02; s.v *= 0.98; s.x += s.v;
      if (fault === "outside") { if (outside > 0) outside--; else if (i.fire) { s.shots++; outside = 11; } }
      else if (s.cool > 0) s.cool--; else if (i.fire) { s.shots++; s.cool = 11; }
    },
    save: (s) => (fault === "forgets" ? { x: s.x, v: s.v, shots: s.shots } : { ...s }),
    load: (s, c) => { Object.assign(s, c); },
  });
  const good = rewindCheck(make(), { ticks: 400 }), forgets = rewindCheck(make("forgets"), { ticks: 400 }), out = rewindCheck(make("outside"), { ticks: 400 });
  const still = rewindCheck({ ...make(), step: () => {} }, { ticks: 50 });
  const checks = [
    ["a whole state rewinds cleanly", good.ok],
    ["a cooldown left out of save() is caught", !forgets.ok && forgets.what.startsWith("rewinding")],
    ["a counter kept outside the match is caught", !out.ok],
    ["a match where nothing happens is not a pass", !still.ok],
    ["the last bit of a float is no difference, a millimetre is", hashState({ x: 0.1 + 0.2 }) === hashState({ x: 0.3 }) && hashState({ x: 0.301 }) !== hashState({ x: 0.3 })],
    ["key order is no difference", hashState({ a: 1, b: [2, 3] }) === hashState({ b: [2, 3], a: 1 })],
  ];
  for (const [what, ok] of checks) console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  return checks.every(([, ok]) => ok);
}
if (typeof process !== "undefined" && process.argv?.includes("--test") && process.argv[1]?.endsWith("rewind-check.mjs")) process.exitCode = selfTest() ? 0 : 1;
