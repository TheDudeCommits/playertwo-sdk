/**
 * frame-stats: what a list of frame times says, and whether version B is really faster than A.
 * No dependencies; runs in a page or in node.
 *
 *   node frame-stats.mjs --test
 *
 *   const rec = record();                      // in the page: call rec.tick(now) once a frame
 *   console.table(summary(rec.times()));
 *   compare(roundsA, roundsB)                  // each a list of rounds, each round a list of frame times (ms)
 */

/** Keeps the last `size` frame times without making garbage. */
export function record(size = 3600) {
  const buf = new Float32Array(size);
  let n = 0, last = 0;
  return {
    tick(now) { if (last) buf[n++ % size] = now - last; last = now; },
    skip() { last = 0; },               // call when the tab was hidden or the game paused
    times() { return Array.from(n < size ? buf.subarray(0, n) : buf); },
  };
}

const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
export const median = (list) => at([...list].sort((a, b) => a - b), 0.5);

/** The middle, the tail and the late frames. `late` is the share over 1.5 refreshes; `streak` the longest run of them. */
export function summary(times, refresh = 1000 / 60) {
  if (!times.length) throw new Error("no frames: nothing was measured");
  const s = [...times].sort((a, b) => a - b), total = times.reduce((a, b) => a + b, 0), slow = refresh * 1.5;
  let streak = 0, run = 0, late = 0;
  for (const t of times) { if (t > slow) { late++; run++; streak = Math.max(streak, run); } else run = 0; }
  const r = (x) => Math.round(x * 100) / 100;
  return { frames: times.length, fps: r((1000 * times.length) / total), p50: r(at(s, 0.5)), p95: r(at(s, 0.95)), p99: r(at(s, 0.99)), worst: r(s.at(-1)), late: r(late / times.length), streak };
}

/** Rounds measured in turn (A B B A ...), so a busy machine hits both. Says "can't tell" when the rounds disagree. */
export function compare(roundsA, roundsB, of = (times) => summary(times).p95) {
  if (roundsA.length !== roundsB.length || roundsA.length < 4) throw new Error("measure at least 4 rounds of each, in turn");
  const gains = roundsA.map((a, i) => of(a) - of(roundsB[i])), better = gains.filter((g) => g > 0).length, n = gains.length;
  const sure = n >= 6 ? n - 1 : n;      // how many rounds must agree
  const verdict = better >= sure ? "B is faster" : n - better >= sure ? "A is faster" : "can't tell";
  return { verdict, gain: Math.round(median(gains) * 100) / 100, rounds: gains.map((g) => Math.round(g * 100) / 100) };
}

function selfTest() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const run = (base, n = 300) => Array.from({ length: n }, () => base + rnd() * 2);
  const alternating = Array.from({ length: 200 }, (_, i) => (i % 2 ? 33.3 : 16.7));
  const busy = [1, 1.6, 0.9, 2.1, 1.3, 1.8];
  const checks = [
    ["a steady 60 has no late frames", summary(Array(100).fill(16.7)).late === 0],
    ["every other frame late: half are late, though the middle frame looks quick", summary(alternating).late === 0.5 && summary(alternating.slice(0, 199)).p50 < 17],
    ["one long freeze shows in the worst frame", summary([...Array(999).fill(16.7), 400]).worst === 400],
    ["B 3 ms faster is seen through a busy machine", compare(busy.map((k) => run(14 * k)), busy.map((k) => run(11 * k))).verdict === "B is faster"],
    ["the same build against itself can't be told apart", compare([run(14), run(14), run(14.3), run(13.8), run(14), run(14.2)], [run(14.1), run(13.9), run(14), run(14.1), run(13.9), run(14.4)]).verdict === "can't tell"],
    ["the recorder keeps the newest frames", (() => { const r = record(3); [0, 0.1, 10, 30, 60, 100].forEach((t) => r.tick(t + 1)); return r.times().length === 3 && Math.round(Math.max(...r.times())) === 40; })()],
    ["no frames is an error, not a pass", (() => { try { summary([]); return false; } catch { return true; } })()],
  ];
  for (const [what, ok] of checks) console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  return checks.every(([, ok]) => ok);
}
if (typeof process !== "undefined" && process.argv?.includes("--test") && process.argv[1]?.endsWith("frame-stats.mjs")) process.exitCode = selfTest() ? 0 : 1;
