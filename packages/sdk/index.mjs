// playertwo-sdk: PlayerTwo's game SDK for code that is bundled (Vite, webpack, esbuild). The SDK itself is one
// script, https://playertwo.plus/sdk/v1.js, which PlayerTwo's games host puts in a hosted game's page; this uses that
// copy when the page has it, and otherwise loads the script and waits for it. Types: index.d.ts. Docs:
// https://playertwo.plus/docs/sdk
//
//   import { init } from "playertwo-sdk";
//   const p2 = await init();          // the same as PlayerTwo.init(), with the same options

export const SDK_URL = "https://playertwo.plus/sdk/v1.js";
/** Where the script is looked for, in turn: PlayerTwo's address, playertwo.plus. */
export const SDK_URLS = [SDK_URL];

let loading = null;

function refused(code, message) {
  const e = new Error(message);
  e.code = code;
  e.status = 0;
  return e;
}

/** window.PlayerTwo, loading the script first if the page doesn't have it (from `src`, or from each of SDK_URLS in turn
    until one loads). */
export function load(src) {
  if (typeof window === "undefined" || typeof document === "undefined") return Promise.reject(refused("no-window", "PlayerTwo's SDK runs in a browser."));
  if (window.PlayerTwo && window.PlayerTwo.v === 1) return Promise.resolve(window.PlayerTwo);
  if (loading) return loading;
  const from = src ? [src] : SDK_URLS.slice();
  const one = (url) => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onload = () => {
      if (window.PlayerTwo && window.PlayerTwo.v === 1) resolve(window.PlayerTwo);
      else reject(refused("offline", "PlayerTwo's SDK loaded, but didn't start."));
    };
    s.onerror = () => {
      s.remove();
      reject(refused("offline", `PlayerTwo's SDK couldn't be loaded from ${url}.`));
    };
    (document.head || document.documentElement).appendChild(s);
  });
  const next = (i) => one(from[i]).catch((e) => (i + 1 < from.length && e.message.includes("couldn't be loaded") ? next(i + 1) : Promise.reject(e)));
  loading = next(0).catch((e) => { loading = null; throw e; });
  return loading;
}

/** PlayerTwo.init(options): who is playing, and every call. */
export function init(options) {
  return load().then((PlayerTwo) => PlayerTwo.init(options));
}

/** PlayerTwo.transfer(options): on the game's old site, the player's progress handed to PlayerTwo for a one-time code. */
export function transfer(options) {
  return load().then((PlayerTwo) => PlayerTwo.transfer(options));
}

/** PlayerTwo.on("ready", fn): fn(p2) once PlayerTwo is found after init gave up (in a frame of PlayerTwo's, the SDK
    goes on asking in the background). Says how to stop listening, before the SDK has loaded too. */
export function on(type, fn) {
  if (type !== "ready") throw refused("bad-handler", 'PlayerTwo.on takes "ready".');
  if (typeof fn !== "function") throw refused("bad-handler", 'PlayerTwo.on("ready", fn) takes a function.');
  let off = null, gone = false;
  load().then((PlayerTwo) => { if (!gone && typeof PlayerTwo.on === "function") off = PlayerTwo.on(type, fn); }, () => { /* no SDK: nothing to hear */ });
  return () => { gone = true; if (off) off(); };
}

export default { init, load, transfer, on, SDK_URL, SDK_URLS };
