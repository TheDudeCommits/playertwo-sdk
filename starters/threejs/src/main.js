/*
 * Press Start, Player Two's Three.js starter. Everyone in the room runs around one arena; room.js (on Player Two's
 * servers) puts coins out, and the first to 15 points wins the round.
 *
 * Player Two's part is small:
 *   PlayerTwo.init()           who is playing (on localhost a stand-in answers, and two tabs are two players)
 *   p2.rooms.join()            a seat in a room
 *   room.sync()                your capsule sent 20 times a second, everyone else's moved smoothly
 *   room.get(), "state"        the coins and the scores, which only room.js writes
 *   room.send(), "message:*"   your wave, and what room.js says: a coin taken, a round won
 * The rest is a Three.js scene.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* the same numbers as room.js */
const ARENA = 18, SPEED = 7, REACH = 1.1;
const JUMP = 7, GRAVITY = 20;

const $ = (id) => document.getElementById(id);
const ui = { status: $("status"), board: $("board"), banner: $("banner"), hint: $("hint"), stick: $("stick"), knob: $("knob"), jump: $("jump"), wave: $("wave") };

/* ---------- the scene ---------- */

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);

const SKY = 0x0d1424;
const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 30, 80);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xaecbff, 0x3a2a1c, 0.9));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
sun.position.set(14, 24, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -ARENA - 3, right: ARENA + 3, top: ARENA + 3, bottom: -ARENA - 3, near: 1, far: 70 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

/* the arena: a checked floor, a lit rim and posts around it */
function checks() {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = c.height = 128;
  g.fillStyle = "#25314a"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#2b3955"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = "rgba(255,255,255,0.06)"; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ARENA / 2, ARENA / 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA, 96), new THREE.MeshStandardMaterial({ map: checks(), roughness: 0.82 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 48), new THREE.MeshStandardMaterial({ color: 0x131a2b, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
const rim = new THREE.Mesh(new THREE.TorusGeometry(ARENA, 0.12, 12, 160), new THREE.MeshStandardMaterial({ color: 0x8fbcff, emissive: 0x3d7dff, emissiveIntensity: 1.8 }));
rim.rotation.x = Math.PI / 2;
rim.position.y = 0.05;
scene.add(floor, ground, rim);
const POST = new THREE.CylinderGeometry(0.26, 0.34, 1.6, 14), postMat = new THREE.MeshStandardMaterial({ color: 0x2e3c5e, roughness: 0.55 });
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2, post = new THREE.Mesh(POST, postMat);
  post.position.set(Math.cos(a) * (ARENA + 0.9), 0.8, Math.sin(a) * (ARENA + 0.9));
  post.castShadow = post.receiveShadow = true;
  scene.add(post);
}

/* a word or an emoji on a sprite, `height` metres tall */
function sprite(text, { height = 0.42, color = "#f4f1ea", pill = false, dot = null } = {}) {
  const px = 96, pad = pill ? 30 : 6, dotW = dot ? px * 0.34 : 0, font = `600 ${Math.round(px * 0.56)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const c = document.createElement("canvas"), g = c.getContext("2d");
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width + pad * 2 + dotW);
  c.height = px;
  g.font = font;
  g.textBaseline = "middle";
  if (pill) { g.fillStyle = "rgba(9,13,24,0.74)"; g.beginPath(); g.roundRect(0, 0, c.width, c.height, c.height / 2); g.fill(); }
  if (dot) { g.fillStyle = dot; g.beginPath(); g.arc(pad + px * 0.1, px / 2, px * 0.11, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = color;
  g.fillText(text, pad + dotW, px / 2 + 3);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set((height * c.width) / c.height, height, 1);
  return s;
}
const forget = (obj) => { obj.material.map?.dispose(); obj.material.dispose(); };

/* ---------- players: a capsule each, in their own colour, with their handle over it ---------- */

const CAPSULE = new THREE.CapsuleGeometry(0.45, 0.9, 6, 20);
const VISOR = new THREE.BoxGeometry(0.58, 0.17, 0.22), visorMat = new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.15, metalness: 0.5 });
const hueOf = (id) => [...String(id)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
const colorOf = (id) => new THREE.Color().setHSL(hueOf(id) / 360, 0.72, 0.56);
const nameOf = (p) => (p && (p.handle || p.name)) || "player";

function makeAvatar(id, name) {
  const color = colorOf(id), group = new THREE.Group();
  const body = new THREE.Mesh(CAPSULE, new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
  body.position.y = 0.9;
  body.castShadow = true;
  const visor = new THREE.Mesh(VISOR, visorMat);
  visor.position.set(0, 0.48, 0.36);
  body.add(visor);
  group.add(body);
  scene.add(group);
  const a = { id, group, body, label: null, name: "", px: 0, pz: 0, speed: 0, phase: 0 };
  relabel(a, name);
  return a;
}
function relabel(a, name) {
  if (a.name === name) return;
  if (a.label) { a.group.remove(a.label); forget(a.label); }
  a.label = sprite(name, { pill: true, dot: `#${colorOf(a.id).getHexString()}` });
  a.label.position.y = 2.32;
  a.group.add(a.label);
  a.name = name;
}
/* a little bob and lean while running, worked out from how far the capsule moved: the same for yours and theirs */
function animate(a, dt) {
  const p = a.group.position, run = dt > 0 ? Math.hypot(p.x - a.px, p.z - a.pz) / dt : 0;
  a.px = p.x; a.pz = p.z;
  a.speed += (Math.min(run, SPEED) - a.speed) * (1 - Math.exp(-10 * dt));
  a.phase += a.speed * dt * 2.4;
  const k = a.speed / SPEED;
  a.body.position.y = 0.9 + (p.y > 0.01 ? 0 : Math.abs(Math.sin(a.phase)) * 0.1 * k);
  a.body.rotation.x = 0.14 * k;
}

/* ---------- coins: what room.js has in the room's state ---------- */

const COIN = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 36).rotateX(Math.PI / 2);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.6, roughness: 0.25, emissive: 0x8a5a00, emissiveIntensity: 0.55 });
const bigMat = new THREE.MeshStandardMaterial({ color: 0x86f2ff, metalness: 0.5, roughness: 0.2, emissive: 0x0b7d93, emissiveIntensity: 0.8 });
const coins = new Map();          // id: mesh
const predicted = new Set();      // coins this page took before room.js said so

