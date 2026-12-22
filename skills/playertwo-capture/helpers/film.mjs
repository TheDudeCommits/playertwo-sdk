#!/usr/bin/env node
/**
 * Films a game frame by frame through its film clock (film-clock.mjs) into an mp4 with no dropped or doubled frame.
 * Needs ffmpeg, and Playwright in the project that runs it: npm i -D playwright && npx playwright install chromium
 *
 *   node film.mjs --url "http://localhost:5173/?film=7" --seconds 12 --out take.mp4 [--size 1920x1080] [--fps 60] [--skip 3]
 *
 * --skip: seconds played before the first frame is kept. The page must set window.__film (see film-clock.mjs) and, once
 * the game can be played, window.__filmReady = true.
 * Self-test of the parts that need no browser: node film.mjs --test
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';

export function encoderArgs({ fps, frames, out }) {
  // -frames:v and -fs are hard stops: a bug here can fill a disk
  return ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-frames:v', String(frames), '-fs', '4G', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out];
}

/** A page that locks the mouse can take the real cursor of the computer it runs on, headless too. This stands in for it. */
export function standInPointerLock() {
  let held = null;
  const tell = () => queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return held?.isConnected ? held : null; } });
  Element.prototype.requestPointerLock = function () { held = this; tell(); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (held) { held = null; tell(); } };
}

async function film({ url, seconds, out, size, fps, skip }) {
  const { chromium } = await import('playwright'); // its own Chromium, never the person's Chrome
  const [width, height] = size.split('x').map(Number), frames = Math.round(seconds * fps), problems = [];
  if (!(frames > 0 && frames <= 60 * 600)) throw new Error('--seconds: more than 0, and ten minutes at most');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(standInPointerLock);
    page.on('pageerror', (e) => problems.push(e.message));
    await page.goto(url, { timeout: 60_000 });
    for (let i = 0; !(await page.evaluate(() => window.__film && window.__filmReady === true)); i++) {
      if (i > 3600) throw new Error('the game never said it was ready (window.__filmReady)');
      await page.evaluate(() => window.__film?.step(1)); // loading may wait on the clock too
      await new Promise((r) => setTimeout(r, 16));
    }
    await page.evaluate((n) => window.__film.step(n), Math.round(skip * fps));
    const enc = spawn('ffmpeg', encoderArgs({ fps, frames, out }), { stdio: ['pipe', 'inherit', 'inherit'] });
    const ended = once(enc, 'close');
    for (let i = 0; i < frames; i++) {
      const { frame } = await page.evaluate(() => window.__film.step(1));
      const png = await page.screenshot({ type: 'png', timeout: 30_000 });
      if (!enc.stdin.write(png)) await once(enc.stdin, 'drain');
      if (i % 60 === 59) console.log(`${i + 1} of ${frames} (game frame ${frame})`);
    }
    enc.stdin.end();
    const [code] = await ended;
    if (code !== 0) throw new Error('ffmpeg stopped with ' + code);
    console.log(`${out}: ${frames} frames at ${fps}${problems.length ? `, ${problems.length} page errors: ${problems.slice(0, 3).join(' | ')}` : ''}`);
  } finally { await browser.close(); }
}

if (path.basename(process.argv[1] ?? '') === 'film.mjs') {
  const args = process.argv.slice(2), opt = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d);
  if (args.includes('--test')) {
    const e = encoderArgs({ fps: 60, frames: 720, out: 'x.mp4' });
    if (e[e.indexOf('-frames:v') + 1] !== '720' || !e.includes('-fs') || !e.includes('yuv420p')) throw new Error('the encoder lost a limit');
    console.log('film.mjs: ok (arguments only, no browser)');
  } else if (opt('url')) await film({ url: opt('url'), seconds: Number(opt('seconds', 10)), out: opt('out', 'take.mp4'), size: opt('size', '1920x1080'), fps: Number(opt('fps', 60)), skip: Number(opt('skip', 0)) });
  else console.log('See the top of this file for how to run it.');
}
