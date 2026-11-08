// @ts-check
/*
 * room.js: this game's server half. Player Two runs one copy of it for each room, on its own servers (on localhost,
 * the SDK's stand-in runs it in the first tab). In a room with a room.js, the pages' messages come here and only this
 * file writes the shared state.
 */
/** @typedef {import("playertwo-sdk/room").Room<{ last: Record<string, { x: number, y: number, at: number }>, waved: Record<string, number>, online: number }>} Room */
/** @typedef {import("playertwo-sdk/room").Player} Player */
/** @typedef {import("playertwo-sdk/room").SyncValues} SyncValues */

const W = 800, H = 600, SPEED = 240;   // the same numbers as index.html

/** @param {Room} room */
export function onCreate(room) {
  room.data.last = {};
  room.data.waved = {};
  room.data.online = 0;
  room.state.set("online", 0);
}

/** @param {Room} room @param {Player} player */
export function onJoin(room, player) {
  room.data.online++;
  room.state.set("online", room.data.online);
  room.log(`${player.handle} joined`);
}

/** @param {Room} room @param {Player} player */
export function onLeave(room, player) {
  delete room.data.last[player.id];
  delete room.data.waved[player.id];
  room.data.online--;
  room.state.set("online", room.data.online);
}

/** A page's room.send(type, data). @param {Room} room @param {Player} player @param {string} type */
export function onMessage(room, player, type) {
  const now = room.now();
  if (type !== "wave" || now - (room.data.waved[player.id] ?? 0) < 1000) return;   // once a second at most
  room.data.waved[player.id] = now;
  room.send("waved", { id: player.id });   // to every page, the waver's too
}

/**
 * Every move a page sends (room.sync), before anyone else gets it: the values to pass on, or false to drop them.
 * A dropped or changed move is put right on the player's own page by the SDK.
 * @param {Room} room @param {Player} player @param {SyncValues} values
 * @returns {SyncValues | false}
 */
export function onSync(room, player, values) {
  const { x, y } = values;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const now = room.now(), prev = room.data.last[player.id];
  if (prev) {
    const secs = Math.min(1, (now - prev.at) / 1000);
    if (Math.hypot(x - prev.x, y - prev.y) > SPEED * 1.25 * secs + 20) return false;   // faster than a dot can go
  }
  const cx = Math.max(0, Math.min(W, x)), cy = Math.max(0, Math.min(H, y));       // kept inside the field
  room.data.last[player.id] = { x: cx, y: cy, at: now };
  return cx === x && cy === y ? values : { ...values, x: cx, y: cy };
}
