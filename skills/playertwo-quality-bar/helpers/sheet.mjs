#!/usr/bin/env node
/**
 * A side-by-side sheet of two films: the target on the top row, your game under it, at the moments you name.
 * Needs ffmpeg and ffprobe on the PATH. Nothing else.
 *
 *   node sheet.mjs --a target.mp4 --b ours.mp4 --a-times 2,5.5,9 --b-times 1,4,12 --out sheet.jpg [--width 640]
 *
 * --b-times left out: the same times as --a-times. Columns are paired in the order given, so pair like with like
 * (a hit with a hit, a wide shot with a wide shot).
 *
 *   node sheet.mjs --strip ours.mp4 --from 4 --frames 12 --out strip.jpg    twelve frames in a row, to judge motion
 *
 * Self-test: node sheet.mjs --test
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LIMIT = 60_000; // no ffmpeg call may run longer than this

function run(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8', timeout: LIMIT, maxBuffer: 1 << 26 });
  if (r.error) throw new Error(`${bin}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${bin} failed: ${r.stderr.trim().split('\n').slice(-3).join(' | ')}`);
  return r.stdout;
}

export function pairArgs({ a, b, aTimes, bTimes = aTimes, out, width = 640 }) {
  if (aTimes.length !== bTimes.length) throw new Error('--a-times and --b-times need the same count');
  if (!aTimes.length || aTimes.length > 8) throw new Error('give 1 to 8 moments: more is too small to judge');
  const n = aTimes.length, w = Math.round(width / 2) * 2, h = Math.round((w * 9) / 32) * 2;
  const inputs = [...aTimes.map((t) => [a, t]), ...bTimes.map((t) => [b, t])].flatMap(([f, t]) => ['-ss', String(t), '-i', f]);
  const fit = (i) => `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1[v${i}]`;
  const rows = [0, 1].map((r) => {
    const cells = Array.from({ length: n }, (_, i) => `[v${r * n + i}]`).join('');
    return n === 1 ? `${cells}null[r${r}]` : `${cells}hstack=inputs=${n}[r${r}]`;
  });
  const graph = [...Array.from({ length: 2 * n }, (_, i) => fit(i)), ...rows, '[r0][r1]vstack=inputs=2[out]'].join(';');
  return ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', '-q:v', '3', out];
}

export function stripArgs({ film, from = 0, frames = 12, out, width = 480 }) {
  const n = Math.max(2, Math.min(24, frames)), cols = Math.min(6, n);
  return ['-v', 'error', '-y', '-ss', String(from), '-i', film, '-vf', `scale=${width}:-2,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', '-q:v', '3', out];
}

function size(file) {
  return run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).trim();
}

function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet-'));
  try {
    const film = (name, src) => {
      const f = path.join(dir, name);
      run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `${src}=size=640x360:rate=30`, '-t', '3', '-pix_fmt', 'yuv420p', f]);
      return f;
    };
    const a = film('a.mp4', 'testsrc'), b = film('b.mp4', 'testsrc2');
    const pair = path.join(dir, 'pair.jpg'), strip = path.join(dir, 'strip.jpg');
    run('ffmpeg', pairArgs({ a, b, aTimes: [0.5, 1, 2], out: pair, width: 320 }));
    if (size(pair) !== '960,360') throw new Error('pair sheet is ' + size(pair));
    run('ffmpeg', stripArgs({ film: b, from: 0.5, frames: 12, out: strip, width: 160 }));
    if (size(strip) !== '960,180') throw new Error('strip is ' + size(strip));
    console.log('sheet.mjs: ok');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d);
const times = (v) => v?.split(',').map(Number);
if (path.basename(process.argv[1] ?? '') === 'sheet.mjs') {
  if (args.includes('--test')) test();
  else if (opt('strip')) {
    const out = opt('out', 'strip.jpg');
    run('ffmpeg', stripArgs({ film: opt('strip'), from: Number(opt('from', 0)), frames: Number(opt('frames', 12)), out }));
    console.log(`${out}: ${size(out)}`);
  } else if (opt('a') && opt('b') && opt('a-times')) {
    const out = opt('out', 'sheet.jpg');
    run('ffmpeg', pairArgs({ a: opt('a'), b: opt('b'), aTimes: times(opt('a-times')), bTimes: times(opt('b-times')) ?? times(opt('a-times')), out, width: Number(opt('width', 640)) }));
    console.log(`${out}: ${size(out)} (target on top, yours under it)`);
  } else console.log('See the top of this file for how to run it.');
}
