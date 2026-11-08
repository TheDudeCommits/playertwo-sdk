/*
 * room.js: the server half of Press Start. Player Two runs one copy of this file for each room, on its own servers, for
 * the build it came in (on localhost, the SDK's stand-in runs it in the first tab). In a room with a room.js only this
 * file writes the shared state, so no player can give themselves points.
 *
 * What it does:
 *   - keeps the coins and the scores in the room's state ("coins", "scores", "goal"), which every page reads;
 *   - checks each player's movement before anyone else gets it (onSync): too fast is dropped, and the player's own page
 *     put back on their last good position (room.sync does that by itself);
 *   - gives a coin to whoever's checked position reaches it (onTick), and the round to the first to GOAL;
 *   - passes a player's wave on to everyone (onMessage).
 */

export const tickRate = 20;

/* the same numbers as src/main.js */
const ARENA = 18;        // the arena's radius, in metres
const SPEED = 7;         // a player's top speed, metres a second
const COINS = 8;         // coins out at once
const REACH = 1.1;       // how near a player has to come to a coin to take it
const GOAL = 15;         // points to win a round
const RESPAWN = 1200;    // ms before a taken coin comes back somewhere else
const BREAK = 4000;      // ms between a round won and the next one
const EMOTES = ["wave"];

export function onCreate(room) {
  room.data.players = {};   // id: { handle, score, x, y, z, at, waved }
  room.data.coins = [];     // { id, x, z, v }
  room.data.due = [];       // when taken coins come back (room.now(), ms)
  room.data.serial = 0;
  room.data.pause = 0;      // between rounds: when the next one starts
  room.state.set("goal", GOAL);
  for (let i = 0; i < COINS; i++) addCoin(room);
  showCoins(room);
  showScores(room);
}

export function onJoin(room, player) {
  room.data.players[player.id] = { handle: player.handle || player.name || "player", score: 0, x: 0, y: 0, z: 0, at: 0, waved: 0 };
  showScores(room);
}

export function onLeave(room, player) {
  delete room.data.players[player.id];
  showScores(room);
}

/* the page sends "emote"; everyone gets "emoted", at most about once a second a player */
export function onMessage(room, player, type, data) {
  const p = room.data.players[player.id], now = room.now();
  if (type !== "emote" || !p || !EMOTES.includes(data) || now - p.waved < 900) return;
  p.waved = now;
  room.send("emoted", { id: player.id, kind: data });
}

/* every position a player's page sends (room.sync), before the others get it */
export function onSync(room, player, values) {
  const p = room.data.players[player.id];
  const x = values["position.x"], y = values["position.y"], z = values["position.z"];
  if (!p || ![x, y, z].every(Number.isFinite)) return false;
  const now = room.now();
  if (p.at) {
    /* as far as the top speed goes in the time since the last one, with a little room for the network bunching them */
    const secs = Math.min(1, (now - p.at) / 1000);
    /* refused: the player's own page is put back on its last good position by itself (room.sync's "fix") */
    if (Math.hypot(x - p.x, z - p.z) > SPEED * 1.25 * secs + 0.75 || y < -0.5 || y > 4) return false;
  }
  /* kept inside the arena, whatever the page says */
  const r = Math.hypot(x, z), k = r > ARENA ? ARENA / r : 1;
  p.x = x * k; p.y = y; p.z = z * k; p.at = now;
  return k === 1 ? values : { ...values, "position.x": p.x, "position.z": p.z };
}

export function onTick(room) {
  const d = room.data, now = room.now();
  if (d.pause) {
    if (now >= d.pause) newRound(room);
    return;
  }
  let coinsChanged = false, scored = false;
  while (d.due.length && d.due[0] <= now) {
    d.due.shift();
    addCoin(room);
    coinsChanged = true;
  }
  for (const id in d.players) {
    const p = d.players[id];
    if (!p.at || p.y > 2) continue;
    for (let i = d.coins.length - 1; i >= 0; i--) {
      const c = d.coins[i];
      if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 > REACH * REACH) continue;
      d.coins.splice(i, 1);
      d.due.push(now + RESPAWN);
      p.score += c.v;
      coinsChanged = scored = true;
      room.send("coin", { id: c.id, by: id, v: c.v, x: c.x, z: c.z });
      if (p.score >= GOAL) {
        win(room, id, p);
        return;
      }
    }
  }
  if (coinsChanged) showCoins(room);
  if (scored) showScores(room);
}

function win(room, id, p) {
  const d = room.data;
  d.coins = [];
  d.due = [];
  d.pause = room.now() + BREAK;
  showCoins(room);
  showScores(room);
  room.send("win", { id, handle: p.handle, score: p.score });
}

function newRound(room) {
  const d = room.data;
  d.pause = 0;
  for (const id in d.players) d.players[id].score = 0;
  for (let i = 0; i < COINS; i++) addCoin(room);
  showCoins(room);
  showScores(room);
  room.send("round", null);
}

/* somewhere in the arena, not on another coin nor under a player; one in eight is worth 3 */
function addCoin(room) {
  const d = room.data, players = Object.values(d.players);
  let x = 0, z = 0;
  for (let tries = 0; tries < 16; tries++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (ARENA - 1.5);
    x = Math.cos(a) * r;
    z = Math.sin(a) * r;
    if (d.coins.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > 9) && players.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > 9)) break;
  }
  d.coins.push({ id: ++d.serial, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, v: Math.random() < 0.125 ? 3 : 1 });
}

function showCoins(room) {
  room.state.set("coins", room.data.coins.map((c) => ({ ...c })));
}

function showScores(room) {
  const scores = {};
  for (const id in room.data.players) {
    const p = room.data.players[id];
    scores[id] = { handle: p.handle, score: p.score };
  }
  room.state.set("scores", scores);
}
