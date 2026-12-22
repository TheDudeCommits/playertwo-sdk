/**
 * A clock you step by hand and a random stream you can repeat, put in place before the game starts. The game thinks it
 * runs in real time; each step(n) runs exactly n frames of 1/fps, however long they take to draw.
 *
 *   // in the page, before any game code, only when the address has ?film=<seed>
 *   import { installFilmClock } from './film-clock.mjs'
 *   const seed = new URLSearchParams(location.search).get('film');
 *   if (seed !== null) window.__film = installFilmClock(window, { fps: 60, seed: Number(seed) });
 *
 *   // from the capture script
 *   await page.evaluate(() => window.__film.step(1));
 *
 * It replaces requestAnimationFrame, performance.now, Date.now, setTimeout, setInterval and Math.random. It does not hold
 * back CSS animations, <video>, workers or Web Audio: keep them out of a take, or drive them from __film.now().
 * Self-test: node film-clock.mjs --test
 */

/** A small, fast, repeatable random stream (mulberry32): the same seed gives the same numbers everywhere. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function installFilmClock(win, { fps = 60, seed = 1, epoch = 1_700_000_000_000 } = {}) {
  let frame = 0, id = 1, frames = new Map();
  const timers = new Map(), now = () => (frame * 1000) / fps; // from the frame's number, so no error adds up
  win.requestAnimationFrame = (fn) => (frames.set(id, fn), id++);
  win.cancelAnimationFrame = (n) => void frames.delete(n);
  win.performance.now = now;
  win.Date.now = () => epoch + now();
  win.Math.random = seeded(seed);
  const timer = (every) => (fn, ms = 0, ...rest) => (timers.set(id, { fn, rest, at: now() + ms, every: every ? Math.max(ms, 1) : 0 }), id++);
  win.setTimeout = timer(false); win.setInterval = timer(true);
  win.clearTimeout = win.clearInterval = (n) => void timers.delete(n);

  function one() {
    frame++;
    for (const [n, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      while (timers.has(n) && t.at <= now()) { if (t.every) t.at += t.every; else timers.delete(n); t.fn(...t.rest); }
    }
    const due = frames; frames = new Map();
    for (const fn of due.values()) fn(now());
  }
  return { step(n = 1) { for (let i = 0; i < n; i++) one(); return { frame, ms: now() }; }, now, get frame() { return frame; } };
}

if (globalThis.process?.argv?.[1]?.endsWith('film-clock.mjs') && process.argv.includes('--test')) {
  const play = (seed) => {
    const win = { performance: {}, Date: {}, Math: {} }, film = installFilmClock(win, { fps: 60, seed }), log = [];
    let last = win.performance.now(), x = 0, ticks = 0;
    win.setInterval(() => ticks++, 100); win.setTimeout(() => log.push('late ' + film.frame), 500);
    const loop = (t) => { x += (t - last) * win.Math.random(); last = t; win.requestAnimationFrame(loop); };
    win.requestAnimationFrame(loop);
    film.step(100); film.step(500);
    return { x, ticks, log: log.join(), ms: film.now(), frame: film.frame };
  };
  const a = play(7), b = play(7), c = play(8), ok = (v, m) => { if (!v) throw new Error(m); };
  ok(JSON.stringify(a) === JSON.stringify(b), 'two takes of one seed differ'); ok(a.x !== c.x, 'the seed does nothing');
  ok(a.ms === 10_000 && a.frame === 600, 'the clock drifts: ' + a.ms); ok(a.ticks === 100 && a.log === 'late 30', 'timers: ' + a.ticks + ' ' + a.log);
  console.log('film-clock.mjs: ok');
}
