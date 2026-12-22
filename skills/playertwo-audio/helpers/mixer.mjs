/**
 * A small Web Audio mixer: buses in a fixed order, ducking, variation, a voice limit and a limiter at the end.
 *
 *   import { createMixer } from './mixer.mjs'
 *   const mix = createMixer(new AudioContext());
 *   mix.unlockOn(window);                                   // sound from the first press
 *   const hit = await Promise.all(['hit1.ogg', 'hit2.ogg', 'hit3.ogg'].map(mix.load));
 *   mix.play('hit', hit, { bus: 'hits', gain: 0.9, pan: -0.2 });
 *   mix.duck(['music', 'ambience'], { db: -6, hold: 0.12, back: 0.25 });
 *
 * Buses: music, ambience, world, voice, hits, ui. `mix.level('music', 0.6)` is the player's own slider.
 * Self-test (no sound needed): node mixer.mjs --test
 */
export const db = (v) => 10 ** (v / 20);
const BUSES = { music: -9, ambience: -14, world: -6, voice: -4, hits: 0, ui: -8 }; // dB at first; set yours by ear
const LIMIT = { each: 3, all: 32 }; // copies of one sound, and sounds in all

/** Never the same take twice running, and with 3 or more takes never either of the last two. */
export function pickTake(count, last, random = Math.random) {
  if (count < 2) return 0;
  const block = new Set(last.slice(-(count > 2 ? 2 : 1)));
  const free = Array.from({ length: count }, (_, i) => i).filter((i) => !block.has(i));
  return free[Math.floor(random() * free.length)];
}

export function createMixer(ctx, { random = Math.random } = {}) {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -4; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.12;
  const trim = ctx.createGain(); trim.gain.value = db(-1); // the limiter lets a peak through now and then
  limiter.connect(trim).connect(ctx.destination);

  const buses = {}, playing = [], history = new Map();
  for (const [name, at] of Object.entries(BUSES)) {
    const level = ctx.createGain(), duck = ctx.createGain();
    level.gain.value = db(at);
    level.connect(duck).connect(limiter);
    buses[name] = { level, duck, base: db(at), until: 0, depth: 0 };
  }

  const drop = (v) => { const i = playing.indexOf(v); if (i >= 0) playing.splice(i, 1); };
  const fade = (v) => { drop(v); v.out.gain.setTargetAtTime(0, ctx.currentTime, 0.015); v.src.stop(ctx.currentTime + 0.08); };

  return {
    ctx, buses,
    async load(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return ctx.decodeAudioData(await r.arrayBuffer()); },

    /** Browsers keep audio off until a real press. Every kind of press counts, and it is tried again until it works. */
    unlockOn(target) {
      const kinds = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
      const go = async () => { await ctx.resume().catch(() => {}); if (ctx.state === 'running') kinds.forEach((k) => target.removeEventListener(k, go, true)); };
      kinds.forEach((k) => target.addEventListener(k, go, true));
    },

    play(name, takes, { bus = 'world', gain = 1, pitch = 1, pan = 0, vary = 0.04, at = ctx.currentTime } = {}) {
      if (ctx.state !== 'running') return null; // a sound asked for while locked would all arrive at once later
      const same = playing.filter((v) => v.name === name);
      if (same.length >= LIMIT.each) fade(same[0]);
      if (playing.length >= LIMIT.all) fade(playing[0]);
      const list = [].concat(takes), past = history.get(name) ?? [], n = pickTake(list.length, past, random);
      history.set(name, [...past, n].slice(-2));
      const src = ctx.createBufferSource(), out = ctx.createGain(), side = ctx.createStereoPanner();
      src.buffer = list[n];
      src.playbackRate.value = pitch * (1 + (random() * 2 - 1) * vary);
      out.gain.value = gain * db((random() * 2 - 1) * 1); // a decibel either way
      side.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(out).connect(side).connect(buses[bus].level);
      const v = { name, src, out, take: n };
      src.onended = () => drop(v);
      playing.push(v); src.start(at);
      return v;
    },

    /** Room for something louder: down in 12 ms, held, then back. The deepest duck wins; a later one only lasts longer. */
    duck(names, { db: by = -6, hold = 0.1, back = 0.2 } = {}) {
      const now = ctx.currentTime;
      for (const n of [].concat(names)) {
        const b = buses[n], g = b.duck.gain, end = now + 0.012 + hold;
        b.depth = now < b.until ? Math.min(b.depth, by) : by;
        b.until = Math.max(end, now < b.until ? b.until : 0);
        g.cancelScheduledValues(now); g.setTargetAtTime(db(b.depth), now, 0.004); g.setTargetAtTime(1, b.until, back / 3);
      }
    },

    level(bus, amount) { buses[bus].level.gain.setTargetAtTime(buses[bus].base * amount, ctx.currentTime, 0.02); },
    get voices() { return playing.length; },
  };
}

if (globalThis.process?.argv?.[1]?.endsWith('mixer.mjs') && process.argv.includes('--test')) {
  const param = () => ({ value: 1, log: [], setTargetAtTime(v, t) { this.log.push([v, t]); }, cancelScheduledValues() { this.log.length = 0; } });
  const node = (extra = {}) => ({ connect: (n) => n, gain: param(), pan: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), playbackRate: param(), start() {}, stop() {}, ...extra });
  const ctx = { state: 'suspended', currentTime: 1, destination: node(), createGain: () => node(), createDynamicsCompressor: () => node(), createBufferSource: () => node(), createStereoPanner: () => node(), resume: async () => { ctx.state = 'running'; } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const mix = createMixer(ctx), heard = {};
  ok(mix.play('hit', [1, 2, 3]) === null, 'nothing may queue up before the first press');
  mix.unlockOn({ addEventListener: (k, f) => (heard[k] = f), removeEventListener: (k) => delete heard[k] });
  await heard.keydown(); ok(!Object.keys(heard).length, 'the unlock listeners stay');
  let last = [];
  for (let i = 0; i < 300; i++) { const v = mix.play('hit', [1, 2, 3, 4]); ok(!last.includes(v.take), 'a take came back too soon'); last = [...last, v.take].slice(-2); }
  ok(mix.voices === LIMIT.each, 'the limit on copies does not hold: ' + mix.voices);
  mix.duck('music', { db: -12, hold: 0.3 }); mix.duck('music', { db: -3, hold: 0.1 });
  ok(Math.abs(mix.buses.music.duck.gain.log[0][0] - db(-12)) < 1e-9 && mix.buses.music.until > 1.3, 'a light duck undid a deep one');
  console.log('mixer.mjs: ok');
}