function setCoins(list) {
  const here = new Set();
  for (const c of list || []) {
    here.add(c.id);
    if (coins.has(c.id)) continue;
    const m = new THREE.Mesh(COIN, c.v > 1 ? bigMat : coinMat);
    m.position.set(c.x, 0.8, c.z);
    m.scale.setScalar(0.001);
    m.castShadow = true;
    m.userData = { born: clock, v: c.v, size: c.v > 1 ? 1.4 : 1, hidAt: 0 };
    scene.add(m);
    coins.set(c.id, m);
  }
  for (const [id, m] of coins) if (!here.has(id)) { scene.remove(m); coins.delete(id); }
}
function spinCoins(dt) {
  for (const [id, m] of coins) {
    const u = m.userData, k = Math.min(1, (clock - u.born) / 0.4);
    m.scale.setScalar(u.size * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));   // pops in, a little past full size
    m.rotation.y += dt * 2.6;
    m.position.y = 0.8 + Math.sin(clock * 2.4 + id) * 0.12;
    /* taken here, and room.js never said so (someone else got there first, say): it comes back */
    if (!m.visible && clock - u.hidAt > 0.7) { m.visible = true; predicted.delete(id); }
  }
}
/* yours the moment you touch one; room.js confirms it ("coin") a moment later */
function touchCoins() {
  if (!me.avatar || !room || !room.scripted) return;
  const p = me.avatar.group.position;
  if (p.y > 2) return;
  for (const [id, m] of coins) {
    if (!m.visible || (m.position.x - p.x) ** 2 + (m.position.z - p.z) ** 2 > REACH * REACH) continue;
    m.visible = false;
    m.userData.hidAt = clock;
    predicted.add(id);
    pickup(m.position.x, m.position.z, m.userData.v, true);
  }
}
function took({ id, by, v, x, z }) {
  const mine = by === room.me, m = coins.get(id);
  if (!(mine && predicted.has(id))) pickup(x, z, v, mine);
  predicted.delete(id);
  if (m) { scene.remove(m); coins.delete(id); }
}

/* ---------- effects: rings, floating words, sounds ---------- */

