// A full small match for two or more: copy it to your build's root as room.js and change the rules.
// waiting -> countdown -> playing -> over -> playing again. First to WIN points. Only the room writes the score.
export const tickRate = 20;
export const roomVersion = "1";        // change it when pages and room code stop understanding each other

const COUNTDOWN = 3000, LENGTH = 120_000, REST = 6000, WIN = 5, WAIT = 250;

const seat = (room, id) => room.data.seats[id];
function phase(room, name, ms) {
  room.data.phase = name;
  room.data.until = ms ? room.now() + ms : 0;
  room.state.set("phase", { name, until: room.data.until });       // pages count down with room.now()
}
function show(room, id) { room.state.set("score:" + id, seat(room, id).score); }

export function onCreate(room) { room.data.seats = {}; phase(room, "waiting"); }

export function onJoin(room, player) {
  // someone taking a bot's seat takes its score too
  const old = player.took && room.data.seats[player.took];
  room.data.seats[player.id] = { score: old ? old.score : 0, last: 0 };
  if (old) { delete room.data.seats[player.took]; room.state.set("score:" + player.took, null); }
  show(room, player.id);
  if (room.data.phase === "waiting" && room.players.length >= 2) { room.open(false); phase(room, "countdown", COUNTDOWN); }
}

export function onLeave(room, player, why) {
  if (why === "replaced") return;                                   // onJoin has just handed its seat over, or is about to
  delete room.data.seats[player.id];
  room.state.set("score:" + player.id, null);
  if (room.data.phase === "playing" && room.players.length === 1) finish(room);
  else if (room.data.phase !== "playing" && room.players.length < 2) { room.open(true); phase(room, "waiting"); }
}

export function onMessage(room, player, type, data) {
  if (type !== "point" || room.data.phase !== "playing") return;
  const s = seat(room, player.id), now = room.now();
  if (!s || now - s.last < WAIT) return;                            // no faster than a person can
  if (!isPoint(room, player, data)) return;
  s.last = now; s.score++;
  show(room, player.id);
  if (s.score >= WIN) finish(room);
}

// Your rule. Never believe the page: check where they are, whose turn it is, what is left.
function isPoint(room, player, data) { return Boolean(data) && data.ok === true; }

export function onTick(room) {
  const { phase: at, until } = room.data;
  if (!until || room.now() < until) return;
  if (at === "countdown") phase(room, "playing", LENGTH);
  else if (at === "playing") finish(room);
  else if (at === "over") {
    for (const p of room.players) { room.data.seats[p.id] = { score: 0, last: 0 }; show(room, p.id); }
    if (room.players.length >= 2) phase(room, "countdown", COUNTDOWN);
    else { room.open(true); phase(room, "waiting"); }
  }
}

function finish(room) {
  if (room.data.phase === "over") return;                           // once
  const scores = {};
  for (const p of room.players) if (seat(room, p.id)) scores[p.id] = seat(room, p.id).score;
  const best = Math.max(...Object.values(scores));
  const winners = room.players.filter((p) => scores[p.id] === best);
  room.result(scores);                                              // ratings: only matched rooms move them
  if (room.made === "match" && winners.length === 1 && !winners[0].bot) {
    room.trophy(winners[0].id, "first-win");
    room.score(winners[0].id, "ranked", Math.round(winners[0].rating ?? 1500));
  }
  room.send("over", { winners: winners.map((p) => p.id), scores });
  phase(room, "over", REST);
}
