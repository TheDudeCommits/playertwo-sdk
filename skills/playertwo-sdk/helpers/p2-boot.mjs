#!/usr/bin/env node
/**
 * Start PlayerTwo once, play on without it, and pick it up if it arrives late.
 *
 *   import { boot } from "./p2-boot.mjs";
 *   const pt = boot(globalThis.PlayerTwo, {
 *     onLive: (p2) => hud.setName(p2.player.name),   // once, on time or late
 *     onAlone: (code) => console.log("playing alone:", code),
 *   });
 *   startTheGame();                                  // don't wait for it
 *   pt.call((p2) => p2.trophies.unlock("first-win"));          // never throws; null when it can't
 *   pt.whenLive((p2) => p2.scores.submit("best", best));       // now, or as soon as it is there
 *
 * Self-test: node p2-boot.mjs --test
 */
export function boot(PlayerTwo, { onLive, onAlone, init = {}, log = console.warn } = {}) {
  let p2 = null;
  const waiting = [];
  const live = (found) => {
    if (p2) return;
    p2 = found;
    onLive?.(p2);
    for (const fn of waiting.splice(0)) call(fn);
  };
  /* a refusal is an answer, not a crash: null, and said once in the console */
  async function call(fn, fallback = null) {
    if (!p2) return fallback;
    try { return await fn(p2); }
    catch (e) { log(`PlayerTwo said ${e.code ?? e.message}`); return fallback; }
  }
  const started = PlayerTwo
    ? PlayerTwo.init(init).then(live, (e) => onAlone?.(e.code ?? "error"))
    : Promise.resolve().then(() => onAlone?.("no-sdk"));
  PlayerTwo?.on("ready", live);
  return {
    get p2() { return p2; },
    started,
    call,
    whenLive(fn) { if (p2) call(fn); else waiting.push(fn); },
  };
}

if (globalThis.process?.argv?.[1]?.endsWith("p2-boot.mjs") && process.argv.includes("--test")) {
  const is = (a, b) => { if (a !== b) throw new Error(`${a} is not ${b}`); };
  const quiet = () => {};
  const refused = Object.assign(new Error("no"), { code: "not-on-player-two" });
  let ready = null, lives = 0, alone = "", sent = 0;
  /* init gives up, then PlayerTwo is found */
  const late = { init: () => Promise.reject(refused), on: (_, fn) => { ready = fn; } };
  const a = boot(late, { onLive: () => lives++, onAlone: (c) => { alone = c; }, log: quiet });
  await a.started;
  is(alone, "not-on-player-two"); is(await a.call(() => 1), null);
  a.whenLive(() => { sent++; });
  ready({ player: { name: "Moss" } }); ready({});
  is(lives, 1); is(sent, 1); is(await a.call((p2) => p2.player.name), "Moss");
  is(await a.call(() => { throw refused; }, 7), 7);
  /* on time */
  const b = boot({ init: async () => ({ ok: 1 }), on: quiet }, { onLive: () => lives++, log: quiet });
  await b.started; is(lives, 2);
  /* the script never loaded */
  const c = boot(undefined, { onAlone: (x) => { alone = x; }, log: quiet });
  await c.started; is(alone, "no-sdk");
  console.log("p2-boot.mjs: ok");
}
