#!/usr/bin/env node
/**
 * Checks a finished film file, not the project it came from. Needs ffmpeg and ffprobe.
 *
 *   node check-film.mjs trailer.mp4 [--fps 60] [--size 1920x1080] [--max-seconds 90] [--lufs -14]
 *
 * It looks for: the wrong size, rate or pixel format, an index at the end of the file, a black opening frame, black
 * gaps, frozen or doubled frames, loudness and peaks, and sound that ends before or after the picture.
 * Black and still parts are listed for you to judge: a title card is both on purpose, a stall is neither.
 * Exit code 1 when anything is listed. Self-test: node check-film.mjs --test
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function run(bin, args, encoding = 'utf8') {
  const r = spawnSync(bin, args, { encoding, timeout: 300_000, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error(`${bin}: ${String(r.error ?? r.stderr).slice(-300)}`);
  return r;
}
const list = (log, re) => [...log.matchAll(re)].map((m) => m.slice(1).map(Number));

export function inspect(file) {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
  const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  const [n, d] = v.avg_frame_rate.split('/').map(Number), fps = n / d;
  const picture = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:v:0', '-vf', 'scale=640:-2,blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0005:d=0.25,mpdecimate=hi=768:lo=320:frac=0.02', '-fps_mode', 'passthrough', '-f', 'null', '-']).stderr;
  const kept = Number([...picture.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1] ?? NaN), frames = Number(v.nb_read_packets);
  const still = [...picture.matchAll(/freeze_start: ([\d.]+)|freeze_end: ([\d.]+)/g)].reduce((s, m) => (m[1] ? [...s, [+m[1], Infinity]] : (s.at(-1)[1] = +m[2], s)), []);
  const seconds = Number(v.duration ?? j.format.duration), held = still.reduce((s, [a, b]) => s + Math.max(0, Math.round((Math.min(b, seconds) - a) * fps) - 1), 0);
  const first = run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v:0', '-frames:v', '1', '-vf', 'scale=64:36', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], 'buffer').stdout;
  let sound = null;
  if (a) {
    const log = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr, tail = log.slice(log.lastIndexOf('Summary:'));
    sound = { lufs: Number(tail.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]), truePeak: Number(tail.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]), seconds: Number(a.duration ?? j.format.duration) };
  }
  const head = Buffer.alloc(1 << 16), fd = fs.openSync(file, 'r'); fs.readSync(fd, head, 0, head.length, 0); fs.closeSync(fd);
  return {
    size: `${v.width}x${v.height}`, fps, seconds, frames, doubled: Math.max(0, frames - kept - held), pixels: v.pix_fmt, codec: v.codec_name,
    indexFirst: !/\.(mp4|mov|m4v)$/i.test(file) || head.includes('moov'), firstFrame: Math.round(first.reduce((s, x) => s + x, 0) / first.length),
    black: list(picture, /black_start:([\d.]+) black_end:([\d.]+)/g), frozen: still.map(([a, b]) => [a, Math.min(b, seconds)]), sound,
  };
}

export function faults(r, { fps, size, maxSeconds = 90, lufs = -14 } = {}) {
  const f = [];
  if (size && r.size !== size) f.push(`it is ${r.size}, not ${size}`);
  if (fps && Math.abs(r.fps - fps) > 0.01) f.push(`it runs at ${r.fps.toFixed(3)} frames a second, not ${fps}`);
  if (r.pixels !== 'yuv420p') f.push(`pixel format ${r.pixels}: many players and phones only show yuv420p`);
  if (!r.indexFirst) f.push('the index is at the end: export with -movflags +faststart so it starts before it has all arrived');
  if (r.seconds > maxSeconds) f.push(`${r.seconds.toFixed(1)} s long, over ${maxSeconds}`);
  if (r.firstFrame < 24) f.push(`the first frame is nearly black (${r.firstFrame} of 255): that is the still people see`);
  for (const [a, b] of r.black) if (a > 0.05 && b < r.seconds - 0.2) f.push(`black from ${a} to ${b} s: meant?`);
  const inBlack = ([a]) => r.black.some(([x, y]) => a >= x - 0.05 && a <= y + 0.05);
  for (const [a, b] of r.frozen.filter((s) => !inBlack(s))) f.push(`the picture stands still from ${a} to ${b.toFixed(2)} s: a held card, or a stall?`);
  if (r.doubled > r.frames * 0.02) f.push(`${r.doubled} of ${r.frames} frames repeat the one before, outside the still parts`);
  if (!r.sound) f.push('no sound');
  else {
    if (Math.abs(r.sound.lufs - lufs) > 1.5) f.push(`loudness ${r.sound.lufs} LUFS, aim for ${lufs}`);
    if (r.sound.truePeak > -1) f.push(`peaks at ${r.sound.truePeak} dBTP: keep them under -1`);
    if (Math.abs(r.sound.seconds - r.seconds) > 0.15) f.push(`sound lasts ${r.sound.seconds.toFixed(2)} s and the picture ${r.seconds.toFixed(2)} s`);
  }
  return f;
}

const args = path.basename(process.argv[1] ?? '') === 'check-film.mjs' ? process.argv.slice(2) : [];
const opt = (k) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : undefined);
if (args.includes('--test')) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  try {
    const good = path.join(dir, 'good.mp4'), bad = path.join(dir, 'bad.mp4'), tone = ['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=4'];
    run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=60:duration=4', ...tone, '-af', 'loudnorm=I=-14:TP=-2', '-ar', '48000', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', '4', good]);
    run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=4', ...tone, '-vf', "drawbox=color=black:t=fill:enable='lt(t,0.5)+between(t,2,2.5)',fps=60", '-af', 'volume=-30dB', '-pix_fmt', 'yuv420p', '-t', '4', bad]);
    const g = faults(inspect(good), { fps: 60, size: '640x360' }), b = faults(inspect(bad), { fps: 60, size: '1920x1080' }).join('; ');
    if (g.length) throw new Error('a good film was faulted: ' + g.join('; '));
    for (const w of ['not 1920x1080', 'first frame', 'black from 2', 'repeat', 'loudness', 'index']) if (!b.includes(w)) throw new Error(`missed "${w}" in: ${b}`);
    console.log('check-film.mjs: ok');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
} else if (args[0]) {
  const r = inspect(args[0]), f = faults(r, { fps: opt('fps') && Number(opt('fps')), size: opt('size'), maxSeconds: Number(opt('max-seconds') ?? 90), lufs: Number(opt('lufs') ?? -14) });
  console.log(r); console.log(f.length ? f.map((x) => '! ' + x).join('\n') : 'nothing to fix');
  process.exitCode = f.length ? 1 : 0;
}
