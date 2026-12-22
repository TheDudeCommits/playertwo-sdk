#!/usr/bin/env node
/**
 * Look at a folder before pushing it to PlayerTwo: is it the build, is everything in it, is anything in it that shouldn't be?
 *
 *   node predeploy.mjs dist [--entry index.html] [--json]
 *
 * Exit 0: push it (there may be hints). Exit 1: something would fail or shouldn't go out.
 * Self-test: node predeploy.mjs --test
 */
import { existsSync, readdirSync, readFileSync, statSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, extname, posix } from "node:path";
import { tmpdir } from "node:os";

const MB = 1024 * 1024;
const TEXT = new Set([".html", ".js", ".mjs", ".cjs", ".css", ".json", ".txt", ".env", ".map", ".ts", ".xml", ".yml"]);
/* what a public file must never hold (a first look: PlayerTwo's own check knows more) */
const KEYS = [["a private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ["a Stripe secret key", /\b[sr]k_live_[A-Za-z0-9]{16,}/],
  ["an AI service's key", /\bsk-(?:ant-|proj-)[A-Za-z0-9_-]{20,}/], ["an AWS key", /\bAKIA[A-Z0-9]{16}\b/],
  ["a GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/], ["a Slack token", /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ["a PlayerTwo key", /\b(?:p2_agent_|p2g_|p2whsec_)[A-Za-z0-9_-]{16,}/]];
const SHOPS = /(?:js\.stripe\.com|checkout\.stripe\.com|buy\.stripe\.com|paypal\.com\/sdk|paddle\.com|xsolla\.com|gumroad\.com|ko-fi\.com|patreon\.com|buymeacoffee\.com)/i;

function walk(root, at = "") {
  const out = [];
  for (const f of readdirSync(join(root, at), { withFileTypes: true })) {
    const path = at ? `${at}/${f.name}` : f.name;
    if (f.name === ".git" || f.name === ".DS_Store" || f.isSymbolicLink()) continue;
    if (f.isDirectory()) { if (f.name === "node_modules") out.push({ path: path + "/", size: 0, skipped: true }); else out.push(...walk(root, path)); }
    else out.push({ path, size: statSync(join(root, path)).size });
  }
  return out;
}

export function look(root, entry = "index.html") {
  const wrong = [], hints = [], all = walk(root), files = all.filter((f) => !f.skipped);
  const names = new Set(files.map((f) => f.path)), lower = new Map(files.map((f) => [f.path.toLowerCase(), f.path]));
  const bytes = files.reduce((n, f) => n + f.size, 0);
  const read = (p) => readFileSync(join(root, p), "utf8");
  const mb = (n) => (n / MB).toFixed(1) + " MB";

  if (!names.has(entry)) {
    const inside = ["dist", "build", "out", "public", "www", "docs"].find((d) => names.has(`${d}/${entry}`));
    wrong.push(`no ${entry} at the top${inside ? `: did you mean the folder ${inside}/ in it?` : ". Name the page with --entry, or push the folder your build made"}`);
  }
  if (all.some((f) => f.skipped)) wrong.push("node_modules is in it: this is the project, not its build");
  else if (names.has("package.json") && [...names].some((n) => /^(src\/|vite\.config|webpack\.config|tsconfig)/.test(n))) wrong.push("package.json and source files are in it: this is the project, not its build");
  for (const f of files) if (/(^|\/)\.env(\.|$)/.test(f.path)) wrong.push(`${f.path} would be public`);

  if (names.has(entry)) {
    const html = read(entry).replace(/<!--[\s\S]*?-->/g, "");
    for (const m of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*?\s(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const raw = m[1].split(/[?#]/)[0];
      if (!raw || /^(?:[a-z]+:|\/\/)/i.test(raw)) {
        if (/^(?:https?:)?\/\//i.test(raw) && /<script/i.test(m[0]) && !/playertwo\.plus\/sdk\//.test(raw)) hints.push(`the page loads code from ${raw}: put it in the build`);
        continue;
      }
      if (/\.(?:tsx?|jsx)$/.test(raw)) { wrong.push(`the page asks for ${raw}: a source file. Build the game and push what comes out`); continue; }
      let p; try { p = decodeURI(raw); } catch { p = raw; }
      p = posix.normalize(p.startsWith("/") ? p.slice(1) : posix.join(posix.dirname(entry), p));
      if (names.has(p) || p.endsWith("/")) continue;
      const near = lower.get(p.toLowerCase());
      wrong.push(near ? `the page asks for ${raw}, the file is ${near}: capitals count on a server` : `the page asks for ${raw}, which isn't in the folder`);
    }
  }

  let rooms = false;
  for (const f of files) {
    if (!TEXT.has(extname(f.path).toLowerCase()) || f.size > 30 * MB) continue;
    const text = read(f.path);
    for (const [what, re] of KEYS) { const m = text.match(re); if (m) wrong.push(`${what} in ${f.path}, line ${text.slice(0, m.index).split("\n").length} (${m[0].slice(0, 8)}...)`); }
    const shop = text.match(SHOPS); if (shop) hints.push(`${shop[0]} is named in ${f.path}: games here sell only through PlayerTwo`);
    if (/\.rooms\.(?:join|create|world)\(/.test(text)) rooms = true;
  }
  if (rooms && !["room.js", "room/room.js", "world.js", "room/world.js"].some((n) => names.has(n))) hints.push("it uses rooms and has no room.js: right only if the players' pages decide everything");

  if (files.length > 20_000) wrong.push(`${files.length} files, 20,000 at most`);
  if (bytes > 5 * 1024 * MB) wrong.push(`${mb(bytes)}, 5 GB at most`);
  for (const f of files) if (f.size > 512 * MB) wrong.push(`${f.path} is ${mb(f.size)}, 512 MB at most`);
  if (bytes > 50 * MB) hints.push(`${mb(bytes)} in all: over 50 MB, players on phones are told before they press Play`);
  const sum = (test) => files.filter(test).reduce((n, f) => n + f.size, 0);
  const wav = sum((f) => /\.wav$/i.test(f.path)), png = sum((f) => /\.png$/i.test(f.path) && f.size > 500 * 1024), maps = sum((f) => /\.map$/.test(f.path));
  const raw = files.filter((f) => /\.(?:blend1?|psd|kra|aseprite|fbx|xcf)$/i.test(f.path));
  if (wav >= 2 * MB) hints.push(`${mb(wav)} of .wav: as .mp3 or .ogg they'd be about a tenth`);
  if (png >= 5 * MB) hints.push(`${mb(png)} of big .png: try WebP`);
  if (maps > MB) hints.push(`${mb(maps)} of source maps: your source goes out with them`);
  if (raw.length) hints.push(`${raw.length} working files (${raw[0].path}): leave them out`);
  const same = new Map();
  for (const f of files) if (f.size > 200 * 1024) (same.get(f.size) ?? same.set(f.size, []).get(f.size)).push(f);
  let twice = 0;
  for (const group of same.values()) if (group.length > 1) {
    const seen = new Set();
    for (const f of group) { const h = createHash("sha256").update(readFileSync(join(root, f.path))).digest("hex"); if (seen.has(h)) twice += f.size; seen.add(h); }
  }
  if (twice >= 2 * MB) hints.push(`${mb(twice)} is in the build more than once`);
  return { wrong: [...new Set(wrong)], hints: [...new Set(hints)], files: files.length, bytes, biggest: [...files].sort((a, b) => b.size - a.size).slice(0, 8) };
}

if (process.argv[1]?.endsWith("predeploy.mjs")) {
  const args = process.argv.slice(2);
  if (args[0] === "--test") {
    const dir = mkdtempSync(join(tmpdir(), "predeploy-"));
    const put = (p, s) => { mkdirSync(join(dir, posix.dirname(p)), { recursive: true }); writeFileSync(join(dir, p), s); };
    const is = (a, b, what) => { if (a !== b) throw new Error(`${what}: ${a} is not ${b}`); };
    try {
      put("good/index.html", '<script src="https://playertwo.plus/sdk/v1.js"></script><script type="module" src="/assets/app.js?v=1"></script>');
      put("good/assets/app.js", "game()");
      is(look(join(dir, "good")).wrong.length + look(join(dir, "good")).hints.length, 0, "a good build");
      put("src/index.html", '<!-- <img src="gone.png"> --><script type="module" src="/src/main.ts"></script><img src="./Logo.png"><img src="none.png">');
      put("src/logo.png", "x"); put("src/package.json", "{}"); put("src/src/main.ts", "x"); put("src/.env", "A=1");
      put("src/a.js", 'const k = "' + "sk_" + "live_" + "a".repeat(24) + '"; p2.rooms.join({})');
      const bad = look(join(dir, "src"));
      is(bad.wrong.length, 6, "the project itself: " + bad.wrong.join(" | ")); is(bad.hints.length, 1, "rooms with no room.js");
      put("up/dist/index.html", "hi"); is(/folder dist/.test(look(join(dir, "up")).wrong[0]), true, "one folder too high");
    } finally { rmSync(dir, { recursive: true, force: true }); }
    console.log("predeploy.mjs: ok");
  } else {
    const entry = args.includes("--entry") ? args[args.indexOf("--entry") + 1] : "index.html";
    const root = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--entry");
    if (!root || !existsSync(root)) { console.error("node predeploy.mjs <folder> [--entry index.html] [--json]"); process.exit(2); }
    const r = look(root, entry);
    if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(`${r.files} files, ${(r.bytes / MB).toFixed(1)} MB. The biggest:`);
      for (const f of r.biggest) console.log(`  ${(f.size / MB).toFixed(2).padStart(8)} MB  ${f.path}`);
      for (const w of r.wrong) console.log("wrong: " + w);
      for (const h of r.hints) console.log("hint:  " + h);
      console.log(r.wrong.length ? "Don't push this yet." : "Ready to push.");
    }
    process.exit(r.wrong.length ? 1 : 0);
  }
}
