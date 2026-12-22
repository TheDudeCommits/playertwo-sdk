#!/usr/bin/env node
/**
 * Is the new build better, or is it luck? Two shares, each as "how many/out of how many".
 *
 *   node compare.mjs 200/290 238/301
 *     before  69.0%  (63.4% to 74.0%)
 *     after   79.1%  (74.1% to 83.3%)
 *     change  +10.1 points (3.0 to 17.1). Real: luck alone rarely does this.
 *
 * The ranges hold the true share 95 times in 100 (Wilson's interval, and Newcombe's for the change).
 * Exit 0 either way: it is an answer, not a test. Self-test: node compare.mjs --test
 */
const Z = 1.96;

export function range(hit, of) {
  const p = hit / of, z2 = Z * Z, mid = (p + z2 / (2 * of)) / (1 + z2 / of);
  const half = (Z * Math.sqrt((p * (1 - p)) / of + z2 / (4 * of * of))) / (1 + z2 / of);
  return { p, low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}

export function compare([aHit, aOf], [bHit, bOf]) {
  const a = range(aHit, aOf), b = range(bHit, bOf), change = b.p - a.p;
  const low = change - Math.hypot(b.p - b.low, a.high - a.p), high = change + Math.hypot(b.high - b.p, a.p - a.low);
  const real = low > 0 || high < 0;
  /* visits a side to see a change this big four times in five, when it is there */
  const pool = (a.p + b.p) / 2, need = change ? Math.ceil((2 * pool * (1 - pool) * (Z + 0.84) ** 2) / change ** 2) : Infinity;
  return { a, b, change, low, high, real, need };
}

const read = (s) => {
  const m = /^(\d+)\/(\d+)$/.exec(s ?? "");
  if (!m || +m[2] === 0 || +m[1] > +m[2]) throw new Error(`"${s}": write it as 200/290, the part first`);
  return [+m[1], +m[2]];
};
const pc = (x) => (100 * x).toFixed(1), pct = (r) => `${pc(r.p)}%  (${pc(r.low)}% to ${pc(r.high)}%)`;

if (process.argv[1]?.endsWith("compare.mjs")) {
  if (process.argv[2] === "--test") {
    const near = (x, y, what) => { if (Math.abs(x - y) > 0.0006) throw new Error(`${what}: ${x} is not ${y}`); };
    /* Newcombe (1998), method 10, his example (a): 56/70 and 48/80 */
    const n = compare([48, 80], [56, 70]);
    near(n.change, 0.2, "change"); near(n.low, 0.0524, "low"); near(n.high, 0.3339, "high");
    if (!n.real || compare([5, 20], [8, 20]).real) throw new Error("real or not");
    if (compare([10, 10], [10, 10]).real || range(0, 10).low !== 0) throw new Error("the ends");
    for (const bad of ["3", "4/0", "9/8"]) { let ok = false; try { read(bad); } catch { ok = true; } if (!ok) throw new Error(bad); }
    console.log("compare.mjs: ok");
  } else {
    try {
      const r = compare(read(process.argv[2]), read(process.argv[3]));
      console.log(`before  ${pct(r.a)}\nafter   ${pct(r.b)}`);
      console.log(`change  ${r.change >= 0 ? "+" : ""}${pc(r.change)} points (${pc(r.low)} to ${pc(r.high)}). ${r.real ? "Real: luck alone rarely does this." : `Not shown yet: it could be luck.${Number.isFinite(r.need) ? ` A change this size needs about ${r.need} visits a side.` : ""}`}`);
    } catch (e) { console.error(e.message); process.exit(2); }
  }
}
