#!/usr/bin/env node
/**
 * Finds a song's tempo, its beats and its strongest hits, and lays cuts on them to the frame. Needs ffmpeg.
 *
 *   node beats.mjs song.mp3 --fps 60 [--from 30 --seconds 60] > beats.json
 *
 * Prints { bpm, period, first, beats: [{ t, frame, strength, bar }], hits: [{ t, frame, strength }], energy: [per second] }.
 * `bar` counts 0 to 3 from a guess at the first beat of a bar: check it by ear or against the waveform, and check the
 * tempo is not half or double. Works on a steady tempo; for a song that drifts, run it on one section at a time.
 * Self-test: node beats.mjs --test
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const RATE = 11025, HOP = 64; // 5.8 ms a step, finer than a frame at 60

export function decode(file, from = 0, seconds = 600) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(seconds), '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { timeout: 120_000, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error(String(r.error ?? r.stderr));
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}

/** How much louder each step is than the last, in a low, a middle and a high band: drums stand up in it. */
export function onsets(pcm) {
  const steps = Math.floor(pcm.length / HOP), flux = new Float32Array(steps), low = [0.06, 0.45].map((k) => ({ k, y: 0 })), last = [0, 0, 0];
  for (let s = 0; s < steps; s++) {
    const e = [0, 0, 0];
    for (let i = s * HOP; i < (s + 1) * HOP; i++) {
      for (const f of low) f.y += f.k * (pcm[i] - f.y);
      e[0] += low[0].y ** 2; e[1] += (low[1].y - low[0].y) ** 2; e[2] += (pcm[i] - low[1].y) ** 2;
    }
    e.forEach((v, b) => { const l = Math.log1p(1000 * Math.sqrt(v / HOP)); flux[s] += Math.max(0, l - last[b]); last[b] += (l - last[b]) * 0.5; });
  }
  return flux;
}

const at = (flux, x) => { const i = Math.floor(x), f = x - i; return (flux[i] ?? 0) * (1 - f) + (flux[i + 1] ?? 0) * f; };
function comb(flux, period, offset) { let s = 0, n = 0; for (let x = offset; x < flux.length - 1; x += period) { s += at(flux, x); n++; } return s / Math.max(1, n); }

export function findBeats(pcm, { fps = 60 } = {}) {
  const flux = onsets(pcm), perSecond = RATE / HOP, mean = flux.reduce((a, b) => a + b, 0) / flux.length;
  let best = { score: -1 };
  const consider = (bpm, offsets) => {
    const period = (60 / bpm) * perSecond;
    for (let o = 0; o < offsets; o++) {
      const offset = (o / offsets) * period, onBeat = comb(flux, period, offset), offBeat = comb(flux, period, offset + period / 2);
      // on the beat strong, between the beats weaker, and a mild pull toward the tempos songs are written at
      const score = (onBeat - 0.35 * offBeat) * Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
      if (score > best.score) best = { score, bpm, offset, period };
    }
  };
  for (let bpm = 65; bpm <= 190; bpm += 0.25) consider(bpm, 48);
  const rough = best.bpm; for (let bpm = rough - 0.3; bpm <= rough + 0.3; bpm += 0.01) consider(bpm, 96);

  const frame = (t) => Math.round(t * fps), r3 = (x) => Math.round(x * 1000) / 1000, beats = [];
  for (let x = best.offset, i = 0; x < flux.length - 1; x += best.period, i++) beats.push({ t: r3(x / perSecond), i, strength: r3(Math.max(at(flux, x - 1), at(flux, x), at(flux, x + 1)) / mean) });
  const bars = [0, 1, 2, 3].map((k) => beats.filter((b) => b.i % 4 === k).reduce((s, b, _, a) => s + b.strength / a.length, 0)), one = bars.indexOf(Math.max(...bars));
  const hits = [];
  for (let i = 2; i < flux.length - 2; i++) if (flux[i] > 4 * mean && flux[i] === Math.max(...flux.subarray(Math.max(0, i - 12), i + 13))) hits.push({ t: r3(i / perSecond), frame: frame(i / perSecond), strength: r3(flux[i] / mean) });
  const energy = Array.from({ length: Math.ceil(pcm.length / RATE) }, (_, s) => { const c = pcm.subarray(s * RATE, (s + 1) * RATE); return +(10 * Math.log10(c.reduce((a, v) => a + v * v, 0) / c.length + 1e-9)).toFixed(1); });
  return { bpm: r3(best.bpm), period: r3(60 / best.bpm), first: beats[0]?.t, beats: beats.map((b) => ({ t: b.t, frame: frame(b.t), strength: b.strength, bar: (b.i - one + 4000) % 4 })), hits: hits.sort((a, b) => b.strength - a.strength).slice(0, 60).sort((a, b) => a.t - b.t), energy };
}

/** For a payoff at `payoff` seconds in a take and a beat at frame `beat` of the film: the take's first frame to use, and how many. */
export function placeShot({ payoff, takeFps, beat, cutIn, cutOut, fps }) {
  if (!(cutIn <= beat && beat < cutOut)) throw new Error('the beat must fall inside the shot');
  const first = Math.round(payoff * takeFps) - Math.round(((beat - cutIn) * takeFps) / fps);
  if (first < 0) throw new Error(`the take starts ${-first} frames too late for this cut`);
  return { firstTakeFrame: first, frames: cutOut - cutIn };
}

if (path.basename(process.argv[1] ?? '') === 'beats.mjs') {
  const args = process.argv.slice(2), opt = (k, d) => (args.includes('--' + k) ? Number(args[args.indexOf('--' + k) + 1]) : d);
  if (args.includes('--test')) {
    for (const [bpm, start] of [[120, 0.25], [93, 0.4], [150, 0.1], [174, 0.2]]) {
      const pcm = new Float32Array(RATE * 24); let seed = 5;
      for (let n = 0, t = start; t < 23.8; n++, t = start + (n * 60) / bpm) for (let i = 0; i < 900; i++) { // a drum on every beat, louder on the first of four
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        pcm[Math.round(t * RATE) + i] += (n % 4 ? 0.4 : 0.9) * Math.exp(-i / 160) * (Math.sin(i * 0.05) + (seed / 0x7fffffff - 0.5) * 0.6);
      }
      for (let i = 0; i < pcm.length; i++) pcm[i] += 0.03 * Math.sin(i * 0.11);
      const r = findBeats(pcm), off = r.beats.map((b) => { const k = Math.round((b.t - start) / (60 / bpm)); return Math.abs(b.t - (start + (k * 60) / bpm)); });
      if (Math.abs(r.bpm - bpm) > 0.15) throw new Error(`${bpm} read as ${r.bpm}`);
      if (Math.max(...off) > 0.02) throw new Error(`${bpm}: a beat is ${Math.max(...off).toFixed(3)} s off`);
      const one = r.beats.find((b) => b.bar === 0); if (Math.round((one.t - start) / (60 / bpm)) % 4 !== 0) throw new Error(`${bpm}: the bar starts on the wrong beat`);
    }
    const s = placeShot({ payoff: 3, takeFps: 60, beat: 120, cutIn: 90, cutOut: 150, fps: 60 });
    if (s.firstTakeFrame !== 150 || s.frames !== 60) throw new Error(JSON.stringify(s));
    console.log('beats.mjs: ok');
  } else if (args[0]) console.log(JSON.stringify(findBeats(decode(args[0], opt('from', 0), opt('seconds', 600)), { fps: opt('fps', 60) })));
}
