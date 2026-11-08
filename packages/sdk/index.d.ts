/**
 * Types for Player Two's game SDK, https://playertwo.lol/sdk/v1.js (its source: public/sdk/v1.js in Player Two's code;
 * keep these in step with its part 4, "the helpers the game uses", and part 4b, "rooms"). Docs: https://playertwo.lol/docs/sdk
 *
 *   import { init } from "playertwo-sdk";      // or the global PlayerTwo, from the script tag
 *   const p2 = await init();
 *   const room = await p2.rooms.join({ mode: "arena", size: 16 });
 *
 * The types of a room's own server script (room.js) are in "playertwo-sdk/room".
 */

/** Anything that goes through JSON: what messages, the room's state and saves carry. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Where the game is: on Player Two or in its app, on localhost (the stand-in), or anywhere else. */
export type Env = "p2" | "local" | "disabled";

/** Every refusal rejects with one of these. */
export interface P2Error extends Error {
  /** "not-on-player-two", "offline", "timeout", "unknown-trophy", "too-soon", "demo", "read-first", "version",
      "cooldown", "full", "empty", "too-big", "old-build", "not-yours", "signed-out", "session-ended", ... */
  code: string;
  /** The HTTP status behind it, or 0. */
  status: number;
  /** A save refused for its version: the version there now. */
  version?: number;
  [extra: string]: unknown;
}

/** The player, as your game knows them: `id` is theirs for your game only. */
export interface Player {
  id: string;
  handle: string;
  name: string;
  picture: string | null;
  creature: string;
  level: number;
}

export interface Game {
  slug: string;
  title: string;
}

/** The stand-in's own trophies, add-ons and params, on localhost (or wherever, with `force`). */
export interface LocalOptions {
  trophies?: { key: string; name?: string; how?: string; tier?: number; hidden?: boolean }[];
  addons?: { key: string; name?: string; about?: string; price?: number; owned?: boolean }[];
  params?: Record<string, string>;
  /** Use the stand-in wherever the game runs. */
  force?: boolean;
}

export interface InitOptions {
  /** Outside Player Two, fill the page with "Play this on Player Two" and stop. */
  required?: boolean;
  /** The Player Two app's local address (the app sets P2_BRIDGE itself). */
  bridge?: string;
  /** The stand-in's trophies, add-ons and params; true (or { force: true }) uses the stand-in wherever the game runs. */
  local?: true | LocalOptions;
  /** How long to wait for the player's page to answer, in ms (1500). */
  timeout?: number;
}

export interface Me {
  player: Player;
  game: Game;
  session: string;
  test: boolean;
  demo: boolean;
  /** "web": Player Two's player; "desktop": the app. */
  from: "web" | "desktop";
  params: Record<string, string> | null;
}

export interface Progress {
  into: number;
  need: number;
}

export interface Trophy {
  key: string;
  name: string;
  how: string;
  tier: number;
  xp: number;
  hidden: boolean;
  art: string;
  share: number;
  rarity: string;
  /** When the player earned it (ms), and which player to earn it they were (No. 1 is the first). */
  earned: { at: number; n: number | null; test?: boolean } | null;
}

export interface TrophyList {
  trophies: Trophy[];
  xp: number;
  level: number;
  progress?: Progress;
}

export interface Unlocked {
  trophy: Trophy;
  /** false if they had it already. */
  new: boolean;
  n: number | null;
  /** pending: XP that waits until your game counts toward levels. */
  xp: { gained: number; total: number; pending?: number };
  level: number;
  progress?: Progress;
  /** The completion trophy, earned with this one. */
  complete?: Trophy;
  test?: boolean;
}

export interface Addon {
  key: string;
  name: string;
  about: string;
  price: number;
  owned: boolean;
}

export interface StatsChange {
  stats: Record<string, number>;
  /** Trophies waiting on a stat, earned by this change. */
  unlocked: Unlocked[];
}

export interface Board {
  key: string;
  name: string;
  order: "high" | "low";
  format: string;
  [more: string]: unknown;
}

