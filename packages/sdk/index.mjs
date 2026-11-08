// playertwo-sdk: Player Two's game SDK for code that is bundled (Vite, webpack, esbuild). The SDK itself is one
// script, https://playertwo.lol/sdk/v1.js, which Player Two's games host puts in a hosted game's page; this uses that
// copy when the page has it, and otherwise loads the script and waits for it. Types: index.d.ts. Docs:
// https://playertwo.lol/docs/sdk
//
//   import { init } from "playertwo-sdk";
//   const p2 = await init();          // the same as PlayerTwo.init(), with the same options

export const SDK_URL = "https://playertwo.lol/sdk/v1.js";

let loading = null;

function refused(code, message) {
  const e = new Error(message);
  e.code = code;
  e.status = 0;
  return e;
}

/** window.PlayerTwo, loading the script first if the page doesn't have it. */
export function load(src = SDK_URL) {
  if (typeof window === "undefined" || typeof document === "undefined") return Promise.reject(refused("no-window", "Player Two's SDK runs in a browser."));
  if (window.PlayerTwo && window.PlayerTwo.v === 1) return Promise.resolve(window.PlayerTwo);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => {
      if (window.PlayerTwo && window.PlayerTwo.v === 1) resolve(window.PlayerTwo);
      else { loading = null; reject(refused("offline", "Player Two's SDK loaded, but didn't start.")); }
    };
    s.onerror = () => {
      loading = null;
      s.remove();
      reject(refused("offline", `Player Two's SDK couldn't be loaded from ${src}.`));
    };
    (document.head || document.documentElement).appendChild(s);
  });
  return loading;
}

/** PlayerTwo.init(options): who is playing, and every call. */
export function init(options) {
  return load().then((PlayerTwo) => PlayerTwo.init(options));
}

export default { init, load, SDK_URL };
