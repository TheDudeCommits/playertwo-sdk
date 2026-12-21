// PlayerTwo for games made with web tech that run as a program of their own: Electron (this file), and the same steps
// for NW.js or Tauri (desktop/sdk/README.md, "Games made with web tech"). The game's own page uses PlayerTwo's web SDK
// (v1.js) as it would on the web; the calls travel through the game's main process to the PlayerTwo app's bridge,
// which answers a game's own process and never a page. Rooms work as on the web: a seat from PlayerTwo, then the
// room's WebSocket from the page.
//
//   // main.js (CommonJS; with ES modules, createRequire)
//   const p2 = require("./playertwo.cjs");
//   p2.game = "my-game";                                    // the game's address on PlayerTwo: playertwo.plus/game/my-game
//   app.whenReady().then(async () => {
//     if (!(await p2.requireTicket())) return;             // only for "Ticket required"; it never stops a DRM-free game
//     p2.answer(ipcMain);                                   // the page's calls, sent on to the app
//     const win = new BrowserWindow({ webPreferences: { preload: p2.preload } });
//     win.loadFile("game/index.html");                      // a page that loads its own copy of v1.js, then:
//   });                                                     //   const p2 = await PlayerTwo.init();  (it finds P2_BRIDGE)
//
// Node 18 or later (Electron 22 or later). No dependencies.
"use strict";
const { createPublicKey, verify } = require("node:crypto");
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { request } = require("node:http");
const { join } = require("node:path");

const p2 = {
  /** The game's address on PlayerTwo (its slug). Built into the game: never read from P2_GAME. */
  game: "",
  /** Where PlayerTwo is. Keys and the game's protection are asked for here, never at an address the environment names
      (anyone can set an environment variable). */
  site: "https://playertwo.plus",
  /** PlayerTwo's public keys for launch tickets, built in so a ticket is checked with no network at all. Keys published
      at https://playertwo.plus/.well-known/p2-keys.json are fetched and kept beside these, so a new key needs no new
      build (README.md "The production key"). */
  productionKeys: ["-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3Kys4FEyl6+ezUd7U4uJ\nzfpqk7b8Dj7bZ6Eh79BqcK2UG1HKZOzRaOKUqn2ToydEhsOjfrveOtGHKxD0c5X5\nsAV80aFhxLS1hZL1E2zx8LYAAXtr6q6dertKd5DITuxbDSBVGHv8Ckm8qgayjdrE\nsl2/LbSWqpYfeC0lNuqV9uUUTwDISeI4v+gVofw3SeBsm9Hp4/1Oe3uQGCTsU2a/\nef025xeMBemJXMqb2yDaW35bVD+xJXr9+UJ+p6ZrO7znnqExQ72VWFOYol8SXT/o\nBvhlixdcdh0CgIQwKPlZPVR8kmLITz4lLsDk+9CDaEX1+Nz+DctrQCFsqBn2RDJn\ncQIDAQAB\n-----END PUBLIC KEY-----"],
  /** Where the keys and the protection last seen are kept: the app's own folder for its data (Electron's userData). */
  dir: "",
  /** The preload that gives the page P2_BRIDGE (webPreferences.preload). */
  preload: join(__dirname, "playertwo-preload.cjs"),
};

const env = (name) => (process.env[name] ? String(process.env[name]) : null);
/** What the app started the game with: the bridge's address, the launch ticket, and this computer as the ticket names it. */
p2.bridge = () => env("P2_BRIDGE");
p2.ticketJwt = () => env("P2_TICKET");
p2.device = () => env("P2_DEVICE");
/** The game was started by the PlayerTwo app. */
p2.inApp = () => p2.bridge() !== null;

/* ---------- the bridge ---------- */

/** How long a call waits for the app: 20 s, and 16 minutes for the three that wait on the player at PlayerTwo's pay
    window or shop screen (the app answers as it closes, 15 minutes at most). */