export interface Submitted {
  board: Board;
  value: number;
  /** Only a player's best is kept. */
  best: number;
  new: boolean;
  previous: number | null;
  rank: number | null;
  total: number | null;
}

export interface BoardRow {
  rank: number;
  value: number;
  at: number;
  player: { id: string; handle: string; name: string; picture: string | null };
  me?: boolean;
}

export interface BoardList {
  board: Board;
  rows: BoardRow[];
  total: number;
  me: { rank: number; value: number } | null;
}

export interface SaveSlot {
  slot: string;
  size: number;
  version: number;
  at: number;
}

export interface SaveList {
  slots: SaveSlot[];
  max: number;
  maxBytes: number;
}

/** A save read back, as bytes, text or JSON. */
export interface Save extends SaveSlot {
  /** base64 */
  data: string;
  bytes(): Uint8Array;
  text(): string;
  json<T = any>(): T;
}

export interface Trophies {
  list(): Promise<TrophyList>;
  /** The player sees the toast; your game doesn't have to. */
  unlock(key: string): Promise<Unlocked>;
}

export interface Addons {
  /** Each add-on on sale. */
  list(): Promise<Addon[]>;
  /** Whether the player has it (one taken off sale stays theirs). */
  has(key: string): Promise<boolean>;
}

/** What a game sells inside itself (p2.store; docs: /docs/sdk#store). */
export type ProductKind = "consumable" | "item" | "skin" | "mod" | "pack";

export interface Product {
  key: string;
  kind: ProductKind;
  name: string;
  about: string;
  /** In US dollars. */
  price: number;
  /** A consumable's: how many one purchase gives. */
  qty?: number;
  /** A pack's: the keys of the products it gives. */
  contents?: string[];
  owned: boolean;
  /** A consumable's: how many the player has. */
  count?: number;
}

/** What the player has of the game's products (a consumable: how many). */
export interface Holding { key: string; kind: ProductKind; count?: number; test?: boolean }

export type Bought =
  | {
      ok: true;
      product: { key: string; kind: string; n: number };
      /** A consumable's: how many the player has now. */
      count?: number;
      /** A JWT typed "p2-buy", RS256 with Player Two's keys (/.well-known/p2-keys.json), for your own server: an hour. */
      receipt: string;
      exp: number;
      /** A test purchase (the game's team, a tester): nothing was paid. */
      test: boolean;
    }
  | { ok: false; reason: "cancelled" };

/** A charge paid (p2.store.pay): what your server made, once. */
export type Paid =
  | {
      ok: true;
      /** `ref`: your own reference for it, as your server gave it. */
      charge: { id: string; name: string; ref: string | null };
      /** What was paid, in US dollars (0 for a test). */
      amount: number;
      /** A JWT typed "p2-buy" (kind "charge", key the charge's id), RS256 with Player Two's keys, for your own server: an hour. */
      receipt: string;
      exp: number;
      /** A test payment (the game's team, a tester): nothing was paid. */
      test: boolean;
    }
  | { ok: false; reason: "cancelled" };

export interface Store {
  /** Each product on sale, with what the player has of it. */
  list(): Promise<Product[]>;
  /** What the player has. */
  owned(): Promise<Holding[]>;
  /** Asks Player Two to sell one: its own step, outside the game's frame, where the player says yes. Rejects with code
      "no-store" where it can't (outside Player Two's player on the web), "busy" (its sheet is open already),
      "unknown-product", "owned" (a skin, item or mod they have), "no-game" (they don't have the game yet), "guest" or
      "offline". */
  buy(key: string): Promise<Bought>;
  /** Asks the player to pay a charge your server made (POST /api/v1/sdk/server/store/charges, your game's key): its
      name and price on Player Two's card, paid once; one paid already answers its receipt again. Rejects with code
      "unknown-charge", "expired" (30 minutes unpaid), "withdrawn" (your server cancelled it), "no-game", "busy",
      "no-store", "guest" or "offline". */
  pay(charge: string): Promise<Paid>;
}

