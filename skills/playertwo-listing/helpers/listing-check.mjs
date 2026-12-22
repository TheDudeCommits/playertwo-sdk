#!/usr/bin/env node
/**
 * Check a listing's draft before submit_game or update_game: missing parts, lengths, lines cut off, wrong words.
 *
 *   node listing-check.mjs draft.json            a whole listing ({ "draft": { ... } } or the draft itself)
 *   node listing-check.mjs change.json --part    only the fields in it (for update_game)
 *
 * Exit 1 when PlayerTwo would refuse or cut something. Self-test: node listing-check.mjs --test
 */
import { readFileSync } from "node:fs";

const LONG = { title: 60, tagline: 90, pitch: 700, more: 700, qualifier: 40, name: 28, sub: 28, note: 900 };
const MANY = { genres: 10, modes: 10, shots: 8, videos: 4, features: 6, otherStores: 8 };
const GENRES = "Action Adventure Arcade Arena Casual Co-op Fighting Horror Multiplayer Platformer Puzzle Racing Roguelite RPG Shooter Simulation Social Sports Strategy Survival".split(" ");
const ONE_OF = { platforms: ["Browser", "Windows", "Mac", "Linux", "Mobile"], genres: GENRES,
  content: ["Violence", "Blood and gore", "Sexual content", "Nudity", "Strong language", "Drugs, alcohol or tobacco", "Gambling-style play", "Frightening scenes", "Talking with strangers online"] };
const IS = { controller: ["full", "partial"], orientation: ["landscape", "portrait", "any"], graphics: ["", "webgl2", "webgpu", "none"], bestOn: ["computer", ""],
  multiplayer: ["rooms", "none", "own"], age: ["all", "13", "16", "18"], trial: [0, 15, 30, 60, 90, 120] };
const NEEDED = ["title", "tagline", "pitch", "genres", "platforms", "clip", "art", "studio", "build"];
const EMPTY_WORDS = /\b(?:revolutionary|immersive|epic|ultimate|stunning|breathtaking|next[- ]gen|unforgettable|like never before|game[- ]changing)\b/i;
const HOLDER = /^<.*>$/;

export function check(draft, { part = false } = {}) {
  const wrong = [], hints = [];
  if (!part) for (const k of NEEDED) if (draft[k] === undefined || draft[k] === "" || (Array.isArray(draft[k]) && !draft[k].length)) wrong.push(`${k} is missing`);
  for (const [k, n] of Object.entries(LONG)) if ((draft[k]?.length ?? 0) > n) wrong.push(`${k} is ${draft[k].length} characters, ${n} at most: it would end "...${draft[k].slice(n - 20, n)}"`);
  for (const [k, n] of Object.entries(MANY)) if ((draft[k]?.length ?? 0) > n) wrong.push(`${draft[k].length} ${k}, ${n} at most`);
  for (const [k, from] of Object.entries(ONE_OF)) for (const v of draft[k] ?? []) if (!from.includes(v)) wrong.push(`${k}: "${v}" isn't one of ${from.join(", ")}`);
  for (const [k, from] of Object.entries(IS)) if (draft[k] !== undefined && !from.includes(k === "age" ? String(draft[k]) : draft[k])) wrong.push(`${k}: ${JSON.stringify(draft[k])} isn't one of ${from.map((x) => JSON.stringify(x)).join(", ")}`);
  if (draft.glow !== undefined && !/^#[0-9a-f]{6}$/i.test(draft.glow)) wrong.push("glow is a colour as #rrggbb");
  if (draft.price !== undefined && !(draft.price >= 0 && draft.price <= 500)) wrong.push("price is 0 to 500 dollars");
  for (const [i, f] of (draft.features ?? []).entries()) {
    const text = typeof f === "string" ? f : f.text ?? "";
    if (!text) wrong.push(`feature ${i + 1} has no text`);
    if (text.length > 90) wrong.push(`feature ${i + 1} is ${text.length} characters, 90 at most: it would end "...${text.slice(70, 90)}"`);
    if (f.art && f.clip) wrong.push(`feature ${i + 1} has a picture and a film: one of the two`);
  }
  const notes = draft.agentNotes;
  if (notes) for (const k of ["controls", "goals"]) if (!notes[k]) wrong.push(`agentNotes.${k} is missing: both are sent together`); else if (notes[k].length > 400) wrong.push(`agentNotes.${k} is ${notes[k].length} characters, 400 at most`);
  const media = ["clip", "art", "build", ...["shots", "videos"].flatMap((k) => (draft[k] ?? []).map((_, i) => `${k}.${i}`)), ...(draft.features ?? []).flatMap((f, i) => ["art", "clip"].filter((k) => f?.[k]).map((k) => `features.${i}.${k}`))];
  for (const path of media) { const v = path.split(".").reduce((o, k) => o?.[k], draft); if (typeof v === "string" && HOLDER.test(v)) wrong.push(`${path} is still the placeholder ${v}`); }

  const words = ["tagline", "pitch", "more"].map((k) => draft[k] ?? "").join(" ");
  const empty = words.match(EMPTY_WORDS); if (empty) hints.push(`"${empty[0]}" says nothing about the game: say what the player does`);
  if (/playertwo/i.test(words)) hints.push("the words are about the store: use them for the game");
  if ((draft.genres?.length ?? 0) > 4) hints.push(`a card shows four genres: ${draft.genres.slice(0, 4).join(", ")}`);
  if (!part) {
    if ((draft.shots?.length ?? 0) < 4) hints.push(`${draft.shots?.length ?? 0} screenshots: four at least, eight is best`);
    if (!notes) hints.push("no agentNotes: a playtester has to guess the controls");
    if (!draft.languages?.length) hints.push("no languages");
    if (draft.price > 0 && draft.trial === 0) hints.push("a price and no trial: players can't try it");
    if (draft.multiplayer !== "none" && !(draft.genres ?? []).includes("Multiplayer")) hints.push('for a game played alone, say "multiplayer": "none"');
  }
  return { wrong, hints };
}

if (process.argv[1]?.endsWith("listing-check.mjs")) {
  const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (process.argv.includes("--test")) {
    const is = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: ${JSON.stringify(a)}`); };
    const sample = JSON.parse(readFileSync(new URL("../references/draft.json", import.meta.url), "utf8")).draft;
    const all = check(sample);
    is(all.wrong.every((w) => w.includes("placeholder")), true, "the sample is right but for its placeholders");
    is(check({ tagline: "x".repeat(91) }, { part: true }).wrong.length, 1, "a long tagline");
    is(check({ genres: ["Sport"], trial: 45, features: [{ text: "", art: "a", clip: "b" }] }, { part: true }).wrong.length, 4, "wrong values");
    is(check({ pitch: "An immersive epic" }, { part: true }), { wrong: [], hints: ['"immersive" says nothing about the game: say what the player does'] }, "empty words");
    is(check({}).wrong.length, 9, "nothing at all");
    console.log("listing-check.mjs: ok");
  } else if (!file) { console.error("node listing-check.mjs draft.json [--part]"); process.exit(2); }
  else {
    const j = JSON.parse(readFileSync(file, "utf8"));
    const r = check(j.draft ?? j, { part: process.argv.includes("--part") });
    for (const w of r.wrong) console.log("wrong: " + w);
    for (const h of r.hints) console.log("hint:  " + h);
    console.log(r.wrong.length ? "Fix what is wrong before sending it." : "Ready to send.");
    process.exit(r.wrong.length ? 1 : 0);
  }
}
