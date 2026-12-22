#!/usr/bin/env node
/**
 * Checks sound with numbers, for whoever cannot listen. Needs ffmpeg on the PATH. Reads any audio or video file.
 *
 *   node listen.mjs mix.wav                    loudness (LUFS), its range, the true peak, and silence
 *   node listen.mjs mix.wav --hits 1.20,3.45   how far each hit stands out of what was playing just before it
 *
 * A hit's step is the loudest 50 ms after it against the 100 ms before it. In a fight we mixed, blows at 3 to 4 dB were
 * lost in the noise; the same blows at 12 dB and over were heard as blows. Aim for 6 dB for a light hit, 10 for a heavy.
 * Self-test: node listen.mjs --test
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function ff(args, encoding = 'utf8') {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding, timeout: 120_000, maxBuffer: 1 << 29 });
  if (r.error || r.status !== 0) throw new Error(String(r.error ?? r.stderr).slice(-400));
  return r;
}

export function loudness(file) {
  const log = ff(['-i', file, '-map', '0:a:0', '-af', 'silencedetect=noise=-60dB:d=1,ebur128=peak=true', '-f', 'null', '-']).stderr;
  const tail = log.slice(log.lastIndexOf('Summary:')), num = (re) => Number(tail.match(re)?.[1] ?? NaN);
  const silences = [...log.matchAll(/silence_start: ([\d.-]+)/g)].map((m) => +(+m[1]).toFixed(2));
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), range: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/Peak:\s+(-?[\d.]+) dBFS/), silences };
}

const RATE = 48_000;
const level = (pcm, from, to) => { let s = 0; const a = Math.max(0, Math.round(from * RATE)), b = Math.min(pcm.length, Math.round(to * RATE)); for (let i = a; i < b; i++) s += pcm[i] ** 2; return 10 * Math.log10(s / Math.max(1, b - a) + 1e-10); };

export function hitSteps(file, times) {
  const raw = ff(['-v', 'error', '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], 'buffer').stdout;
  const pcm = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  return times.map((t) => {
    let loud = -100;
    for (let o = 0; o <= 0.1; o += 0.01) loud = Math.max(loud, level(pcm, t + o, t + o + 0.05));
    return { at: t, step: +(loud - level(pcm, t - 0.1, t)).toFixed(1) };
  });
}

const args = process.argv[1]?.endsWith('listen.mjs') ? process.argv.slice(2) : [];
if (args.includes('--test')) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'listen-')), f = path.join(dir, 'a.wav');
  try {
    // a quiet bed with one loud tone burst at 1 s
    ff(['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='0.02*sin(2*PI*220*t)+0.4*sin(2*PI*900*t)*between(t,1,1.08)':s=48000:d=4", f]);
    const [burst, bed] = hitSteps(f, [1, 2.5]), l = loudness(f);
    if (burst.step < 20 || Math.abs(bed.step) > 1) throw new Error(JSON.stringify([burst, bed]));
    if (!(l.lufs < -12 && l.lufs > -50) || !(l.truePeak < -5 && l.truePeak > -10) || l.silences.length) throw new Error(JSON.stringify(l));
    console.log('listen.mjs: ok');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
} else if (args[0]) {
  console.log(loudness(args[0]));
  if (args.includes('--hits')) console.table(hitSteps(args[0], args[args.indexOf('--hits') + 1].split(',').map(Number)));
}
