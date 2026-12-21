/**
 * Types for a room's own server script: room.js at the root of a build pushed to PlayerTwo, run on PlayerTwo's
 * servers, one copy for each room (on localhost, the SDK's stand-in runs it in the first tab). It is an ES module that
 * exports the hooks it needs; in a room with a room.js only the script writes the shared state.
 *
 * Plain JavaScript, no build step (room.js is pushed as it is):
 *
 *   // @ts-check
 *   /** @param {import("playertwo-sdk/room").Room} room @param {import("playertwo-sdk/room").Player} player *\/
 *   export function onJoin(room, player) { room.state.set("hello", player.handle); }
 *
 * Or bundled into one file (TypeScript, say), with every hook typed at once:
 *
 *   import { defineRoom } from "playertwo-sdk/room";
 *   export const { tickRate, onCreate, onJoin, onLeave, onMessage, onSync, onTick } = defineRoom<{ coins: number }>({
 *     tickRate: 20,
 *     onCreate(room) { room.data.coins = 8; },
 *     onSync(room, player, values) { return Math.abs(values["position.x"]) < 18 ? values : false; },
 *   });
 */
/* (the same as index.d.ts's, kept here so a server script doesn't take in the browser's global PlayerTwo) */
/** Anything that goes through JSON: what messages and the room's state carry. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
/** A sync's values: each field's number, by its path ("position.x"). */
export type SyncValues = Record<string, number>;

/** Someone in the room, as room.js sees them. */
export interface Player {
  id: string;
  handle: string;
  name: string;
  level: number;
  /** What the game kept of them with room.save (in any of its rooms, any time before), or null. From r33, read again
      each time they take a seat (a page back, a second page), so a save another room made meanwhile is in it. */
  saved: Json | null;
  /** (r33) The rev of what is kept of them: one more at every save from any room (0 for nothing kept yet). Give it
      back as room.save(id, data, { rev }) to keep a save only while no other room saved them since. null while
      PlayerTwo's records keep no rev yet: then saves go unchecked, and a save with a number for a rev throws. */
  savedRev: number | null;
  /** Their rating in this room's mode (room.result moves it; 1v1 and 3v3 apart; a new mode starts from their game
      rating, or 1500). */
  rating?: number;
  /** Their team, 1 to room.teams, in a room with teams. */
  team?: number;
  /** Their way to the room and back, in ms, as the room measures it every 2 s (each round trip moving it a quarter of
      the way; from an older page, what it says of itself every 10 s); null until known, within a second of joining. */
  ping: number | null;
  /** How much their round trip varies, in ms (null until known). */
  jitter: number | null;
  /** (r29) What they own of the game's store, read from PlayerTwo as they take their seat in a room of a game that
      sells, and again when they buy in the room (onOwned); null when the game sells nothing or it couldn't be read. */
  owned: Owned | null;
  /** (r31) One of the room's bots (a page's rooms.join({ bots: { after } })): kind "bot", an id "bot-1", a name and a
      creature of its own, the players' mean level and rating. Your code moves it (room.move); it sends nothing. */
  bot?: true;
  /** (r31) In onJoin: the id of the bot whose seat this player took (its onLeave came just before, why "replaced"),
      so you can hand them its place. */
  took?: string;
}

/** What a player owns of the game's store (r29): the keys of the products they own (a consumable while they have
    some), a consumable's count by key, and the refs of the charges they paid. */
export interface Owned { products: string[]; counts: Record<string, number>; refs: string[] }

/** What room.js is handed: the room it runs for. `D` is what you keep in room.data. */
/** A physics body room.objects.set takes as it is: Rapier's (translation() and rotation()), or one with a position and
    a quaternion. */
export type PhysicsBody =
  | { translation(): { x: number; y: number; z?: number }; rotation(): { x: number; y: number; z: number; w: number } | number }
  | { position: { x: number; y: number; z?: number }; quaternion: { x: number; y: number; z: number; w: number } };