export interface Stats {
  /** Every stat. */
  get(): Promise<{ stats: Record<string, number> }>;
  /** One stat's value (0 if it was never set). */
  get(key: string): Promise<number>;
  set(key: string, value: number): Promise<StatsChange>;
  /** By 1, or any whole number. */
  add(key: string, amount?: number): Promise<StatsChange>;
}

export interface Scores {
  submit(board: string, value: number): Promise<Submitted>;
  /** The top 10, or around the player, or their friends. */
  list(board: string, options?: { around?: "top" | "me"; friends?: boolean; limit?: number }): Promise<BoardList>;
}

export interface Saves {
  list(): Promise<SaveList>;
  get(slot: string): Promise<Save>;
  /** Text, an object (kept as JSON) or bytes, up to 1 MB; { version } to have it refused if another device saved since. */
  put(slot: string, data: string | Json | ArrayBuffer | ArrayBufferView, options?: { version?: number }): Promise<SaveSlot>;
  delete(slot: string): Promise<{ deleted: true; slot: string }>;
}

/* ---------- rooms ---------- */

/** Someone in a room. */
export interface RoomPlayer {
  /** The same as their p2.player.id. */
  id: string;
  handle: string;
  name: string;
  picture: string | null;
  face: string;
  level: number;
  kind: string;
  /** Their connection dropped; their seat is held for them (20 s). */
  away: boolean;
  /** Their rating in this room's mode (room.result in room.js; 1v1 and 3v3 rated apart), once they have one. */
  rating?: number;
  /** Their team, 1 to room.teams, in a room with teams. */
  team?: number;
}

export interface MatchOptions {
  /** A name you choose ("duel", "coop-hard"). */
  mode?: string;
  /** 1 to 64 players. */
  size?: number;
  /** How many teams (2 to 16), the size split evenly between them: each player's team is in room.players. */
  teams?: number;
}

export interface JoinOptions extends MatchOptions {
  /** A private room's six-letter code. */
  code?: string;
  /** The room you were in (room.id), to come back to it. */
  room?: string;
  resume?: string;
  /** A match by skill: rooms of players rated near you first (the game's own ratings in this mode: room.result in
      room.js). */
  skill?: boolean;
  /** A match for your whole party: every member who asks with together is seated in the same room, on one team (their
      seats held 30 s while they come), and players on their own fill the other teams. Rejects no-party, party-too-big. */
  together?: boolean;
  /** Keep the room as a replay, from its first player (a scripted room's code says so itself: room.record). */
  record?: boolean;
}

/** One of the game's public rooms open now (p2.rooms.live), to watch. */
export interface LiveRoom { id: string; mode: string; size: number; teams?: number; players: number; watchers: number; skill: number | null; closed: boolean }
/** One of the game's replays (p2.rooms.replays). */
export interface ReplayInfo { id: string; room: string; mode: string; size: number; players: { id: string; handle: string; name: string }[]; from: number; ms: number }
/** A replay's controls (room.replay, on a room from p2.rooms.replay). */
export interface ReplayControls {
  /** How long it is (ms), and when it began. */
  readonly duration: number;
  readonly from: number;
  /** How far into it now (ms). */
  time(): number;
  play(): void;
  pause(): void;
  /** How fast it plays, 0.1 to 8 (1 when none is said); says what it is. */
  speed(x?: number): number;
  /** To a moment of it (ms): the room as it was then (read room.players again). */
  seek(ms: number): void;
  on(type: "end", fn: () => void): () => void;
  on(type: "seek", fn: (ms: number) => void): () => void;
}