const waitFor = (method) => (method === "store.buy" || method === "store.pay" || method === "store.open" ? 16 * 60_000 : 20_000);

/**
 * One call to the app's bridge, from this process: { status, body }, the bridge's own answer, or status 0 when the app
 * didn't answer (or the game wasn't started by it). A plain request, with no Origin header: the bridge refuses any that
 * says where it comes from, as every page's does.
 */
p2.call = (method, args) => new Promise((resolve) => {
  const base = p2.bridge();
  if (!base || typeof method !== "string") return resolve({ status: 0, body: {} });
  let url;
  try { url = new URL(base.replace(/\/+$/, "") + "/call"); } catch { return resolve({ status: 0, body: {} }); }
  const data = Buffer.from(JSON.stringify({ method, args: Array.isArray(args) ? args : [] }));
  const req = request(url, { method: "POST", headers: { "content-type": "application/json", "content-length": data.length }, timeout: waitFor(method) }, (res) => {
    const parts = [];
    res.on("data", (c) => parts.push(c));
    res.on("end", () => {
      let body = {};
      try { const text = Buffer.concat(parts).toString("utf8"); body = text ? JSON.parse(text) : {}; } catch { body = {}; }
      resolve({ status: res.statusCode || 0, body: body && typeof body === "object" ? body : {} });
    });
    res.on("error", () => resolve({ status: 0, body: {} }));
  });
  req.on("timeout", () => req.destroy());
  req.on("error", () => resolve({ status: 0, body: {} }));
  req.end(data);
});

/** Answers the page's calls (the preload's P2_BRIDGE) with p2.call. Once, before the game's window opens. */
p2.answer = (ipcMain) => {
  ipcMain.removeHandler("p2:call");
  ipcMain.handle("p2:call", (_e, method, args) => p2.call(method, args));
  ipcMain.removeAllListeners("p2:here");
  ipcMain.on("p2:here", (e) => { e.returnValue = p2.inApp(); });
};

/* ---------- the launch ticket ---------- */

const b64url = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
const where = () => p2.dir || (() => { try { return require("electron").app.getPath("userData"); } catch { return process.cwd(); } })();
const readKept = (name) => { try { return readFileSync(join(where(), name), "utf8"); } catch { return null; } };
const keep = (name, text) => { try { mkdirSync(where(), { recursive: true }); writeFileSync(join(where(), name), text); } catch { /* read-only */ } };

async function fetchText(url, seconds) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(seconds * 1000) });
    return r.ok ? await r.text() : null;
  } catch { return null; }
}

/** The keys built in, and those kept from the published set: [{ kid, key }]. */
function knownKeys() {
  const keys = [];
  for (const pem of p2.productionKeys) { try { keys.push({ kid: null, key: createPublicKey(pem) }); } catch { /* not a key */ } }
  try { keys.push(...parseKeys(readKept("p2-keys.json"))); } catch { /* none kept */ }
  return keys;
}
function parseKeys(text) {
  const out = [];
  const set = JSON.parse(text);
  for (const k of (set && Array.isArray(set.keys) ? set.keys : [])) {
    try { out.push({ kid: typeof k.kid === "string" ? k.kid : null, key: createPublicKey(typeof k.pem === "string" ? k.pem : { key: { kty: "RSA", n: k.n, e: k.e }, format: "jwk" }) }); } catch { /* not one */ }
  }
  return out;
}
const verifies = (keys, data, signature, kid) => keys
  .sort((a, b) => (b.kid === kid ? 1 : 0) - (a.kid === kid ? 1 : 0))
  .some((k) => { try { return verify("sha256", data, k.key, signature); } catch { return false; } });

let fetchedKeys = false;
/** Whether one of PlayerTwo's keys signed `data`: the key the ticket names first; a key it names that isn't known yet is
    fetched (once a run) from PlayerTwo's published set and kept. */