export interface Room<D extends object = Record<string, any>> {
  /** The room's id, as its pages have it (room.id). Your build's rooms that run on one machine share your module's
      own variables: keep what is one room's in room.data, or by this. */
  readonly id: string;
  /** Who is here. */
  readonly players: readonly Player[];
  /** (r29) What a player owns of the game's store (player.owned), or null. */
  owned(id: string): Owned | null;
  /** (r29) Whether a player owns a product (by its key) or paid a charge with that ref: refuse a look they don't own. */
  owns(id: string, keyOrRef: string): boolean;
  /** One of them, or null. */
  player(id: string): Player | null;
  /** A message to every page in the room, or to `to` (an id, or a list). Pages hear it with room.on("message:<type>"). */
  send(type: string, data?: Json, options?: { to?: string | string[] }): void;
  /** The shared state every page reads (room.get, "state"); only room.js writes it. null takes a key away. */
  readonly state: {
    get<T = any>(key: string): T | undefined;
    set(key: string, value: Json | undefined): void;
  };
  /** Take a player out of the room (a bot too). */
  kick(id: string, why?: string): void;
  /** (r31) Move one of the room's bots, as a page's room.sync moves its player: by the field names the players' pages
      use (those it doesn't name stay as they were), or a list in their order. Every page draws it as a player.
      Throws for a player who isn't a bot; false when it came by name and no page has said its fields yet. */
  move(id: string, values: SyncValues | number[]): boolean;
  /** (r31) The room's empty seats (each team's in turn) given to bots now, n at most: each joins (onJoin, player.bot).
      Bots come once: a seat a player leaves later stays empty unless you fill again. */
  fill(n?: number): void;
  /** Where a player (or an object, by its key) was at the room's time `at` (from the last second), by field name: with
      the time a shot was seen at (the page's sync.seen(id) or objects.seen(key)), judge the hit as the shooter saw it.
      null: nothing of it. */
  past(id: string, at?: number): SyncValues | number[] | null;
  /** Put a player somewhere yourself (knocked back, pulled, teleported), by field name (or a list): as of their last
      move the room took, so their page plays its moves since on top (they feel the push, not a jump back) and everyone
      else sees them there at once. False before their first move. */
  correct(id: string, values: SyncValues | number[]): boolean;
  /** In an input-run room: the player's state after this step (onTick), sent to their page about 30 times a second
      with the number of their last input it ran; their page runs its inputs again from it when it had them elsewhere. */
  confirm(id: string, state: Json): void;
  /** A match's outcome, best first (each place an id, or a list of those level), or ids by score: every player's rating
      moves by it (Elo, every two compared), as player.rating, and players are matched by it ({ skill: true }). Bots
      are left out (r31): the players between them keep their order. Only a matched room is rated (r32: room.made
      "match"): in a room made by rooms.create or rooms.party it moves no rating, and the studio is told once. */
  result(places: (string | string[])[] | Record<string, number>): void;
  /** Closed to matching while a match is under way (false: a seat by the room's id is refused too, not-open), and open
      again so its empty places are filled (true). */
  open(on?: boolean): void;
  /** How many teams the room has (1: none). */
  readonly teams: number;
  /** How the room was made (rooms r32): "match" (the lobby matched its players: rooms.join, a party's match together),
      "create" (rooms.create: a code's room, which seats whoever has the code), "party" (rooms.party: a party's own
      room) or "world". Only a "match" is rated by result(); give trusted scores and ranked trophies by it. */
  readonly made: "match" | "create" | "party" | "world";
  /** The mode the room was opened with, as the page asked for it ("party" for a party's own room, "world" for a world). */
  readonly mode: string;
  /** Its seats, as it was opened with them (a party's own room: at least 8). */
  readonly size: number;
  /** Move a player to a team (1 to room.teams): every page hears "team". False when there is no such player or team. */
  team(id: string, team: number): boolean;
  /** A trusted score for a player on one of the game's leaderboards (kept if it is their best), as the game's own server
      sends it: the way onto a board only its server may send to. Errors show in the studio. False for a bot (r31). */
  score(id: string, board: string, value: number): boolean;
  /** One of the game's trophies for a player, as its own server gives it (server-only ones too). False for a bot. */
  trophy(id: string, key: string): boolean;
  /** Keep the room as a replay from now (true), until record(false) or the room closes (up to 30 minutes). */
  record(on?: boolean): void;
  /** What your code moves (enemies, projectiles, a platform), drawn smoothly on every page (room.objects() there):
      up to 1000 a room, their values numbers by name (up to 32 names). In a big room each page gets those near it
      every tick and the rest once a second. They live with your code: set them again in onStart after a restart. */
  readonly objects: {
    /** Make it, or move it: the values given change, the others stay. A physics body as it is (Rapier's, or anything
        with a position and a quaternion: cannon-es, three.js) sets x, y, z and qx, qy, qz, qw (Rapier 2D: x, y and
        angle). Set again unchanged (a body asleep), it is sent once more, then not until it moves. */
    set(key: string, values: Record<string, number> | PhysicsBody): void;
    get(key: string): Record<string, number> | undefined;
    delete(key: string): void;
    keys(): string[];
  };
  /** Close the room: every page hears "close" with `why`. */
  close(why?: string): void;
  /** Open the room again between its players when they are far apart (where your code decides hits, the one nearest
      the room has the edge): in the region nearest the furthest of them, every page moved there by itself
      ("reconnecting", "reconnected", "moved"). Your code starts again there as after a restart, with room.data and the
      shared state (onCreate doesn't run again; what lives only in your module's own variables doesn't come along).
      Players near each other stay where they are; once a minute at most. Call it as a match starts, say. With one
      player in the room (rooms from r30), it moves toward them when the room is far from them (by itself a room moves
      only between two or more: call it at a moment a reconnect doesn't hurt, between points or in a menu). It waits
      until every player has a measured round trip, and the room it opens goes back where it was, once, when the
      furthest player isn't at least 10 ms faster there (then it doesn't move by itself again). It picks only wnam,
      enam, weur, apac and oc by itself. `{ region }` names one instead, not checked or undone. */
  between(options?: { region?: "wnam" | "enam" | "sam" | "weur" | "apac" | "oc" | "me" }): void;
  /** Where the room is: `colo`, the Cloudflare data centre it runs in ("FRA", "SIN"; null for its first moment),
      `region`, the one it was opened in (null: near its first player), and `moved`, its last move (where it came
      from, when, the worst round trip there in ms, and whether it was a move back). */
  readonly where: { colo: string | null; region: string | null; moved: { from: string | null; at: number; before: number | null; back: boolean } | null } | null;
  /** Yours to keep things in, for as long as the room is open (a world's: for good). */
  data: D;
  /** The room's own key-value store, read and written at once, for what doesn't fit in data (a world's map, its
      chests); a world's is kept for good, through every new build. Values are anything JSON. */
  readonly store: {
    get<T = any>(key: string): T | undefined;
    set(key: string, value: Json | undefined): void;
    delete(key: string): void;
    /** Its keys starting with `prefix`, in order (up to `limit`, 1000). */
    keys(prefix?: string, limit?: number): string[];
  };
  /** Keep what the game knows of a player on PlayerTwo's servers, for good (up to 64 KB): their player.saved in any
      of the game's rooms and worlds from then on. null forgets it. False for a bot, which keeps nothing (r31).
      (r33) `{ rev }`, the player's savedRev as you last had it: kept only if no other room saved them since. False at
      once when it isn't their savedRev here; else a save another room made first refuses it on PlayerTwo's servers,
      player.saved and player.savedRev become what is kept, and onStale says so. Without a rev, the last save wins. */
  save(id: string, data: Json | null, options?: { rev?: number | null }): boolean;
  /** (r33) Whether either of two players here blocked the other on PlayerTwo: keep their chat apart. Never says which
      of them did; false for a bot, for one not in the room, and for a player and themselves. Changes at once when one
      of them blocks the other, or stops. */
  blocked(a: string, b: string): boolean;
  /** (r33) Reports a player (one this room has had) to PlayerTwo's moderators: `reason` (up to 40 characters kept),
      `text`, what they said (up to 500), and `by`, the player in the room reporting them (none: your room code reports
      them itself). False for a bot, a `by` who isn't here, and a player reporting themselves; what PlayerTwo refuses
      shows in your studio's room errors. 30 a room a minute; 20 a reporter a day and 200 a game an hour. */
  report(id: string, options?: { reason?: string; text?: string; by?: string | null }): boolean;
  /** (r33) The text with the words on PlayerTwo's list starred out where they stand (all but spaces, so it keeps its
      length), and whether there were any. English only, moderate (swearing and slurs), seen through letter-for-number
      swaps, accents, look-alike letters, spaced or dotted letters and repeats; whole words, so "class" and "Scunthorpe"
      pass. No network. Up to 4,096 characters (longer throws). On localhost the text comes back as it is. */
  clean(text: string): { text: string; found: boolean };
  /** The room's clock (ms), the same as the pages' room.now(). */
  now(): number;
  /** To the room's log, in your studio. */
  log(...args: unknown[]): void;
}