export interface Rooms {
  /** A match ({ mode, size }: the fullest open room of that mode and size, one near the player first, or a new one), a
      room by its code ({ code }), or the room you were in ({ room, resume }). Resolves once you are in. */
  join(options?: JoinOptions): Promise<Room>;
  /** A new private room; friends join it by room.code. */
  create(options?: MatchOptions): Promise<Room>;
  /** Your party's own room, with only its members. */
  party(options?: MatchOptions): Promise<Room>;
  /** A world the game keeps for good ("main" when unnamed), or an area of it: one room each, never closed, its shared
      state (and a scripted world's room.data and room.store) kept while no one is in it. It plays the live build: a page
      on an older one hears "close" with "update" (reload it). */
  world(name?: string, options?: { area?: string }): Promise<Room>;
  /** Watch a room (its id, from live() or a friend): you hear and draw everything its players do, with no seat, and can
      say nothing (room.watching). */
  watch(options: { room: string }): Promise<Room>;
  /** The game's public rooms open now, fullest first. */
  live(options?: { mode?: string }): Promise<LiveRoom[]>;
  /** The game's replays, newest first (kept 200 a game). */
  replays(options?: { limit?: number }): Promise<ReplayInfo[]>;
  /** A replay, as a room that plays itself (room.replay): draw it with room.sync, room.objects and room.on. */
  replay(id: string): Promise<Room>;
  /** A bad connection, on purpose, to try your game on: this page's rooms from now on (on localhost too), until
      simulate(null). The page's address can ask for one too: ?p2-net=150,30,0.02 (lag, jitter, loss). Says what it is
      now. */
  simulate(options: NetSimulation | null): NetSimulation | null;
}

export interface NetSimulation {
  /** ms more there and back (half each way). */
  lag?: number;
  /** ms of give or take, each way. */
  jitter?: number;
  /** 0 to 1 of what is sent lost: held up on a socket as TCP holds it (a retransmit's wait, with everything after it),
      gone on the fast lane. */
  loss?: number;
}

/** Voice chat in a room: each player's microphone to everyone else in voice, through Player Two's servers. */
export interface Voice {
  /** Who is in voice: their ids. */
  readonly who: readonly string[];
  /** Your microphone to everyone else in voice, and theirs to you (the browser asks for the microphone first):
      resolves once you're in. Fails with "no-mic" (not allowed), "voice-full" (24 in voice already) or "no-voice". */
  join(options?: {
    muted?: boolean;
    /** a microphone your page has already, sent instead of asking the browser for one (stopped when you leave) */
    mic?: MediaStream;
  }): Promise<void>;
  /** Out of voice: your microphone let go, and no one heard. */
  leave(): void;
  /** Your microphone off (true) or on (false), or the other way: says whether it is off. */
  mute(off?: boolean): boolean;
  isMuted(): boolean;
  /** How loud a player is to you, 0 (not at all) to 1; this page only. */
  volume(id: string, volume: number): void;
  /** Whether a player (or you) is speaking now. */
  speaking(id: string): boolean;
}

export interface SendOptions {
  /** One player's id, or a list; everyone else in the room when left out. */
  to?: string | string[];
  /** The fast lane: lossy, for updates that the next one replaces (where a thing is, not what happened). Where it
      can't go player to player (a scripted room, a room over 16), it goes by the room's two sockets in turn, and an
      older one that arrives after a newer one of its type is dropped. */
  fast?: boolean;
}

/** A sync's values: each field's number, by its path ("position.x"). */
export type SyncValues = Record<string, number>;

export interface SyncOptions {
  /** The numbers to send, as paths on the object ("position.x", "rotation.y"); for a THREE.Object3D, position x, y, z
      and rotation.y when left out, otherwise ["x", "y"]. */
  fields?: string[];
  /** Sends a second (30; 15 in a match of more than 16 players). */
  rate?: number;
  /** How far behind (ms) bound objects are drawn, so there are updates to move between: "auto" (the default) is each
      player's own, as late as their updates come and the time between two; a number fixes it for everyone. */
  delay?: number | "auto";
  /** How far this page sees, in the units of the fields named x and z (or y): in a big room (an area of a world)
      players within it move every tick and those further once a second. 0: no limit. */
  near?: number;
  /** Fields that are angles in radians, which turn the short way round. */
  angles?: string[];
  /** A jump longer than this between two updates is a teleport, not a glide (0: never). */
  snap?: number;
  /** When a scripted room's code corrects you: "replay" (the default) puts you right as of the move it corrected and
      plays your moves since on top, as Unreal does, so only how far off you were shows; "snap" puts you where the room
      says (losing your movement since). */
  fix?: "replay" | "snap";
}

