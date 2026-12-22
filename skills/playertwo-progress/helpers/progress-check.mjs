#!/usr/bin/env node
/**
 * Check a game's trophies and boards before sending them with define_trophy and define_board.
 *
 *   node progress-check.mjs progress.json [folder-with-your-game's-code]
 *
 * progress.json: { "trophies": [{ key, name, how, tier, hidden?, serverOnly?, stat?, target?, sign? }],
 *                  "boards":   [{ key, name, order?, format?, min?, max?, cooldown?, trusted? }] }
 * With a folder it also looks for each key in the code, and for unlock() and submit() keys that aren't in the list.
 * Exit 0: fine (hints may be printed). Exit 1: something PlayerTwo would refuse.
 * Self-test: node progress-check.mjs --test
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";

const XP = [0, 10, 25, 50, 100], KEY = /^[a-z0-9-]{1,40}$/;

export function check({ trophies = [], boards = [] }, code = null) {
  const wrong = [], hints = [];
  const seen = new Set();
  const key = (what, k) => {
    if (!KEY.test(k ?? "")) wrong.push(`${what} "${k}": a key is small letters, numbers and dashes, up to 40`);
    if (seen.has(what + k)) wrong.push(`${what} "${k}" is in the list twice`);
    seen.add(what + k);
  };
  let xp = 0;
  for (const t of trophies) {
    const at = `trophy "${t.key}"`;
    key("trophy", t.key);
    if (t.key === "complete") { hints.push(`${at} is PlayerTwo's own: only its sign can be changed`); continue; }
    if (!t.name || t.name.length > 40) wrong.push(`${at}: a name of 1 to 40 characters`);
    if ((t.how ?? "").length > 120) wrong.push(`${at}: how is ${t.how.length} characters, 120 at most`);
    if (!t.how) hints.push(`${at} doesn't say how to earn it`);
    if (![1, 2, 3, 4].includes(t.tier)) wrong.push(`${at}: tier 1, 2, 3 or 4`); else xp += XP[t.tier];
    if (Boolean(t.stat) !== (t.target !== undefined && t.target !== null)) wrong.push(`${at}: stat and target go together`);
    if (t.target != null && (!Number.isInteger(t.target) || t.target < 1)) wrong.push(`${at}: target is a whole number, 1 or more`);
    if (Array.isArray(t.sign) && (t.sign.length > 16 || t.sign.some((r) => r.length > 16 || /[^#.]/.test(r)))) wrong.push(`${at}: a sign is up to 16 rows of up to 16 # and .`);
  }
  if (xp > 1000) wrong.push(`the trophies add up to ${xp} XP, 1,000 at most`);
  if (trophies.length && !trophies.some((t) => t.tier === 1)) hints.push("no tier 1 trophy: a new player needs one in the first minutes");
  if (boards.length > 20) wrong.push(`${boards.length} boards, 20 at most`);
  for (const b of boards) {
    const at = `board "${b.key}"`;
    key("board", b.key);
    if (!b.name || b.name.length > 40) wrong.push(`${at}: a name of 1 to 40 characters`);
    if (b.min != null && b.max != null && b.min >= b.max) wrong.push(`${at}: min is not under max`);
    if (b.cooldown != null && (b.cooldown < 0 || b.cooldown > 86400)) wrong.push(`${at}: cooldown is 0 to 86,400 seconds`);
    if (b.format === "time" && b.order !== "low") hints.push(`${at} is a time where longer is better: is that right?`);
    if (!b.trusted && (b.order === "low" ? b.min : b.max) == null) hints.push(`${at} takes any score from the page: set ${b.order === "low" ? "min" : "max"} to the best a person can do`);
  }
  if (code !== null) {
    const known = { unlock: new Set(trophies.map((t) => t.key)), submit: new Set(boards.map((b) => b.key)) };
    for (const m of code.matchAll(/\.(unlock|submit)\(\s*["'`]([^"'`$]+)["'`]/g)) if (!known[m[1]].has(m[2]) && m[2] !== "complete") wrong.push(`the code calls ${m[1]}("${m[2]}"), which isn't in the list`);
    for (const t of trophies) if (!t.stat && !t.serverOnly && t.key !== "complete" && !code.includes(t.key)) hints.push(`trophy "${t.key}" isn't in the code: nobody can earn it`);
  }
  return { wrong, hints, xp };
}

function codeIn(folder) {
  let all = "";
  for (const f of readdirSync(folder, { withFileTypes: true })) {
    if (f.name.startsWith(".") || f.name === "node_modules") continue;
    const p = join(folder, f.name);
    if (f.isDirectory()) all += codeIn(p);
    else if ([".js", ".mjs", ".ts", ".tsx", ".jsx", ".html", ".gd", ".cs"].includes(extname(f.name))) all += readFileSync(p, "utf8") + "\n";
  }
  return all;
}

if (process.argv[1]?.endsWith("progress-check.mjs")) {
  if (process.argv[2] === "--test") {
    const is = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };
    const good = { trophies: [{ key: "first-win", name: "First win", how: "Win a match", tier: 1 }, { key: "fifty", name: "Fifty", how: "Win 50", tier: 3, stat: "wins", target: 50 }],
      boards: [{ key: "time-attack", name: "Time attack", order: "low", format: "time", min: 20000 }] };
    is(check(good, 'p2.trophies.unlock("first-win")'), { wrong: [], hints: [], xp: 60 });
    is(check({ trophies: [{ key: "First Win", name: "", how: "x".repeat(121), tier: 5, stat: "wins" }] }).wrong.length, 5);
    is(check({ trophies: Array.from({ length: 11 }, (_, i) => ({ key: "t" + i, name: "T", how: "h", tier: 4 })) }).wrong, ["the trophies add up to 1100 XP, 1,000 at most"]);
    is(check(good, 'unlock("first-win"); p2.scores.submit("speed", 3)').wrong, ['the code calls submit("speed"), which isn\'t in the list']);
    console.log("progress-check.mjs: ok");
  } else if (!process.argv[2]) { console.error("node progress-check.mjs progress.json [code folder]"); process.exit(2); }
  else {
    const r = check(JSON.parse(readFileSync(process.argv[2], "utf8")), process.argv[3] ? codeIn(process.argv[3]) : null);
    for (const w of r.wrong) console.log("wrong: " + w);
    for (const h of r.hints) console.log("hint:  " + h);
    console.log(`${r.xp} XP of 1,000. ${r.wrong.length ? "Fix what is wrong before sending." : "Ready to send."}`);
    process.exit(r.wrong.length ? 1 : 0);
  }
}