/** Every hook room.js may export. */
export interface RoomScript<D extends object = Record<string, any>> {
  /** onTick calls a second, 1 to 60. */
  tickRate?: number;
  /** How far every player sees others move every tick (further: once a second), in the units of the fields room.sync
      names x and z (or y): for big rooms, an area of a world. Over any page's own `near`. */
  near?: number;
  /** The room opened. */
  onCreate?(room: Room<D>): void;
  /** The code started: after onCreate the first time, and again after a new version, a restart or room.between()
      (what lives only in your module's variables, and room.objects, start empty: set them again from room.data). */
  onStart?(room: Room<D>): void;
  onJoin?(room: Room<D>, player: Player): void;
  /** why: "left", "dropped", "kicked", "replaced" (a bot whose seat a player took, r31), ... */
  onLeave?(room: Room<D>, player: Player, why: string): void;
  /** What a page sent with room.send(type, data). */
  onMessage?(room: Room<D>, player: Player, type: string, data: Json): void;
  /** A player's movement (room.sync), before anyone else gets it: the values to pass on (changed or not), or false to
      drop them. A dropped or changed move is put right on the player's own page by itself (room.sync's "fix"). */
  onSync?(room: Room<D>, player: Player, values: SyncValues): SyncValues | false;
  /** tickRate times a second; dt in seconds. */
  /** `inputs`: in an input-run room (its pages send room.inputs), each player's input for this step, by id (none when
      theirs didn't come in time); dt is then always 1 / tickRate, the steps kept to real time. */
  onTick?(room: Room<D>, dt: number, inputs: Record<string, any>): void;
  /** (r29) What a player owns changed while they're here: they bought something in the game. */
  onOwned?(room: Room<D>, player: Player, owned: Owned | null): void;
  /** (r33) A room.save(id, data, { rev }) of theirs was refused: another room saved them since. player.saved and
      player.savedRev are what is kept now; `tried`, what you wanted kept. Merge and save again with the new rev. */
  onStale?(room: Room<D>, player: Player, tried: Json | null): void;
  /** (r33) Builds whose room.js says the same roomVersion are matched together, whatever else changed in their code
      (1 to 32 letters, digits, dots, dashes or underscores, a plain string: PlayerTwo reads it from the file). Each
      room runs the code of the build that opened it, so every page of one roomVersion must understand its messages. */
  roomVersion?: string;
}

/** Types every hook at once: answers `script` as it is. */
export function defineRoom<D extends object = Record<string, any>>(script: RoomScript<D>): RoomScript<D>;

/** Whether a feed's item is as PlayerTwo fetched it (docs: /docs/sdk#rooms-feeds): `sig` is the hex HMAC-SHA256 of
    JSON.stringify(item), keyed with the feed's key (its 64 hex characters, as text). Synchronous, plain JavaScript: put
    the key in your room.js and check each `{ item, sig }` a page relays before you use it. */
export function checkFeedItem(key: string, item: unknown, sig: string): boolean;