export interface ObjectsOptions {
  /** A value's name to a path on a bound object ({ x: "position.x", ry: "rotation.y" }). On a three.js object (one
      with a position) x, y, z, qx to qw (a physics body's quaternion) and rx to rz go to its position, quaternion and
      rotation by themselves; on anything else the name itself. */
  map?: Record<string, string>;
  /** Names that are angles in radians (by default ry, rx, rz, yaw, pitch, roll, angle, heading and rotation.*). */
  angles?: string[];
  /** How far behind (ms) objects are drawn: "auto" (each its own, as late as its updates come), or a number. */
  delay?: number | "auto";
  /** A jump longer than this between two updates is a teleport, not a glide (0: never). */
  snap?: number;
}

/** What a scripted room's code moves (room.objects), drawn smoothly as players are. */
export interface RoomObjects {
  /** The code made one (its values by name): make yours and bind() it. */
  on(type: "add", fn: (key: string, values: Record<string, number>) => void): () => void;
  /** The code ended one. */
  on(type: "remove", fn: (key: string) => void): () => void;
  /** Move `target` to where the object `key` is, on every step() (each value to its path: options.map). */
  bind(key: string, target: object): void;
  /** Once a frame: moves every bound object. */
  step(): void;
  keys(): string[];
  /** An object's smoothed values now, by name, or null. */
  values(key: string): Record<string, number> | null;
  /** How long ago (ms) an object is drawn now. */
  delay(key: string): number | null;
  /** The room's time an object is drawn at now (room.past(key, at) in room.js). */
  seen(key: string): number;
  stop(): void;
}

export interface InputsOptions<S, I> {
  /** Your player's state to start from. */
  state: S;
  /** This tick's input (what the player pressed, where they aim): anything JSON carries, small. */
  input(): I;
  /** Your game's own step, the one your room.js runs on the same input: change `state` (or return a new one). */
  step(state: S, input: I | null, dt: number): S | void;
  /** Ticks a second: your room.js's tickRate (60 when left out). */
  rate?: number;
  /** ms to ease a correction off over in what view() draws (0: none). */
  smooth?: number;
}
/** Your player in an input-run room (room.inputs). */
export interface Inputs<S> {
  /** Each frame: runs the ticks owed since the last (input read, sent, stepped). */
  update(): void;
  /** Your player's state as this page has run it, the newest tick. */
  readonly state: S;
  /** What to draw this frame: between the last two ticks, a correction eased off. */
  view(): S;
  /** { seq, acked, pending, waiting (the room's queue for you, lately at least), rewinds, pace }. */
  stats(): { seq: number; acked: number; pending: number; waiting: number | null; rewinds: number; pace: number };
  /** The room's code had your player elsewhere after input `at`: run again from there with the `replayed` since. */
  on(type: "fix", fn: (state: S, info: { at: number; replayed: number }) => void): () => void;
  stop(): void;
}

/** One object of yours sent to the room, and everyone else's moved smoothly (room.sync). */
export interface Sync {
  /** A player's first values arrived (in the order of `fields`): bind something to them. */
  on(type: "join", fn: (id: string, values: number[]) => void): () => void;
  /** They left, or stopped syncing. */
  on(type: "leave", fn: (id: string) => void): () => void;
  /** A scripted room's code refused or corrected your move (onSync), or moved you (room.correct): your object was put
      right, as of your move at `at`, by `by` (each field's change, your moves since on top; null when it was put
      where the room says). `values`: where it is now. */
  on(type: "fix", fn: (values: number[], info: { at: number | null; by: number[] | null }) => void): () => void;
  /** Move `target`'s fields to where player `id` was `delay` ms ago, on every step(). */
  bind(id: string, target: object): void;
  /** Once a frame: sends yours at `rate`, and moves every bound object. */
  step(): void;
  /** A player's smoothed values now (in the order of `fields`), or null before their first update. */
  values(id: string): number[] | null;
  /** How long ago (ms) a player is drawn now, or null before their first update. */
  delay(id: string): number | null;
  /** The room's time a player is drawn at now: send it with a shot, and room.js can look back to then with
      room.past(id, at) to judge the hit as this player saw it. */
  seen(id: string): number;
  /** Stop sending and moving. */
  stop(): void;
}