async function signed(data, signature, kid) {
  const keys = knownKeys();
  if (verifies(keys, data, signature, kid)) return true;
  if (fetchedKeys || keys.some((k) => k.kid && k.kid === kid)) return false;
  fetchedKeys = true;
  const got = await fetchText(`${p2.site}/.well-known/p2-keys.json`, 5);
  let fresh = [];
  try { fresh = got ? parseKeys(got) : []; } catch { fresh = []; }
  if (!fresh.length) return false;
  keep("p2-keys.json", got);
  return verifies(knownKeys(), data, signature, kid);
}

/**
 * The launch ticket the app started the game with, if PlayerTwo signed it, for this game on this computer, and it hasn't
 * run out (14 days after the last launch online): { player, handle, game, build, device, kind, expires }; null otherwise.
 */
p2.verifyTicket = async () => {
  if (!p2.game) throw new Error("Set p2.game, the game's address on PlayerTwo, first.");
  const jwt = p2.ticketJwt();
  const parts = jwt ? jwt.split(".") : [];
  if (parts.length !== 3) return null;
  let head, claims, signature;
  try { head = JSON.parse(b64url(parts[0]).toString("utf8")); claims = JSON.parse(b64url(parts[1]).toString("utf8")); signature = b64url(parts[2]); } catch { return null; }
  if (!head || !claims || head.alg !== "RS256") return null;
  if (!(await signed(Buffer.from(`${parts[0]}.${parts[1]}`, "ascii"), signature, typeof head.kid === "string" ? head.kid : null))) return null;
  /* what it says: PlayerTwo's, this game, this computer, still good, and a launch ticket (a license never is) */
  const kind = claims.k, device = p2.device();
  if (claims.iss !== "playertwo.lol" || claims.g !== p2.game || !device || claims.d !== device) return null;
  if (kind !== "full" && kind !== "demo" && kind !== "test") return null;
  if (!(typeof claims.exp === "number" && claims.exp * 1000 > Date.now())) return null;
  return { player: claims.sub, handle: claims.h, game: claims.g, build: claims.b, device: claims.d, kind, expires: new Date(claims.exp * 1000) };
};

/** How the game is protected on PlayerTwo: "none" (DRM-free), "launcher" or "ticket"; as last seen when it can't be
    asked; null when it has never been seen. */
p2.protection = async () => {
  const ok = (x) => x === "none" || x === "launcher" || x === "ticket";
  const got = await fetchText(`${p2.site}/api/v1/games/${encodeURIComponent(p2.game)}/protection`, 4);
  let level = null;
  try { level = got ? JSON.parse(got).protection : null; } catch { level = null; }
  if (ok(level)) { keep("p2-protection.txt", level); return level; }
  level = (readKept("p2-protection.txt") || "").trim();
  return ok(level) ? level : null;
};

/**
 * Protected mode, for "Ticket required". True when the game may start: a valid ticket, or the game isn't set to "Ticket
 * required" on PlayerTwo (DRM-free and launcher-gated games always start). Otherwise it says "Open PlayerTwo to play",
 * offers PlayerTwo's page for the game, quits, and is false. A demo build passes { demo: true }, which also takes a demo's
 * ticket; a full build won't start with one. Call it once the app is ready, before any window opens.
 */
p2.requireTicket = async (o = {}) => {
  const t = await p2.verifyTicket();
  if (t && (o.demo || t.kind !== "demo")) return true;
  const level = await p2.protection();
  if (level === "none" || level === "launcher") return true;
  const { app, dialog, shell } = require("electron");
  const name = app.getName();
  const { response } = await dialog.showMessageBox({
    type: "info", buttons: ["Open PlayerTwo", "Quit"], defaultId: 0, cancelId: 1, noLink: true,
    message: "Open PlayerTwo to play", detail: `${name} starts from the PlayerTwo app, on the computer it was installed for.`,
  });
  if (response === 0) await shell.openExternal(`${p2.site}/game/${encodeURIComponent(p2.game)}`).catch(() => {});
  app.quit();
  return false;
};

module.exports = p2;
