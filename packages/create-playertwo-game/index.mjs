#!/usr/bin/env node
// npm create playertwo-game@latest my-game [-- --starter threejs] [-- --site https://playertwo.plus]
//
// Starts a new game for PlayerTwo from one of its starters, the same as `node p2.mjs new` (tools/cli/p2.mjs in Player
// Two's code; keep the two in step). It reads <site>/starters/<starter>/manifest.json, { name, files: [{ path, file?,
// size, sha256 }] }, fetches each file (at `file` beside the manifest when given, else at `path`), checks its SHA-256,
// and only once every one has arrived writes them under the folder, which must be new or empty. Node 20 or later,
// nothing to install.
import { createHash } from "node:crypto";
import { lstat, mkdir, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";

const VERSION = "0.1.5";
const LIMITS = { files: 200, bytes: 20 * 1024 ** 2 };
const SKIP = new Set([".DS_Store", "Thumbs.db", "desktop.ini", ".git", ".svn", ".hg", "__MACOSX"]);

const out = (s) => process.stdout.write(`${s}\n`);
const stop = (s, code = 1) => { process.stderr.write(`${s}\n`); process.exit(code); };
/* Where PlayerTwo is: --site or P2_SITE when given; otherwise the first of its addresses that answers, at the address
   that answer names as the one it is live at now (its /api/v1/status `site`), so a move to another address is followed
   without a new copy of this file or a flag. The address named must answer and name itself in turn. */
const SITES = ["https://playertwo.plus"];
const liveAt = async (s) => {
  try {
    const r = await fetch(`${s}/api/v1/status`, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    return j && typeof j.site === "string" && /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(j.site) ? j.site : s;
  } catch { return null; }
};
async function siteOf(args) {
  const given = (typeof args.site === "string" && args.site) || process.env.P2_SITE;
  if (given) return String(given).replace(/\/+$/, "");
  for (const s of SITES) {
    const at = await liveAt(s);
    if (!at) continue;
    if (at === s || (await liveAt(at)) === at) return at;
    return s;
  }
  stop(`PlayerTwo didn't answer at ${SITES.join(" or ")}. Try again in a moment, or name its address with --site.`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const safePath = (p) => typeof p === "string" && p.length <= 200 && p.split("/").every((s) => /^[A-Za-z0-9._-]+$/.test(s) && s !== "." && s !== ".." && !SKIP.has(s));
const quoted = (s) => (/^[\w./\\:-]+$/.test(s) ? s : `"${s}"`);

function parse(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--") continue;
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      /* a flag with no value after it (--help at the end) is true, not undefined */
      args[k] = v ?? (i + 1 < argv.length && !argv[i + 1].startsWith("--") ? argv[++i] : true);
    } else args._.push(a);
  }
  return args;
}

async function fetchBytes(url) {
  for (let attempt = 1; ; attempt++) {
    let r;
    try {
      r = await fetch(url, { headers: { "user-agent": `create-playertwo-game/${VERSION}` } });
    } catch (e) {
      if (attempt < 4) { await sleep(800 * 2 ** attempt); continue; }
      stop(`PlayerTwo couldn't be reached at ${url}: ${e.message}`);
    }
    if ((r.status >= 500 || r.status === 429) && attempt < 4) { await sleep(1000 * 2 ** attempt); continue; }
    if (r.status === 404) return null;
    if (!r.ok) stop(`${url} answered ${r.status}.`);
    return Buffer.from(await r.arrayBuffer());
  }
}

async function each(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const x = items[i++]; await fn(x); } }));
}

async function folderName(args) {
  if (args._[0]) return args._[0];
  if (!process.stdin.isTTY) return "my-game";
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question("Folder for the new game (my-game): ")).trim();
  rl.close();
  return answer || "my-game";
}