export interface RoomStats {
  /** There and back to the room (ms), measured every 2 s; null before the first. */
  ping: number | null;
  /** How much the ping varies (ms). */
  jitter: number;
  /** How fast messages go: by the fast lane, the room's socket, or other tabs on localhost. */
  lane: "fast" | "socket" | "local";
  /** Bytes a second, sent and heard. */
  up: number;
  down: number;
}

export interface Room {
  /** The room's name (to come back to it with). */
  readonly id: string;
  /** A private room's code, or null. */
  readonly code: string | null;
  readonly mode: string;
  readonly size: number;
  /** How many teams it has (1: none); each player's team is in room.players. */
  readonly teams: number;
  /** Your id in the room (the same as p2.player.id). */
  readonly me: string;
  /** The host's id: whoever has been here longest. */
  readonly host: string;
  /** Who is here, you too. */
  readonly players: RoomPlayer[];
  /** The shared state, key to value. */
  readonly state: Record<string, any>;
  /** Whose each key is (the first writer's; a leaver's become the host's). */
  readonly owners: Record<string, string | null>;
  /** The build has a room.js, running on Player Two's servers: only it writes the shared state. */
  readonly scripted: boolean;
  /** Whether it is a world, kept for good (p2.rooms.world). */
  readonly world: boolean;
  /** Whether you're watching it (p2.rooms.watch, or a replay): you hear everything and can say nothing. */
  readonly watching: boolean;
  /** A replay's controls (a room from p2.rooms.replay). */
  readonly replay?: ReplayControls;
  /** Voice chat. */
  readonly voice: Voice;

  /** Send `data` as a message of `type` to everyone else, or to `to`. In a scripted room, room.js hears it (onMessage). */
  send(type: string, data?: Json, options?: SendOptions): void;
  /** A key of the shared state (null takes it away): set here at once, refused ("error", not-yours) if it isn't yours. */
  set(key: string, value: Json | undefined): void;
  get<T = any>(key: string): T | undefined;
  /** Whether you are the host. */
  isHost(): boolean;
  /** There and back, in ms (it also sets room.now()). Rejected ("lost") when the line drops before the answer, or after
      10 s with none ("timeout"): a game pinging in a loop goes on after a reconnect. */
  ping(): Promise<number>;
  /** How the connection is now. */
  stats(): RoomStats;
  /** The room's clock, the same for every player in it (ms). */
  now(): number;
  /** An input-run room (its room.js runs everyone's inputs in onTick): your inputs sent a tick each and your own player
      run on them at once by the same step as the code's, put right ("fix") when the code's state says otherwise. */
  inputs<S = any, I = any>(options: InputsOptions<S, I>): Inputs<S>;
  /** Leave for good (your seat goes to someone else). */
  leave(): void;
  /** Send `target`'s fields `rate` times a second on the fast lane, and move bound objects to where their players were. */
  sync(target: object, options: SyncOptions): Sync;
  /** A scripted room's objects (room.objects in room.js: what its code moves), drawn smoothly. */
  objects(options?: ObjectsOptions): RoomObjects;
  /** Whether the room's sockets are held by gates (a world's area, a match of over 16 seats). */
  readonly gated: boolean;