const effects = [];
const RING = new THREE.RingGeometry(0.5, 0.62, 48);
function effect(obj, life, tick, parent = scene) {
  parent.add(obj);
  effects.push({ obj, parent, life, age: 0, tick });
}
function runEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.age += dt;
    const k = Math.min(1, e.age / e.life);
    e.tick(k);
    if (k >= 1) { e.parent.remove(e.obj); forget(e.obj); effects.splice(i, 1); }
  }
}
function pickup(x, z, v, mine) {
  const ring = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: v > 1 ? 0x86f2ff : 0xffc83d, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.08, z);
  effect(ring, 0.5, (k) => { ring.scale.setScalar(0.5 + k * 2.6); ring.material.opacity = 1 - k; });
  if (mine) {
    const word = sprite(`+${v}`, { height: 0.6, color: v > 1 ? "#86f2ff" : "#ffc83d" });
    word.position.set(x, 1.6, z);
    effect(word, 0.9, (k) => { word.position.y = 1.6 + k * 1.2; word.material.opacity = 1 - k * k; });
  }
  blip(v > 1, mine);
}
function emote(id, kind) {
  const a = id === myId() ? me.avatar : others.get(id);
  if (!a) return;
  const s = sprite(kind === "wave" ? "\u{1F44B}" : "✨", { height: 0.8 });
  s.position.y = 2.95;
  effect(s, 1.5, (k) => { s.position.y = 2.95 + k * 0.7; s.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; }, a.group);
}
function banner(text, ms) {
  ui.banner.textContent = text;
  ui.banner.hidden = false;
  ui.banner.style.animation = "none";
  void ui.banner.offsetWidth;
  ui.banner.style.animation = "";
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { ui.banner.hidden = true; }, ms);
}

/* sound, once the player has touched the page (browsers keep it off till then) */
let audio = null;
function wake() {
  try {
    if (!audio) audio = new AudioContext();
    else if (audio.state === "suspended") audio.resume();
  } catch { /* no sound here */ }
}
addEventListener("pointerdown", wake);
addEventListener("keydown", wake);
function tone(freq, to, at, len, gain) {
  const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len * 0.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
function blip(big, mine) {
  if (!audio || audio.state !== "running") return;
  const gain = mine ? 0.2 : 0.05;
  tone(big ? 660 : 880, big ? 1320 : 1760, 0, 0.22, gain);
  if (big) tone(990, 1980, 0.08, 0.26, gain);
}
function fanfare() {
  if (!audio || audio.state !== "running") return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, i * 0.11, 0.35, 0.12));
}

/* ---------- input: WASD or the stick to move, a drag to look around ---------- */

const keys = new Set();
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const orbit = { yaw: 0.7, pitch: 0.42, dist: 10.5, id: null, lx: 0, ly: 0 };
const canvas = renderer.domElement;

addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  keys.add(e.code);
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) jump(); }
  if (e.code === "KeyE" && !e.repeat) wave();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());

function touchUI() {
  if (!ui.jump.hidden) return;
  ui.jump.hidden = ui.wave.hidden = false;
  ui.hint.textContent = "Left thumb to move · drag to look";
}
if (matchMedia("(pointer: coarse)").matches) touchUI();

canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") touchUI();
  if (e.pointerType === "touch" && stick.id === null && e.clientX < innerWidth * 0.45) {
    Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
    ui.stick.style.left = `${e.clientX}px`;
    ui.stick.style.top = `${e.clientY}px`;
    ui.knob.style.transform = "";
    ui.stick.hidden = false;
  } else if (orbit.id === null) Object.assign(orbit, { id: e.pointerId, lx: e.clientX, ly: e.clientY });
  else return;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId === stick.id) {
    const R = 52, dx = e.clientX - stick.x0, dy = e.clientY - stick.y0, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    stick.x = (dx * k) / R;
    stick.y = (dy * k) / R;
    ui.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  } else if (e.pointerId === orbit.id) {
    const s = e.pointerType === "touch" ? 0.008 : 0.005;
    orbit.yaw -= (e.clientX - orbit.lx) * s;
    orbit.pitch = Math.min(1.25, Math.max(0.08, orbit.pitch + (e.clientY - orbit.ly) * s));
    orbit.lx = e.clientX;
    orbit.ly = e.clientY;
  }
});
function release(e) {
  if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; ui.stick.hidden = true; }
  if (e.pointerId === orbit.id) orbit.id = null;
}
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);
canvas.addEventListener("wheel", (e) => { e.preventDefault(); orbit.dist = Math.min(18, Math.max(5, orbit.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
ui.jump.addEventListener("pointerdown", (e) => { e.preventDefault(); wake(); jump(); });
ui.wave.addEventListener("pointerdown", (e) => { e.preventDefault(); wake(); wave(); });

/* ---------- you ---------- */

const me = { avatar: null, vel: new THREE.Vector3(), waved: -1 };
const myId = () => (room ? room.me : "you");
const turn = (from, to, k) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return Math.atan2(Math.sin(from + d * k), Math.cos(from + d * k)); };

function jump() {
  if (me.avatar && me.avatar.group.position.y <= 0.001) me.vel.y = JUMP;
}
function wave() {
  if (!me.avatar || clock - me.waved < 1) return;
  me.waved = clock;
  emote(myId(), "wave");
  if (room) room.send("emote", "wave");
}
function moveMe(dt) {
  const a = me.avatar;
  if (!a) return;
  let ix = stick.x, iy = -stick.y;
  if (keys.has("KeyW") || keys.has("ArrowUp")) iy += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
  const len = Math.hypot(ix, iy);
  if (len > 1) { ix /= len; iy /= len; }
  if (len > 0.1) ui.hint.style.opacity = "0";
  /* along the ground, as the camera looks: its forward is (-sin yaw, -cos yaw), its right (cos yaw, -sin yaw) */
  const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw), k = 1 - Math.exp(-12 * dt);
  me.vel.x += ((ix * c - iy * s) * SPEED - me.vel.x) * k;
  me.vel.z += ((-ix * s - iy * c) * SPEED - me.vel.z) * k;
  me.vel.y -= GRAVITY * dt;
  const p = a.group.position;
  p.addScaledVector(me.vel, dt);
  if (p.y < 0) { p.y = 0; me.vel.y = 0; }
  const r = Math.hypot(p.x, p.z), edge = ARENA - 0.5;
  if (r > edge) { p.x *= edge / r; p.z *= edge / r; }
  if (Math.hypot(me.vel.x, me.vel.z) > 0.5) a.group.rotation.y = turn(a.group.rotation.y, Math.atan2(me.vel.x, me.vel.z), 1 - Math.exp(-14 * dt));
}

const look = new THREE.Vector3(0, 1.3, 0), aim = new THREE.Vector3();
function follow(dt) {
  const p = me.avatar ? me.avatar.group.position : aim.set(0, 0, 0);
  look.lerp(aim.set(p.x, 1.3 + p.y * 0.5, p.z), 1 - Math.exp(-10 * dt));
  const cp = Math.cos(orbit.pitch);
  camera.position.set(look.x + Math.sin(orbit.yaw) * cp * orbit.dist, look.y + Math.sin(orbit.pitch) * orbit.dist, look.z + Math.cos(orbit.yaw) * cp * orbit.dist);
  camera.lookAt(look);
}

/* ---------- the room ---------- */

let room = null, sync = null, alone = "";
const others = new Map();   // id: avatar, for everyone else

function say(text) { ui.status.textContent = text; }
function people() {
  if (!room) return;
  const n = room.players.length;
  const where = room.code ? ` · room ${room.code}` : "";
  const coinsOff = room.scripted ? "" : " · no room.js, so no coins";
  say(n > 1 ? `${n} players here${where}${coinsOff}` : `${alone}${where}${coinsOff}`);
}
function setScores(scores) {
  const rows = Object.entries(scores || {}).map(([id, s]) => ({ id, handle: s.handle, score: s.score })).sort((a, b) => b.score - a.score || a.handle.localeCompare(b.handle)).slice(0, 8);
  ui.board.hidden = rows.length === 0;
  const head = document.createElement("li");
  head.className = "head";
  head.textContent = `First to ${room.get("goal") || 15}`;
  ui.board.replaceChildren(head, ...rows.map((r) => {
    const li = document.createElement("li"), dot = document.createElement("span"), who = document.createElement("span"), n = document.createElement("b");
    li.className = r.id === room.me ? "me" : "";
    dot.className = "dot";
    dot.style.background = `#${colorOf(r.id).getHexString()}`;
    who.className = "who";
    who.textContent = r.id === room.me ? `${r.handle} (you)` : r.handle;
    n.textContent = String(r.score);
    li.append(dot, who, n);
    return li;
  }));
}
function avatarOf(id) {
  let a = others.get(id);
  if (!a) {
    a = makeAvatar(id, nameOf(room.players.find((p) => p.id === id)));
    others.set(id, a);
  }
  return a;
}
function drop(id) {
  const a = others.get(id);
  if (!a) return;
  scene.remove(a.group);
  forget(a.body);
  forget(a.label);
  others.delete(id);
}
function fade(id, away) {
  const a = others.get(id);
  if (!a) return;
  a.body.material.transparent = away;
  a.body.material.opacity = away ? 0.35 : 1;
  a.body.material.needsUpdate = true;
}

function enter(r) {
  room = r;
  alone = PlayerTwo.env === "local" ? "Alone here: open this page in a second tab" : "Alone here: others join as they come";
  me.avatar = makeAvatar(room.me, nameOf(room.players.find((p) => p.id === room.me)));
  /* somewhere near the middle, facing it, the camera behind */
  const a = Math.random() * Math.PI * 2, x = Math.cos(a) * 5, z = Math.sin(a) * 5;
  me.avatar.group.position.set(x, 0, z);
  me.avatar.group.rotation.y = Math.atan2(-x, -z);
  orbit.yaw = Math.atan2(x, z);

  /* your capsule out 20 times a second; everyone else's drawn where they were 100 ms ago, smoothly */
  sync = room.sync(me.avatar.group, { fields: ["position.x", "position.y", "position.z", "rotation.y"], rate: 20, delay: 100, angles: ["rotation.y"] });
  sync.on("join", (id) => { if (id !== room.me) sync.bind(id, avatarOf(id).group); });
  sync.on("leave", (id) => drop(id));
  /* room.js refused a move (too fast) or kept you inside the arena: your capsule is put back where it says */
  sync.on("fix", () => me.vel.set(0, 0, 0));

  room.on("join", (p) => { const o = others.get(p.id); if (o) relabel(o, nameOf(p)); people(); });
  room.on("leave", (p) => { drop(p.id); people(); });
  room.on("away", (p) => fade(p.id, true));
  room.on("back", (p) => fade(p.id, false));
  room.on("state", (key, value) => {
    if (key === "coins") setCoins(value);
    else if (key === "scores" || key === "goal") setScores(room.get("scores"));
  });
  /* what room.js says */
  room.on("message:coin", took);
  room.on("message:emoted", ({ id, kind }) => { if (id !== room.me) emote(id, kind); });
  room.on("message:win", ({ id, handle }) => { banner(id === room.me ? "You win!" : `${handle} wins!`, 3600); fanfare(); });
  room.on("message:round", () => banner("Go!", 900));

  /* the connection */
  room.on("reconnecting", () => say("Connection dropped: getting your seat back..."));
  room.on("reconnected", () => { setCoins(room.get("coins")); setScores(room.get("scores")); people(); });
  room.on("close", (why) => { sync = null; say(`Out of the room (${why}). Reload to play again.`); });

  setCoins(room.get("coins"));
  setScores(room.get("scores"));
  people();
}

async function start() {
  if (!window.PlayerTwo) return solo("Player Two's SDK didn't load: playing alone");
  let p2;
  try {
    p2 = await PlayerTwo.init();
  } catch (e) {
    return solo(e.code === "not-on-player-two" ? "Play it on Player Two, or on localhost, to play with others" : `Player Two: ${e.message}`);
  }
  p2.loading.done().catch(() => {});
  say("Finding a room...");
  try {
    enter(await p2.rooms.join({ mode: "arena", size: 16 }));
    p2.gameplay.start().catch(() => {});
  } catch (e) {
    solo(`No room just now (${e.code || e.message}): playing alone`);
  }
}
function solo(text) {
  say(text);
  if (!me.avatar) me.avatar = makeAvatar("you", "you");
}

/* ---------- every frame ---------- */

let clock = 0, last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  clock += dt;
  moveMe(dt);
  if (sync) sync.step();
  if (me.avatar) animate(me.avatar, dt);
  for (const a of others.values()) animate(a, dt);
  touchCoins();
  spinCoins(dt);
  runEffects(dt);
  follow(dt);
  renderer.render(scene, camera);
});
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
setTimeout(() => { ui.hint.style.opacity = "0"; }, 12000);

start();