async function main() {
  const args = parse(process.argv.slice(2));
  if (args.help || args.h || args._[0] === "help") {
    out("npm create playertwo-game@latest <folder> [-- --starter threejs]");
    out("Starts a new game for PlayerTwo in <folder>. Starters: threejs (a small multiplayer game with rooms).");
    return;
  }
  if (Number(process.versions.node.split(".")[0]) < 20) stop("This needs Node 20 or later.");
  const site = await siteOf(args);
  const starter = String(args.starter || "threejs").toLowerCase();
  if (!/^[a-z0-9-]{1,40}$/.test(starter)) stop(`There is no starter called ${starter}.`);
  const dir = await folderName(args), root = resolve(dir);
  const st = await lstat(root).catch(() => null);
  if (st && !st.isDirectory()) stop(`${dir} is a file. Say a new folder.`);
  if (st && (await readdir(root)).some((n) => !SKIP.has(n))) stop(`${dir} has files in it already. Say a new folder.`);

  const base = `${site}/starters/${starter}/`;
  const raw = await fetchBytes(`${base}manifest.json`);
  if (!raw) stop(`PlayerTwo has no starter called ${starter} (${base}manifest.json isn't there).`);
  let m = null;
  try { m = JSON.parse(raw.toString("utf8")); } catch { stop(`The ${starter} starter's manifest isn't JSON.`); }
  const files = Array.isArray(m?.files) ? m.files : [];
  if (!files.length || files.length > LIMITS.files) stop(`The ${starter} starter's manifest lists ${plural(files.length, "file")}.`);
  const seen = new Set();
  for (const f of files) {
    if (!safePath(f?.path) || (f.file !== undefined && !safePath(f.file)) || !/^[a-f0-9]{64}$/.test(f.sha256 ?? "") || seen.has(f.path.toLowerCase())) {
      stop(`The ${starter} starter's manifest names a file it can't: ${JSON.stringify(f?.path ?? f)}`);
    }
    seen.add(f.path.toLowerCase());
  }

  out(`Getting the ${m.name || starter} starter from ${site} (${plural(files.length, "file")})...`);
  const got = new Map();
  let total = 0;
  await each(files, 6, async (f) => {
    const url = base + (f.file ?? f.path).split("/").map(encodeURIComponent).join("/");
    const bytes = await fetchBytes(url);
    if (!bytes) stop(`${url} isn't there. Nothing was written.`);
    total += bytes.length;
    if (total > LIMITS.bytes) stop(`The ${starter} starter is bigger than a starter can be. Nothing was written.`);
    const sha = createHash("sha256").update(bytes).digest("hex");
    if (sha !== f.sha256) stop(`${f.path} didn't arrive as the manifest says (its SHA-256 is ${sha}). Nothing was written: try again.`);
    got.set(f.path, bytes);
  });

  const name = basename(root).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+|-+$/g, "").slice(0, 60) || "my-game";
  for (const f of files) {
    let bytes = got.get(f.path);
    if (f.path === "package.json") {
      try {
        const pkg = JSON.parse(bytes.toString("utf8"));
        pkg.name = name;
        bytes = Buffer.from(`${JSON.stringify(pkg, null, 2)}\n`);
      } catch { /* kept as it came */ }
    }
    const abs = join(root, ...f.path.split("/"));
    await mkdir(dirname(abs), { recursive: true });
    await writeFile(abs, bytes, { flag: "wx" });
  }

  const here = relative(process.cwd(), root) || ".";
  out(`Made ${here} from the ${starter} starter.`);
  out("");
  out("Next:");
  if (here !== ".") out(`  cd ${quoted(here)}`);
  out("  npm install");
  out("  npm run dev           # open the address it prints in two tabs: each tab is a player");
  out("  npm run build");
  out("  curl -O https://playertwo.plus/cli/p2.mjs");
  out("  P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game");
  out("");
  out("Your game's address (your-game) comes from submitting it at https://playertwo.plus/submit, and the agent key from");
  out(`your studio, under Agents. The rest is in ${here === "." ? "" : `${here}/`}README.md.`);
  out("What to add next (trophies, cloud saves, voice, a shop), a card each with its code: https://playertwo.plus/dev-sheet");
}

await main();