  on(type: "join" | "away" | "back", fn: (player: RoomPlayer) => void): () => void;
  /** why: "left", "dropped", "kicked", ... */
  on(type: "leave", fn: (player: RoomPlayer | { id: string }, why: string) => void): () => void;
  on(type: "host", fn: (id: string) => void): () => void;
  /** The room's code moved a player to another team (room.team in room.js). */
  on(type: "team", fn: (id: string, team: number) => void): () => void;
  /** A key changed (value null: taken away); by: who wrote it. */
  on(type: "state", fn: (key: string, value: any, by: string | null) => void): () => void;
  /** `from` is the sending player's id, or null for the room's own code (a scripted room's room.js). */
  on(type: "message", fn: (type: string, data: any, from: string | null) => void): () => void;
  on(type: `message:${string}`, fn: (data: any, from: string | null) => void): () => void;
  on(type: "reconnecting" | "reconnected", fn: () => void): () => void;
  /** A scripted room opened again between far-apart players (room.between() in room.js), after "reconnected": its new id. */
  on(type: "moved", fn: (id: string) => void): () => void;
  /** Someone came into voice (true) or left it. */
  on(type: "voice", fn: (id: string, inVoice: boolean) => void): () => void;
  /** Someone in voice (or you) started speaking (true) or stopped. */
  on(type: "speaking", fn: (id: string, speaking: boolean) => void): () => void;
  /** You're out: "left", "closed", "lost", "replaced", "stopped", "time", "empty", ... */
  on(type: "close", fn: (why: string) => void): () => void;
  on(type: "error", fn: (error: P2Error) => void): () => void;
}

/* ---------- travel and avatars (docs: /docs/sdk/travel) ---------- */

/** A pixel of a critter: x and y from the top left of its 18 by 18 box, the colour as CSS (#rrggbb or hsl()). */
export type Pixel = [x: number, y: number, colour: string];

/** Who the player is, to dress your game's character with. */
export interface Avatar {
  /** The same as p2.player.id. */
  id: string;
  handle: string;
  name: string;
  level: number;
  picture: string | null;
  critter: {
    /** The name it is drawn from: the same name, the same critter, everywhere on Player Two. */
    face: string;
    /** Its box: 18 pixels a side. */
    size: number;
    /** The colour of the tile it stands on in Player Two's own pages. */
    tile: string;
    /** Every pixel of it, eyes open. */
    pixels: Pixel[];
    /** The same critter as a 3D model (.glb), standing on the origin and facing +Z: anyone may load it. */
    model: string;
  };
  /** What they have on from the Plaza shop (a hat, a trail, a skin): each with its picture, and a 3D model when it has one
      (none yet). */
  worn: { key: string; name: string; slot: string; model: string | null; picture: string | null }[];
}

/** One of the player's things from Player Two's shop in the Plaza (p2.items.list). */
export interface Item {
  key: string;
  name: string;
  kind: "skin" | "avatar" | "wear" | "emote" | "effect";
  tier: "common" | "rare" | "epic" | "legendary" | "mythic" | "divine";
  /** Where it goes: head, face, neck or back for a wearable; skin, avatar or effect; none for an emote. */
  slot: string | null;
  /** Whether the player has it on. */
  worn: boolean;
  /** A Divine item's number, of the 77 made. */
  number: number | null;
  /** An SVG of it; none for an emote or an effect. */
  picture: string | null;
}

/** A door for your own menu (p2.travel.links). */
export interface Door {
  slug: string;
  title: string;
  tagline: string;
  /** Its key art (square), or its vertical poster. */
  art: string;
  /** Players in it now. */
  players: number;
  /** Up to five of the player's friends in it now. */
  friends: { handle: string; name: string }[];
  /** Why it is here: the party's leader brought the party to it, friends are in it, the player played it lately, or
      it is busy. */
  why: "party" | "friends" | "recent" | "popular";
  free: boolean;
  /** In the player's library: a paid game they don't own opens with its demo, or Buy. */
  owned: boolean;
}

/** Travel to other games on Player Two, with the player's party. In Player Two's player on the web; elsewhere each
    rejects with code "no-travel". */
