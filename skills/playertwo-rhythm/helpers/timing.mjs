/**
 * timing: a song clock that never steps back, the player's delay from their taps, and fair judging.
 * No dependencies. Times are seconds unless a name says ms.
 *
 *   node timing.mjs --test
 *
 *   const clock = songClock(() => audio.currentTime, () => performance.now() / 1000);
 *   clock.start(audio.currentTime + 0.2);  clock.now()          // seconds into the song, smooth every frame
 *   offsetFromTaps(taps, beats)                                 // { offset, spread, used, ok }
 *   judge(chart, presses, { offset, windows: WINDOWS })
 */

/** Starting points, in ms either side of the note. Widen for an easy level, never narrow under the player's spread. */
export const WINDOWS = [["perfect", 30], ["good", 65], ["ok", 110]];

/** The sound card's clock moves in steps; this glides between them, never backward and never far from it. */
export function songClock(audioNow, systemNow, { pull = 0.1, jump = 0.05 } = {}) {
  let t0 = null, guess = 0, last = 0, seen = 0;
  return {
    start(at) { t0 = at; seen = systemNow(); guess = audioNow() - at; last = guess; },
    now() {
      if (t0 === null) return 0;
      const s = systemNow(), real = audioNow() - t0;
      guess += s - seen; seen = s;
      const off = real - guess;
      guess += Math.abs(off) > jump ? off : off * pull;
      return (last = Math.max(last, guess));
    },
  };
}

const middle = (list) => { const s = [...list].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
/** The player's delay: each tap against its nearest beat, the middle of them, stray taps left out. */
export function offsetFromTaps(taps, beats, { least = 8 } = {}) {
  const off = taps.map((t) => beats.reduce((best, b) => (Math.abs(t - b) < Math.abs(best) ? t - b : best), Infinity)).filter(Number.isFinite);
  if (off.length < least) return { offset: 0, spread: null, used: off.length, ok: false };
  const mid = middle(off), mad = middle(off.map((x) => Math.abs(x - mid))) || 0.001, kept = off.filter((x) => Math.abs(x - mid) <= 4 * mad);
  const offset = middle(kept), spread = middle(kept.map((x) => Math.abs(x - offset)));
  return { offset, spread, used: kept.length, ok: kept.length >= least && spread < 0.04 };
}

/** Each press takes the nearest note still waiting in its lane; each note is judged once; the rest are misses. */
export function judge(chart, presses, { offset = 0, windows = WINDOWS } = {}) {
  const reach = windows.at(-1)[1] / 1000, notes = chart.map((n, i) => ({ ...n, i, grade: null, off: null })), stray = [];
  for (const p of [...presses].sort((a, b) => a.t - b.t)) {
    const t = p.t - offset;
    let best = null;
    for (const n of notes) if (!n.grade && n.lane === p.lane && Math.abs(t - n.t) <= reach && (!best || Math.abs(t - n.t) < Math.abs(t - best.t))) best = n;
    if (!best) { stray.push(p); continue; }
    best.off = Math.round((t - best.t) * 1000);
    best.grade = windows.find(([, ms]) => Math.abs(best.off) <= ms)[0];
  }
  for (const n of notes) n.grade ??= "miss";
  return { notes, stray, count: notes.reduce((c, n) => ({ ...c, [n.grade]: (c[n.grade] ?? 0) + 1 }), {}) };
}

function selfTest() {
  // an audio clock that steps every 23 ms, read at 60 frames a second
  let sys = 0;
  const clock = songClock(() => Math.floor(sys / 0.0232) * 0.0232, () => sys);
  clock.start(0);
  let back = 0, worst = 0, jerk = 0, prev = 0;
  for (let i = 1; i < 1200; i++) { sys = i / 60; const t = clock.now(); if (t < prev) back++; if (i > 60) { worst = Math.max(worst, Math.abs(t - sys)); jerk = Math.max(jerk, Math.abs(t - prev - 1 / 60)); } prev = t; }
  const beats = Array.from({ length: 24 }, (_, i) => i * 0.5), wobble = (i) => ((i * 7) % 5 - 2) * 0.006;
  const taps = beats.map((b, i) => b + 0.085 + wobble(i)); taps[4] += 0.2; taps[11] -= 0.15;
  const cal = offsetFromTaps(taps, beats);
  const chart = [{ t: 1, lane: 0 }, { t: 1.12, lane: 0 }, { t: 1.5, lane: 1 }, { t: 2, lane: 0 }];
  const late = [{ t: 1.1, lane: 0 }, { t: 1.22, lane: 0 }, { t: 1.62, lane: 1 }];
  const raw = judge(chart, late), fair = judge(chart, late, { offset: 0.1 });
  const checks = [
    ["the clock never steps back", back === 0],
    ["and stays within 25 ms of the sound, without jerks over 3 ms", worst < 0.025 && jerk < 0.003],
    ["the delay is found through two stray taps", cal.ok && Math.abs(cal.offset - 0.085) < 0.006 && cal.used < 24],
    ["five taps are too few to trust", !offsetFromTaps(taps.slice(0, 5), beats).ok],
    ["a player 100 ms late is judged fairly once calibrated", fair.count.perfect === 3 && fair.count.miss === 1 && !(raw.count.perfect === 3)],
    ["one press never takes two notes", judge(chart, [{ t: 1.06, lane: 0 }]).notes.filter((n) => n.grade !== "miss").length === 1],
    ["a press in the wrong lane takes nothing", judge(chart, [{ t: 1, lane: 1 }]).stray.length === 1],
  ];
  for (const [what, ok] of checks) console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  return checks.every(([, ok]) => ok);
}
if (typeof process !== "undefined" && process.argv?.includes("--test") && process.argv[1]?.endsWith("timing.mjs")) process.exitCode = selfTest() ? 0 : 1;
