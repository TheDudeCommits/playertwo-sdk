#!/usr/bin/env node
/**
 * Run a game's room.js in Node with made-up players: rules tested in milliseconds, no browser.
 *
 *   import { openRoom } from "./room-test.mjs";
 *   import * as script from "../dist/room.js";
 *   const t = openRoom(script, { size: 2 });          // made: "match" | "create" | "party" | "world"
 *   const ana = await t.join("ana"), ben = await t.join("ben");
 *   await t.run(3.5);                                  // seconds of ticks
 *   await t.say(ana, "point", { ok: true });
 *   t.room.state.get("score:ana");  t.sent("over");  t.scores;  t.trophies;
 *
 * It covers messages, state, ticks, bots, saves and results. It isn't the real room: no movement (past answers null),
 * no limits. Try the real thing in two tabs on localhost as well.
 * Self-test: node room-test.mjs --test      (plays the match in duel-room.js)
 */
export function openRoom(script, { size = 2, made = "match", mode = "test", teams = 1 } = {}) {
  let now = 1_000_000;
  const state = new Map(), store = new Map(), objects = new Map(), out = [], logs = [], results = [];
  const t = { sentAll: out, logs, results, scores: [], trophies: [], openToMatching: true, closed: null };
  const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));   // what isn't JSON shows here
  const find = (id) => room.players.find((p) => p.id === id) ?? null;
  const room = {
    id: "room-1", players: [], data: {}, made, mode, size, teams, where: null,
    player: find,
    send: (type, data, o = {}) => { out.push({ type, data: copy(data), to: o.to ?? null }); },
    state: {
      get: (k) => copy(state.get(k)),
      set: (k, v) => { v === null || v === undefined ? state.delete(k) : state.set(k, copy(v)); },
    },
    store: {
      get: (k) => copy(store.get(k)), set: (k, v) => { store.set(k, copy(v)); }, delete: (k) => { store.delete(k); },
      keys: (prefix = "", limit = 1000) => [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit),
    },
    objects: {
      set: (k, v) => { objects.set(k, { ...objects.get(k), ...v }); }, get: (k) => objects.get(k),
      delete: (k) => { objects.delete(k); }, keys: () => [...objects.keys()],
    },
    now: () => now, log: (...a) => { logs.push(a); }, clean: (text) => ({ text, found: false }),
    past: () => null, correct: () => true, confirm() {}, move: () => true, record() {}, between() {},
    owned: (id) => find(id)?.owned ?? null, owns: (id, key) => Boolean(find(id)?.owned?.products.includes(key)),
    blocked: () => false, report: () => true,
    open: (on = true) => { t.openToMatching = on; }, close: (why = "closed") => { t.closed = why; },
    result: (places) => { results.push(copy(places)); },
    score: (id, board, value) => { if (find(id)?.bot) return false; t.scores.push({ id, board, value }); return true; },
    trophy: (id, key) => { if (find(id)?.bot) return false; t.trophies.push({ id, key }); return true; },
    team: (id, team) => { const p = find(id); if (!p) return false; p.team = team; return true; },
    save: (id, data, { rev } = {}) => {
      const p = find(id);
      if (!p || p.bot || (rev !== undefined && rev !== p.savedRev)) return false;
      p.saved = copy(data); p.savedRev++; return true;
    },
    kick: (id, why = "kicked") => { pending.push(() => t.leave(id, why)); },
    fill: (n = size - room.players.length) => { for (let i = 0; i < n; i++) pending.push(() => t.join(`bot-${i + 1}`, { bot: true })); },
  };
  const pending = [];                                      // kicks and bots, after the hook that asked for them
  const hook = async (name, ...args) => {
    await script[name]?.(room, ...args);
    while (pending.length) await pending.shift()();
  };
  const started = (async () => { await hook("onCreate"); await hook("onStart"); })();
  Object.assign(t, {
    room,
    async join(id, more = {}) {
      await started;
      if (room.players.length >= size) throw new Error("full");
      const p = { id, handle: id, name: id, level: 1, saved: null, savedRev: 0, rating: 1500, ping: 40, jitter: 4, owned: null, ...more };
      room.players.push(p);
      await hook("onJoin", p);
      return p;
    },
    async leave(who, why = "left") {
      const i = room.players.findIndex((p) => p.id === (who.id ?? who));
      if (i < 0) return;
      const [p] = room.players.splice(i, 1);
      await hook("onLeave", p, why);
    },
    say: (player, type, data) => hook("onMessage", player, type, copy(data) ?? null),
    /** `seconds` of ticks; inputs(id) gives each player's input for a step, if your room runs on inputs */
    async run(seconds, inputs) {
      await started;
      const rate = script.tickRate ?? 20, dt = 1 / rate;
      for (let i = 0; i < Math.round(seconds * rate); i++) {
        now += 1000 * dt;
        await hook("onTick", dt, inputs ? Object.fromEntries(room.players.map((p) => [p.id, inputs(p.id)])) : {});
      }
    },
    sent: (type) => out.filter((m) => m.type === type),
  });
  return t;
}

if (globalThis.process?.argv?.[1]?.endsWith("room-test.mjs") && process.argv.includes("--test")) {
  const { readFileSync } = await import("node:fs");
  const code = readFileSync(new URL("./duel-room.js", import.meta.url), "utf8");
  const duel = await import("data:text/javascript," + encodeURIComponent(code));
  const is = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };

  const t = openRoom(duel);
  const ana = await t.join("ana"), ben = await t.join("ben");
  is(t.room.state.get("phase").name, "countdown", "two players start it");
  is(t.openToMatching, false, "closed while they play");
  await t.say(ana, "point", { ok: true });
  is(t.room.state.get("score:ana"), 0, "no points in the countdown");
  await t.run(3.1);
  for (let i = 0; i < 5; i++) { await t.say(ana, "point", { ok: true }); await t.say(ana, "point", { ok: true }); await t.run(0.3); }
  is(t.room.state.get("score:ana"), 5, "one point at a time");
  is(t.sent("over").length, 1, "over once");
  is(t.results, [{ ana: 5, ben: 0 }], "the result");
  is(t.trophies, [{ id: "ana", key: "first-win" }], "the trophy");
  await t.run(6.1); is(t.room.state.get("phase").name, "countdown", "and again");
  await t.leave(ben); is(t.openToMatching, true, "one left: open again");

  const friends = openRoom(duel, { made: "create" });
  const a = await friends.join("a"); await friends.join("b"); await friends.run(3.1);
  await friends.leave("b", "dropped");
  is([friends.sent("over").length, friends.scores, friends.trophies], [1, [], []], "a private room earns nothing");
  await friends.say(a, "point", "nonsense");

  const c = openRoom(duel); await c.join("cat"); await c.join("bot-1", { bot: true }); await c.run(3.1);
  await c.say(c.room.player("bot-1"), "point", { ok: true });
  await c.leave("bot-1", "replaced"); await c.join("dan", { took: "bot-1" });
  is([c.room.state.get("score:dan"), c.room.state.get("score:bot-1") ?? null], [1, null], "a player takes the bot's score");
  console.log("room-test.mjs: ok");
}