export interface Travel {
  /** To another game, by its address (playertwo.lol/game/<slug>): it is given p2.params (yours, then `from`, this
      game's address, and `place`). Resolves as the player goes; this page is closed after. */
  to(slug: string, options?: { params?: Record<string, string>; place?: string }): Promise<{ to: { slug: string; title: string }; params: Record<string, string> }>;
  /** Back to the Plaza, where every game on Player Two has its screen. */
  home(): Promise<{ to: { slug: null; title: string; url: string } }>;
  /** The doors to show in your own menu: where the party is, the games friends are in, the player's recent ones, the
      busiest (up to 12). */
  links(): Promise<{ home: { title: string; url: string }; links: Door[] }>;
}

/* ---------- the SDK ---------- */

/** What PlayerTwo.init() answers: who is playing, and every call. */
export interface P2 {
  env: Env;
  player: Player | null;
  game: Game | null;
  /** True while its developer (or an admin) plays. */
  test: boolean;
  /** True in a demo: demos earn no trophies. */
  demo: boolean;
  /** The invite params the player came with (a join link, or a friend's Join), or null. */
  params: Record<string, string> | null;
  /** Any call by its name (the helpers are these). */
  call<T = unknown>(method: string, args?: unknown[]): Promise<T>;
  me(): Promise<Me>;
  /** Who is playing, for your own servers: a JWT signed by Player Two (RS256, typed "p2-id"), ten minutes. */
  identity(): Promise<string>;
  /** A link to your game on Player Two that opens it with these params (up to 16 strings, 512 bytes). */
  invite(params?: Record<string, string>): Promise<string>;
  trophies: Trophies;
  addons: Addons;
  /** What the game sells inside itself: consumables, items and skins, mods, packs made in its studio, or charges its
      own server makes at its own prices. */
  store: Store;
  stats: Stats;
  scores: Scores;
  saves: Saves;
  /** The line friends see, and with { join } what they join the player with. */
  presence: { set(status: string | null, options?: { join?: Record<string, string> }): Promise<unknown> };
  loading: { done(): Promise<unknown> };
  gameplay: { start(): Promise<unknown>; stop(): Promise<unknown> };
  /** Multiplayer with no server of your own. */
  rooms: Rooms;
  /** Who the player is, to dress your game's character with: their critter as pixels and as a 3D model, and what they
      wear. */
  avatar(): Promise<Avatar>;
  /** What the player has from Player Two's shop in the Plaza (avatars, skins, wearables, emotes, effects), and what
      they have on: a game can dress its own character in them. */
  items: { list(): Promise<Item[]> };
  /** Travel to other games on Player Two, with the player's party. */
  travel: Travel;
  /** Whether a small live picture of the game goes to the Plaza's screens while it is played here (Player Two does
      it; the player can stop it). */
  onAir: boolean;
  /** Player Two's own layer over the game opened (true) or closed (false). */
  on(type: "overlay", fn: (open: boolean) => void): () => void;
  /** The player is about to close the game: what you keep should go now (a promise is waited for). */
  on(type: "flush", fn: (closing: true) => void | Promise<unknown>): () => void;
}

/** window.PlayerTwo. */
export interface PlayerTwoGlobal {
  readonly v: 1;
  /** Certain once init has settled. */
  env: Env;
  /** Finds Player Two once: every call answers the same promise, and the first call's options are the ones used. */
  init(options?: InitOptions): Promise<P2>;
  /** Settles once init has been called and Player Two found, or not. */
  readonly ready: Promise<P2>;
}

declare global {
  /** Player Two's SDK, from https://playertwo.lol/sdk/v1.js (on Player Two, already in the page). */
  var PlayerTwo: PlayerTwoGlobal;
}

/** Where the SDK is loaded from when the page doesn't have it. */
export const SDK_URL: string;

/** window.PlayerTwo, loading the script from `src` (SDK_URL) first if the page doesn't have it. */
export function load(src?: string): Promise<PlayerTwoGlobal>;

/** PlayerTwo.init(options), loading the SDK first if the page doesn't have it. */
export function init(options?: InitOptions): Promise<P2>;

declare const sdk: { init: typeof init; load: typeof load; SDK_URL: string };
export default sdk;
