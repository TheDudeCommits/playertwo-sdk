/**
 * Types for PlayerTwo's game SDK, https://playertwo.plus/sdk/v1.js (its source: src/sdk/v1.js in PlayerTwo's code;
 * keep these in step with its part 4, "the helpers the game uses", and part 4b, "rooms"). Docs: https://playertwo.plus/docs/sdk
 *
 *   import { init } from "playertwo-sdk";      // or the global PlayerTwo, from the script tag
 *   const p2 = await init();
 *   const room = await p2.rooms.join({ mode: "arena", size: 16 });
 *
 * The types of a room's own server script (room.js) are in "playertwo-sdk/room".
 */

/** Anything that goes through JSON: what messages, the room's state and saves carry. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Where the game is: on PlayerTwo or in its app, on localhost (the stand-in), or anywhere else. */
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

/** Another player, as friends' calls tell of them: `id` is theirs for your game, or null if they haven't played it or
    keep their activity private (name them by `handle` then). */
export interface GameFriend {
  id: string | null;
  handle: string;
  name: string;
  picture: string | null;
}

export interface FriendRequest extends GameFriend {
  /** When they asked (ms). */
  at: number;
}

export type FriendStatus = "none" | "friends" | "sent" | "received" | "unavailable";

/** (2026-12-19) Friend requests inside your game (docs: /docs/sdk#friends). Name a player by their id for your game (a
    p2.scores.list row's player.id, a room player's id) or their handle. add, accept and decline need a press of the
    player's: call them within a second of their click, tap or key. Rejects with code guest, no-friends (where PlayerTwo
    doesn't take them), no-press, busy, unknown-player, self, blocked, private, too-many, no-request or rate-limited.
    Test mode and localhost answer with a made-up player and send nothing. */
export interface Friends {
  /** A friend request. "accepted": they had asked the player already, so now the two are friends. */
  add(target: string): Promise<{ status: "sent" | "already-friends" | "accepted"; friend?: GameFriend; test?: boolean }>;
  /** Where the player stands with each player named (up to 100), keyed as named. "unavailable": no such player, the
      player themselves, a block, or an id of a player whose activity is private. */
  status(targets: string[]): Promise<Record<string, FriendStatus>>;
  /** The requests waiting for the player, newest first (50 at most). */
  requests(): Promise<{ requests: FriendRequest[] }>;
  /** Accept a request waiting for the player, by its id or, when that is null, its handle. */
  accept(target: string): Promise<{ status: "friends"; friend?: GameFriend; test?: boolean }>;
  /** Decline one (the one who asked isn't told). */
  decline(target: string): Promise<{ status: "declined"; test?: boolean }>;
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
  /** The stand-in's store: what p2.store.list, buy and ownership answer there (nothing is charged). */
  products?: { key: string; kind?: string; name?: string; about?: string; price?: number; qty?: number; firstPurchase?: boolean }[];
  /** p2.brought there: a made-up friend (true), or your own words for one. Left out, nobody brought the player. */
  brought?: boolean | { by?: { id?: string; handle?: string; name?: string }; via?: "clip" | "link"; clip?: string; at?: number; reward?: "waiting" | "sign-up" | "given" | "none" };
  params?: Record<string, string>;
  /** The stand-in's leaderboards, each as your studio has it: one that isn't here, or a figure or a split a board doesn't
      have, is refused as in a test session. With none, any board takes anything. */
  boards?: { key: string; name?: string; order?: "high" | "low"; format?: "number" | "time" | "points"; stats?: (string | { key: string; name?: string; format?: "number" | "time" | "points" | "percent" })[]; tags?: { key: string; name?: string; values: (string | { key: string; name?: string })[] }[]; keep?: "best" | "runs" | "total"; runs?: number; runsBy?: "last" | "best" }[];
  /** The stand-in's feeds, by name: what p2.feeds.get answers there (unsigned: sig null). */
  feeds?: Record<string, { body?: Json } | { items: Json[] }>;
  /** The stand-in's calls with a secret, by name: what p2.calls.run answers there (unsigned), as { status, body }, or a
      function of the data that gives the body (or a promise of it). It calls nothing itself. */
  calls?: Record<string, { status?: number; body?: Json } | ((data: Record<string, string | number | boolean>) => Json | Promise<Json>)>;
  /** Use the stand-in wherever the game runs. */
  force?: boolean;
  /** This browser's tabs of the game as one PlayerTwo party (as ?p2-party does): true joins it, "lead" takes its lead. */
  party?: boolean | "lead";
  /** What p2.saves.import answers there, for any code (none: every code is unknown-code). */
  transfer?: { saves?: Record<string, string | Json | ArrayBuffer | ArrayBufferView>; local?: Record<string, string>; account?: string };
}

export interface InitOptions {
  /** Outside PlayerTwo, fill the page with "Play this on PlayerTwo" and stop. */
  required?: boolean;
  /** The PlayerTwo app's bridge (window.P2_BRIDGE is used when this is left out). A desktop game made with web tech
      passes a function that sends each call to the bridge from the game's own process and resolves with its answer
      ({ status, body }; status 0 when the app didn't answer): Electron's preload sets it (desktop/sdk/electron). A string
      is the bridge's own address, for a page the bridge would answer (none in a browser: it refuses pages). */
  bridge?: string | ((method: string, args: unknown[]) => Promise<{ status: number; body?: unknown }>);
  /** The stand-in's trophies, add-ons and params; true (or { force: true }) uses the stand-in wherever the game runs. */
  local?: true | LocalOptions;
  /** How long to wait for the player's page to answer, in ms (1500). In a frame of PlayerTwo's, the SDK goes on asking
      in the background after that, for 10 minutes: PlayerTwo.on("ready") says when it is found. */
  timeout?: number;
  /** false keeps your game off the bug replay (the last 20 seconds of play a player's bug report carries). */
  replay?: boolean;
}

export interface Me {
  player: Player;
  game: Game;
  session: string;
  test: boolean;
  demo: boolean;
  /** "web": PlayerTwo's player; "desktop": the app. */
  from: "web" | "desktop";
  params: Record<string, string> | null;
}

/** Who brought a player to the game (p2.brought). */
export interface Brought {
  /** The friend: `id` as your game knows players. */
  by: { id: string; handle: string; name: string };
  /** A friend's clip (its page or its Play button), or a link to your game with their ?ref=. */
  via: "clip" | "link";
  /** The clip's id (playertwo.plus/moment/<handle>/<clip>), or null. */
  clip: string | null;
  /** When they arrived, ms since 1970. */
  at: number;
  /** Where the friend's reward stands: "waiting" on this player reaching your Clip rewards goal; "sign-up", a guest
      whose play counts once they sign up; "given"; or "none" (your days passed, the friend's weekly number reached,
      or the two share a browser). Read as the session opens. */
  reward: "waiting" | "sign-up" | "given" | "none";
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
  /** A guest's (p2.guest): kept for them until they sign in, when their account earns it (numbered, with its XP); n is
      null and there is no XP until then. */
  guest?: true;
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
  /** The figures it shows beside a score, up to 8, in their order. */
  stats?: { key: string; name: string; format: "number" | "time" | "points" | "percent" }[];
  /** What it is split by, up to 3, each with its values. */
  tags?: { key: string; name: string; values: { key: string; name: string }[] }[];
  /** What it keeps of a player: their best, their best and their past runs, or all their scores added up. */
  keep?: "best" | "runs" | "total";
  /** On a board that keeps runs: how many of each player's (1 to 50), their last or their best. */
  runs?: number;
  runsBy?: "last" | "best";
  [more: string]: unknown;
}

/** The figures shown beside a score, by their keys ({ kills: 31 }): whole numbers, a time in milliseconds; a percent from
    0 to 999, one decimal kept. */
export type ScoreStats = Record<string, number>;
/** What a score is split by, by its splits' keys ({ mode: "duo", map: "docks" }). */
export type ScoreTags = Record<string, string>;

export interface Submitted {
  board: Board;
  value: number;
  /** The player's best on the board now (their total, on a board that adds scores up). */
  best: number;
  /** This score is their best (never on a board that adds scores up). */
  new: boolean;
  /** The figures and splits the score was kept with. */
  stats?: ScoreStats;
  tags?: ScoreTags;
  /** With `tags`: the player's best, and their place, among the scores with the same splits. */
  view?: { best: number; new: boolean; previous: number | null; rank: number | null; total: number | null };
  /** Figures or splits the board doesn't have ("stats.kils"), left out: the score still counts. In a test session they
      are refused instead (unknown-stat, bad-stat, unknown-tag). */
  dropped?: string[];
  previous: number | null;
  rank: number | null;
  total: number | null;
  /** A guest's (p2.guest): their best kept for them until they sign in, when it goes to their account's place on the
      board; no rank or total until then. */
  guest?: true;
}

export interface BoardRow {
  rank: number;
  value: number;
  at: number;
  player: { id: string; handle: string; name: string; picture: string | null };
  /** The figures beside it, on a board that shows any, and its splits, on one that is split. */
  stats?: ScoreStats;
  tags?: ScoreTags;
  me?: boolean;
}

export interface BoardList {
  board: Board;
  rows: BoardRow[];
  /** How many players are on the board, or in the view asked for. */
  total: number;
  me: { rank: number; value: number; stats?: ScoreStats; tags?: ScoreTags } | null;
  /** The view read, when `tags` were asked for: every rank is among its scores. */
  tags?: ScoreTags;
  dropped?: string[];
}

/** The player's own past runs on a board (p2.scores.runs): newest first, or best first where it keeps their best ones. */
export interface BoardRuns {
  board: Board;
  /** `best`: the best of them. */
  rows: { value: number; at: number; stats?: ScoreStats; tags?: ScoreTags; best?: true }[];
  total: number;
  tags?: ScoreTags;
  dropped?: string[];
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
  /** Its picture, when its studio gave it one: an https address in PlayerTwo's file store. PlayerTwo's card shows it
      big, over the name; use it in your own shop too. */
  picture?: string;
  /** In US dollars. */
  price: number;
  /** A consumable's: how many one purchase gives. */
  qty?: number;
  /** A pack's: the keys of the products it gives. */
  contents?: string[];
  /** Shared by its studio (docs: /docs/sdk#store-shared): listed, owned and sold in every game of the studio. */
  studio?: true;
  owned: boolean;
  /** A consumable's: how many the player has. */
  count?: number;
  /** How many players own it ("Owned by N players"): tests not counted; a pack's buyers; a consumable's, everyone who
      ever bought it. Up to 30 seconds behind. */
  owners: number;
  /** Its on-sale dates (ms), or null: outside them it's off sale by itself (its owners keep it). Read your season clock
      from these. */
  onSaleFrom: number | null;
  onSaleUntil: number | null;
  /** Listed by list({ coming: true }) before its on-sale date: never buyable (buy rejects "not-yet"). */
  coming?: boolean;
  /** A pack's: sold only to a player who owns none of its pieces (buy rejects "owns-piece"). */
  noneOwned?: boolean;
  /** Sold only as the player's first purchase in the game, and so once (a starter pack). */
  firstPurchase?: boolean;
  /** A firstPurchase product's: whether this player may still buy it (nothing bought in the game yet: no add-on,
      product or charge). Show it only while true; buy rejects "bought-before" otherwise. */
  eligible?: boolean;
  /** Today's daily deal (its studio turned it on): `price` is the deal's; the share off, its price otherwise (US
      dollars) and when it ends (the next 00:00 UTC, ms). */
  deal?: { percent: number; was: number; ends: number };
}

/** The game's daily deal today (p2.store.deal; docs: /docs/sdk#store-deal). */
export interface Deal {
  /** The product, as list() has it (its price the deal's). */
  product: Product;
  /** The share off, 10 to 90. */
  percent: number;
  /** The deal's price, and its price otherwise, in US dollars. */
  price: number;
  was: number;
  /** When it ends: the next 00:00 UTC (ms). */
  ends: number;
}

/** A product as the shop screen hands it to your try-on (p2.store.onTryOn). */
export interface TryOn { key: string; kind: ProductKind; name: string; about: string; picture?: string; price: number; qty?: number; contents?: string[]; owned: boolean }

/** What p2.store.open() answers as the player closes the shop screen: each purchase made there, as buy() answers one. */
export interface ShopClosed { ok: true; bought: Extract<Bought, { ok: true }>[]; local?: true }

/** Where the player stands with the game (p2.store.access; docs: /docs/sdk#store-access). Every state but "none" may
    buy in the game, and what they buy stays theirs. */
export interface Access {
  /** owned: they own it. free-game: it costs nothing. free-period: a paid game played free for a while (never owning
      it). test: its team and testers. none: no-game. */
  state: "owned" | "free-game" | "free-period" | "test" | "none";
  /** A free period by sale: when it ends (ms). */
  until: number | null;
  /** A free period by trial: seconds of play left. */
  left?: number;
  /** What the free period is: the game's free-to-play sale, or the player's own free trial. */
  via?: "sale" | "trial";
}

/** What the player has of the game's products (a consumable: how many). */
export interface Holding { key: string; kind: ProductKind; count?: number; test?: boolean }

export type Bought =
  | {
      ok: true;
      product: { key: string; kind: string; n: number };
      /** A consumable's: how many the player has now. */
      count?: number;
      /** A JWT typed "p2-buy", RS256 with PlayerTwo's keys (/.well-known/p2-keys.json), for your own server: an hour. */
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
      /** `ref`: your own reference for it, as your server gave it. `number`: its place among the charges paid with
          that ref (1 for the first; null for a test, or with no ref), for "#12 of Season 1". */
      charge: { id: string; name: string; ref: string | null; number: number | null };
      /** What was paid, in US dollars (0 for a test). */
      amount: number;
      /** A JWT typed "p2-buy" (kind "charge", key the charge's id), RS256 with PlayerTwo's keys, for your own server: an hour. */
      receipt: string;
      exp: number;
      /** A test payment (the game's team, a tester): nothing was paid. */
      test: boolean;
    }
  | { ok: false; reason: "cancelled" };

/** What p2.signUp() answers. */
export type SignUpAnswer = { ok: true; card?: true; local?: true } | { ok: false; reason: "cancelled" };

export interface Store {
  /** Each product on sale, with what the player has of it; { coming: true } lists those whose on-sale date is ahead
      too, each coming: true and never buyable. */
  list(options?: { coming?: boolean }): Promise<Product[]>;
  /** What the player has. */
  owned(): Promise<Holding[]>;
  /** Where the player stands with the game: owned, a free game, a free period (with its end), a test, or none. */
  access(): Promise<Access>;
  /** How many of your charges were paid with each ref (a ref ending in * counts every ref starting so): { [ref]: n }.
      Tests not counted. */
  sold(refs: string[] | string): Promise<Record<string, number>>;
  /** Asks PlayerTwo to sell one: its own step, outside the game's frame, where the player says yes. Rejects with code
      "no-store" where it can't (outside PlayerTwo's player on the web), "busy" (its sheet is open already),
      "unknown-product" (nothing on sale by that key: retired, or past its on-sale end), "not-yet" (before its on-sale
      start; from: when, ms), "owned" (a skin, item or mod they have), "pack-owned" (a pack whose pieces are all theirs),
      "owns-piece" (a pack sold to players who own none of it; owned: the keys), "bought-before" (a firstPurchase
      product, and they've bought in the game before), "no-game" (they may not buy in it: see access()), "guest" or
      "offline". */
  buy(key: string): Promise<Bought>;
  /** Asks the player to pay a charge your server made (POST /api/v1/sdk/server/store/charges, your game's key): its
      name and price on PlayerTwo's card, paid once; one paid already answers its receipt again. Rejects with code
      "unknown-charge", "expired" (30 minutes unpaid), "withdrawn" (your server cancelled it), "no-game", "busy",
      "no-store", "guest" or "offline". */
  pay(charge: string): Promise<Paid>;
  /** PlayerTwo's ready-made shop screen over the game (docs: /docs/sdk#store-shop): your products in tabs by kind,
      owned marks, prices, packs, the first-purchase pack while it's theirs to buy and the daily deal at the top, each
      bought on PlayerTwo's card. { kind } opens on a kind's tab, { key } with a product chosen. Resolves as the player
      closes it, with what they bought there. Rejects with "no-store", "busy", "no-game", "guest" or "offline". */
  open(options?: { kind?: ProductKind; key?: string }): Promise<ShopClosed>;
  /** Try-on: while the shop screen is open, fn(product) with the product the player looks at, to show it on them in
      your game (it keeps running beside the screen), and fn(null) when the look ends. One at a time. Returns a function
      that stops it. */
  onTryOn(fn: ((product: TryOn | null) => void) | null): () => void;
  /** The game's daily deal today, or null (off, or nothing can be the deal). */
  deal(): Promise<Deal | null>;
}

/** What p2.donate.open() answers: the sheet was shown (never how much, nor whether anything was given), or why not. */
export type DonateShown = { shown: true; local?: true } | { shown: false; reason: "off" | "placement" | "too-soon" };

/** Moments to share (p2.moments; docs: /docs/sdk#moments): the player's best moment of this session, which PlayerTwo
    picks from what the game already sent it (a new best, a rare trophy, a level, the hours), offered on the game's own
    results screen. */
export interface Moments {
  /** Call it once your results screen is showing, never during play. When the session did something worth sharing,
      PlayerTwo's share sheet opens over the game and this resolves once it closes ({ offered: true, shared }); otherwise
      (nothing worth it, offers turned off, a guest, a test, outside PlayerTwo's player, a second ask this session) it
      resolves { offered: false, shared: false } at once. Never rejects. One ask a session: offered here, closing the game
      asks nothing more. */
  offer(): Promise<{ offered: boolean; shared: boolean }>;
}

/** What p2.clips.mark() answers: the clip was kept, or why not. */
export type ClipKept = { kept: true } | { kept: false; why: "off" | "hidden" | "soon" | "limit" | "short" };
/** How the game's clips are made (p2.clips.setup). */
export interface ClipSetup {
  /** How long a clip runs, 15 to 30 seconds (20 at first). */
  seconds: number;
  /** Whether PlayerTwo also keeps a clip on its own for a new best or an Epic or rarer trophy (true at first). */
  auto: boolean;
  /** Whether the game's sound is in its clips (true at first). */
  audio: boolean;
}

/** Clips of the play itself (p2.clips; docs: /docs/sdk#clips), when the game's studio turned on Clip it: the game's last
    moments with its sound, kept on the player's device while a signed-in player plays in PlayerTwo's player. PlayerTwo
    keeps one on its own for a new best or a rare trophy; the game keeps its own moments with mark(). Shared, a clip goes
    up to PlayerTwo with its own page (PlayerTwo.plus/moment/<player>/<id>, on the video), kept 90 days; a player who had
    never played the game and comes through it counts toward the sharer's reward, as the studio set it. */
export interface Clips {
  /** Whether clips are kept here now: in PlayerTwo's player, a signed-in player, Clip it on, a device that records. */
  available(): boolean;
  /** The game's say, any time. Resolves to what is set now. Rejects with code "bad-input" for seconds that aren't a
      number. */
  setup(options: Partial<ClipSetup>): Promise<ClipSetup>;
  /** Keep the last moments as a clip of the game's own moment, the moment it happens: `label` names it (letters,
      digits, - and _, 40 at most; "bad-input" otherwise); `title` is what its video and page say (60 characters);
      `seconds` this clip's length (15 to 30); `after` the seconds of play past the moment (0 to 5, 2 at first). At most
      a dozen a session, one each 5 seconds. Offered to the player on your results screen (offer()) or as the game
      closes, never during play. */
  mark(label: string, options?: { title?: string; seconds?: number; after?: number }): Promise<ClipKept>;
  /** On your results screen: PlayerTwo's share sheet for the clip the game kept last (or the one with this label),
      resolving once it closes. { offered: false, shared: false } at once when nothing was kept, for a guest, a player
      who turned the offers off, or a second ask this session. Never rejects. */
  offer(label?: string): Promise<{ offered: boolean; shared: boolean }>;
  /** Sound PlayerTwo can't hear on its own: an AudioNode made before the SDK loaded (the last one your sound goes
      through), or a MediaStream (an <audio> element's captureStream()). Throws "bad-input" for anything else. */
  audio(source: AudioNode | MediaStream): void;
}

/** The camera in PlayerTwo's player (p2.camera; docs: /docs/sdk#camera): a game whose studio turned Camera on in its
    listing may ask for it (navigator.mediaDevices.getUserMedia), for a face cam in its own recorder, say. The browser
    asks the player first; what the camera sees is the game's alone. */
export interface Camera {
  /** Whether the game's frame may ask for the camera here: true in PlayerTwo's player with Camera on, false otherwise.
      The player can still say no. Not in PlayerTwo's desktop app, which allows the microphone only. */
  available(): Promise<boolean>;
}

/** What the creator recorder's panel has picked when it opens (p2.creator.open): the player's to change. */
export interface CreatorOptions {
  /** "9:16" (Reels, TikTok, Shorts; at first) or "16:9" (YouTube). Like `camera` and `mic`, where the panel starts the
      first time: after that it opens with the player's own last choice. */
  layout?: "9:16" | "16:9";
  /** The line over the video's first two seconds (60 characters). */
  hook?: string;
  /** Lines for the panel's Suggest button (up to 12, 60 characters each); PlayerTwo's own when none. */
  ideas?: string[];
  /** The player's camera: "off" (at first), "frame" (a face cam in a rounded frame) or "cutout" (the player without
      their room). Only where the game's studio turned Camera on; a device the cut-out doesn't run on gets "frame". */
  camera?: "off" | "frame" | "cutout";
  /** The player's microphone in the video (false at first). */
  mic?: boolean;
  /** The longest it records, in seconds: 10 to 180 (60 at first; 60 at most on a device with under 4 GB of memory). */
  seconds?: number;
  /** Seconds counted down before it records: 0 to 5 (3 at first). */
  countdown?: number;
  /** Where a framed face cam sits over the game when the layout leaves no room beside it ("bottom-right" at first). */
  corner?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Your game's sound in the video (true at first; as the SDK hears it, p2.clips.audio for sound it can't). */
  audio?: boolean;
}

/** How the creator recorder ended (p2.creator.open; after each "Record another", for them all: recorded if any was,
    shared if any was, the last one's seconds). `reason` when nothing was recorded: "off" (not offered here),
    "busy" (it is open already), "no-canvas" (no canvas of 320 by 180 or more), "cant" (this browser can't record it),
    "closed" (the player closed the panel), "short" (under 3 seconds recorded), "error". */
export interface CreatorDone {
  recorded: boolean;
  /** Whether the player shared it from PlayerTwo's share sheet (or saved it, on localhost). */
  shared: boolean;
  /** How long the recording is, in seconds (without its 2-second end card). */
  seconds?: number;
  reason?: "off" | "busy" | "no-canvas" | "cant" | "closed" | "short" | "error";
}

/** PlayerTwo's creator recorder (p2.creator; docs: /docs/sdk#creator): its own panel over the game for the player to
    record their play as a video, 16:9 or 9:16, with a hook line over its first two seconds, their face cam (framed or
    cut out, with Camera on) and their mic, ending on a card with its address. Stopped, it opens PlayerTwo's share sheet
    with it (Save, X, Instagram, TikTok, Copy link); shared, it goes up with its own page, as a clip does. Recorded in
    the game's own frame: the camera never leaves it. Offered in PlayerTwo's player to a signed-in player when the
    game's Clip it is on (never a guest or a test), and on localhost, where its panel saves the video itself. */
export interface Creator {
  /** Whether it is offered here now: show your Record button only while it is. */
  available(): boolean;
  /** Opens the panel, from the player's press on your Record button. Resolves once it is all over. Never rejects. */
  open(options?: CreatorOptions): Promise<CreatorDone>;
  /** Stops the recording now, as the player's Stop does (before it starts: closes the panel). */
  stop(): void;
  /** "start": it began recording (the panel is gone: play on); "stop": it ended. Returns how to stop listening. */
  on(type: "start" | "stop", fn: () => void): () => void;
}

/** Where music comes from (p2.music). */
export type MusicSource = "radio" | "songs" | "files" | "link" | "youtube";
/** A station or a song, as a list answers it and p2.music.play takes it. */
export interface MusicRow {
  /** Its name for good: keep it, and play it another day. */
  id: string;
  source: MusicSource;
  title: string;
  /** Where the station is and what it plays, or the song's artist: show it beside the title. */
  by: string;
  /** The station's or the song's own page (https), or null: make the title a link to it. */
  link: string | null;
  /** A song's picture, 150 px (https). */
  art?: string;
  seconds?: number;
}
/** What is playing (p2.music.now). */
export interface MusicNow {
  /** "off" (nothing yet), "loading", "playing", "paused", "press" (the browser waits for a press) or "failed". */
  state: "off" | "loading" | "playing" | "paused" | "press" | "failed";
  playing: boolean;
  /** For "files", "link" and "youtube" only the source is said: `id` is null and `title` a general word, as what the
      player listens to of their own is theirs. */
  item: { id: string | null; source: MusicSource; title: string; by: string; link: string | null } | null;
  /** The player's level for music, 0 to 1, the same in every game. */
  volume: number;
  /** A live stream (radio, or a pasted link): it has no end, and goes on from now when it is played again. */
  live: boolean;
}
/** A play that began, or why not: "press" (the browser wants a press on PlayerTwo's page first: p2.music.open() is one),
    "nothing" (nothing was ever on), "unknown" (no such id or kind), "failed" (it doesn't answer), "held" (paused
    meanwhile, or an ad or a recording holds it) or "off" (no music here). */
export type MusicPlayed = { playing: true; now: MusicNow } | { playing: false; reason: "press" | "nothing" | "unknown" | "failed" | "held" | "off"; now: MusicNow };
/** A list: 30 rows at most. */
export type MusicList = { ok: true; items: MusicRow[] } | { ok: false; items: []; reason: "off" | "failed" };

/** Music while the player plays (p2.music; docs: /docs/sdk#music): world radio (radio-browser.info), songs (Audius), the
    player's own files and pasted links, and the YouTube links they bring. PlayerTwo's page plays it, outside
    your game's frame: it carries on between levels and through a reload, and stops as the game closes. In PlayerTwo's
    player on the web, and on localhost (a test tone); elsewhere available() is false. No call rejects. Streamers may get
    claims for music: never start it by yourself. */
export interface Music {
  /** Whether there is music here: show your Music button only while it is. */
  available(): Promise<boolean>;
  /** PlayerTwo's own music panel over the game, from a press on your button. Resolves once it closes, or at once when it
      didn't open: "off", "busy" (another of PlayerTwo's sheets is open) or "too-soon" (no press, within 10 s of the last). */
  open(options?: { tab?: "radio" | "songs" | "files" | "youtube" }): Promise<{ ok: true; now: MusicNow } | { ok: false; reason: "off" | "busy" | "too-soon"; now: MusicNow }>;
  now(): Promise<MusicNow>;
  /** Plays a row or its id, the most listened to station of a kind ({ tag: "jazz" }), or what was on last. */
  play(what?: string | { id: string } | { tag: string } | null): Promise<MusicPlayed>;
  pause(): Promise<MusicNow>;
  /** The next and the previous of the list it came from. */
  next(): Promise<MusicPlayed>;
  previous(): Promise<MusicPlayed>;
  /** Stops it, and lets go of it. */
  stop(): Promise<MusicNow>;
  /** Reads the player's level (0 to 1), or sets it from your own slider. Answers the level now. */
  volume(level?: number): Promise<number>;
  /** Turns it down to `level` of that (0.3 at first) for `ms`, or until duck(1); 60 seconds at most. */
  duck(level?: number, ms?: number): Promise<void>;
  /** Stations by name (q), by kind (tag), or the most listened to. */
  stations(options?: { q?: string; tag?: string }): Promise<MusicList>;
  /** Songs by words. */
  search(words: string): Promise<MusicList>;
  /** The player's favourite stations and songs. */
  favourites(): Promise<MusicList>;
  /** Adds one to them, or takes it away (`on` false): whether it is one now. */
  favourite(what: string | { id: string }, on?: boolean): Promise<boolean>;
  /** What is playing, whenever it changes. Returns how to stop listening. */
  on(type: "change", fn: (now: MusicNow) => void): () => void;
}

/** Donations to the game's developer (p2.donate; docs: /docs/sdk#donate), when its studio put them inside the game (its
    one place: the game or its PlayerTwo page). The entire donation, minus the transaction fees, goes to the studio; PlayerTwo takes
    nothing. A donation buys nothing in the game, and the game never learns of one. */
export interface Donate {
  /** Whether the game takes donations inside itself now. */
  available(): Promise<boolean>;
  /** Opens PlayerTwo's donation sheet over the game (from the player's press on your own button). A press opens it at
      once, however soon after the last (call it within a second of the press: the browser's navigator.userActivation is
      sent with it); without one, at most once every two minutes ("too-soon"). Rejects with code "no-donate" outside
      PlayerTwo's player on the web, "busy" while another of its sheets is open. */
  open(): Promise<DonateShown>;
  /** PlayerTwo's own Donate button (a pixel heart, "Support the dev"), for a game that draws none: in a corner of the
      page, or inside an element of yours. Shown only while the game takes donations inside itself; null otherwise. */
  button(options?: { corner?: "top-right" | "top-left" | "bottom-right" | "bottom-left"; parent?: HTMLElement }): Promise<HTMLButtonElement | null>;
}

/** Why no ad showed (p2.ads): "off" (no ads for this player in this game), "no-fill" (no ad to show now), "dismissed"
    (closed early), "too-soon" (PlayerTwo's limits), "not-pressed" (a rewarded ad without a press of the player's),
    "busy" (another of PlayerTwo's sheets or ads is open), "error". */
export type AdReason = "off" | "no-fill" | "dismissed" | "too-soon" | "not-pressed" | "busy" | "error";

/** Ads (p2.ads; docs: /docs/sdk#ads), in a game PlayerTwo shows them in: PlayerTwo's own, over the whole page, never
    inside the game, the game's sound off while one shows (p2.on("ad")). Every call resolves, never rejects. */
export interface Ads {
  /** Which kinds this player sees in this game now. Offer a "watch an ad for ..." button only while `rewarded` is true.
      Both false outside PlayerTwo's player on the web. */
  available(): Promise<{ rewarded: boolean; breaks: boolean }>;
  /** A rewarded ad, from a press of the player's on your own button (call it within a second of the press). Give the
      reward only on { rewarded: true }. One every 30 s at most. Pause your game first. */
  rewarded(): Promise<{ rewarded: true } | { rewarded: false; reason: AdReason }>;
  /** A break at a natural pause you pick, never during play: PlayerTwo decides whether one shows (none in a session's
      first 3 minutes, nor within 4 minutes of the last ad), so call it at every such pause. Pause your game first. */
  break(): Promise<{ shown: true } | { shown: false; reason: AdReason }>;
}

/** Notifications from the game's server (p2.notify; docs: /docs/sdk#notify), to a player who let the game send them: in
    their PlayerTwo notifications, and on their devices where push is on. The server sends with its key (POST
    /api/v1/sdk/server/notify): one an hour and three a day to a player at most. */
export interface Notify {
  /** Asks the player, on PlayerTwo's own card over the game, whether the game may notify them, with its reason (`why`,
      up to 120 characters). `asked` is false, and nothing shows, when they said yes already, a card was shown this
      session, or they said not now in the last week. Rejects with code "guest", "busy", "no-notify" (outside
      PlayerTwo's player on the web) or "offline". */
  ask(options?: { why?: string }): Promise<{ allowed: boolean; asked: boolean }>;
  /** Whether the player let the game notify them (false wherever it can't be known). */
  allowed(): Promise<boolean>;
}

/** The device the game runs on (p2.device.get(); docs: /docs/sdk#device), worked out in the game's page once. */
export interface DeviceInfo {
  /** A starting point for the game's settings. */
  tier: "low" | "mid" | "high";
  phone: boolean;
  touch: boolean;
  /** GB, or null where the browser won't say. */
  memory: number | null;
  cores: number | null;
  /** The GPU's name, or "". */
  gpu: string;
  /** A GPU drawn by the processor (SwiftShader, llvmpipe). */
  software: boolean;
  screen: { w: number; h: number; dpr: number };
  saveData: boolean;
  reducedMotion: boolean;
  /** Frames a second over half a second as it was asked, or null while the page was hidden. */
  fps: number | null;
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
  /** `stats`: the figures the board shows beside a score; `tags`: what it is split by. Both as its studio made them. */
  submit(board: string, value: number, options?: { stats?: ScoreStats; tags?: Record<string, string | number> }): Promise<Submitted>;
  /** The top 10, or around the player, or their friends; `tags`: only the scores with those splits. */
  list(board: string, options?: { around?: "top" | "me"; friends?: boolean; limit?: number; tags?: Record<string, string | number> }): Promise<BoardList>;
  /** The player's own past runs, on a board that keeps them (Keep: Past runs, in your studio): all it keeps, or `limit`.
      On one that doesn't: none, and in a test session 409 no-runs. */
  runs(board: string, options?: { limit?: number; tags?: Record<string, string | number> }): Promise<BoardRuns>;
  /** A "Beat my score" link from the player's best on the board, for your leaderboard screen to share (navigator.share
      or the clipboard, in the same press). A friend who beats it on that board: both are told. 409 no-score before the
      player has one, 409 test-score from a test session's, 403 guest, 404 unknown-board for a retired one. */
  challenge(board: string): Promise<Challenge>;
}

/** A "Beat my score" link (p2.scores.challenge). */
export interface Challenge {
  code: string;
  /** playertwo.plus/beat/<code>, with the player's credit on it: its picture reads "Beat 12,340 in <game>". */
  url: string;
  game: { slug: string; title: string };
  board: { key: string; name: string; order: "high" | "low"; format: "number" | "time" | "points" };
  /** The player's best, as it was when the link was made, and as it reads ("12,340", "1:02.40"). */
  value: number;
  text: string;
  /** Made by the stand-in (local mode): not a real link. */
  local?: true;
}

/** A studio's scope (docs: /docs/sdk#studio): the same player id, and one set of saves, in every game of a studio. */
export interface Studio {
  /** The studio's handle, as PlayerTwo.plus shows it ("dude-games"); `std` in identities and receipts. */
  id: string;
  /** The player's id in every game of this studio: the same in each, different in other studios' games; `ssub` in
      identities and receipts. */
  player: string;
  saves: StudioSaves;
}

/** Saves every game of a studio shares: 8 slots of text per player, up to 1 MB each. */
export interface StudioSaves {
  /** The slot's text (null when empty) and its rev (0 for a slot never written). `offline` when PlayerTwo couldn't be
      reached and this browser's copy answered. */
  get(slot: string): Promise<{ data: string | null; rev: number; offline?: true }>;
  /** Text (JSON.stringify an object first), or null to empty the slot. With { rev }, the one get() gave, a write made by
      another game or tab since is refused: rejects with code "conflict" (409) and e.rev, the rev there now. Without it,
      the write wins. Also rejects with too-big (413), full (409: 8 slots), bad-data or bad-slot (422). `offline` when it
      was kept in this browser to go up once PlayerTwo answers again. */
  set(slot: string, data: string | null, options?: { rev?: number }): Promise<{ rev: number; offline?: true }>;
  /** The slots that hold something. */
  list(): Promise<{ slots: { slot: string; rev: number; size: number; at: number }[]; max: number; maxBytes: number; offline?: true }>;
  /** "change": fn(slot) as another of the studio's games, or another tab, writes a slot (and, as the tab is seen again,
      one written on another device). Returns a function that stops listening. */
  on(type: "change", fn: (slot: string) => void): () => void;
}

export interface Saves {
  list(): Promise<SaveList>;
  get(slot: string): Promise<Save>;
  /** Text, an object (kept as JSON) or bytes, up to 1 MB; { version } to have it refused if another device saved since. */
  put(slot: string, data: string | Json | ArrayBuffer | ArrayBufferView, options?: { version?: number }): Promise<SaveSlot>;
  delete(slot: string): Promise<{ deleted: true; slot: string }>;
  /** Progress from before PlayerTwo (docs: /docs/sdk#saves-import): the one-time code the old site or your server made,
      or, with none, the one the player's link came with (p2.params.transfer). Nothing is written into the player's
      saves: keep what you want with saves.put (or localStorage, in auto mode). Rejects with no-code, bad-code,
      unknown-code, expired (7 days), used, account-moved or guest. */
  import(code?: string): Promise<TransferClaimed>;
}

/** Progress brought in by p2.saves.import. */
export interface TransferClaimed {
  /** As ABCD-EFGH. */
  code: string;
  /** The player had claimed it before: the same progress again. */
  again: boolean;
  /** A test session's claim (or the stand-in's): nothing was used up. */
  test: boolean;
  /** The player's id in your game before PlayerTwo, when the transfer named it. */
  account: string | null;
  /** The old site's origin, "server" for one your server made, "local" for the stand-in's. */
  from: string;
  made: number;
  saves: { slot: string; size: number; data: string; bytes(): Uint8Array; text(): string; json<T = any>(): T }[];
  /** localStorage's keys and values, or null. */
  local: Record<string, string> | null;
}

/** What PlayerTwo.transfer hands over, from the game's old site. */
export interface TransferOptions {
  /** The game's slug on PlayerTwo (playertwo.plus/game/<slug>). */
  game: string;
  /** Up to 8 saves, by slot name: text, an object (as JSON) or bytes. */
  saves?: Record<string, string | Json | ArrayBuffer | ArrayBufferView>;
  /** true: this page's whole localStorage; a list: those keys; an object: these keys and values. */
  local?: true | string[] | Record<string, string>;
  /** The player's id in your game: one old account moves to one PlayerTwo player. */
  account?: string;
}

/** A transfer made: a one-time code, and the game's link on PlayerTwo that carries it. */
export interface TransferMade {
  code: string;
  url: string;
  /** When it runs out (ms): 7 days. */
  expires: number;
  size: number;
  saves: string[];
  /** How many localStorage keys it holds. */
  local: number;
  account: string | null;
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
  /** One of the room's bots (rooms.join's `bots`): kind "bot", an id "bot-1", a handle "bot-moss", a name and a
      creature (face) of its own. */
  bot?: true;
  /** In a "join": the id of the bot whose seat this player took (it left just before, why "replaced"). */
  took?: string;
}

/** Bots for a match that isn't full after a wait (rooms from r31; docs: /docs/sdk#rooms-bots). */
export interface BotsOptions {
  /** Seconds (3 to 600): once the room has waited this long with a player in it and isn't full, its empty seats (each
      team's) go to bots. The room's first seat that asks sets the wait. */
  after: number;
  /** A player who comes later takes a bot's seat (the bot leaves, why "replaced"; their join says `took`). Without it
      a room its bots fill is full, except to a party member whose seat was held: they always take one. */
  replace?: boolean;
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
  /** false: the room stays where it opened, near its first player. By default (rooms from r21) a room opens again
      between far-apart players by itself once it knows their round trips, and goes back if that wasn't faster for the
      furthest one: each page goes there as it would come back ("reconnecting", "reconnected", "moved"). */
  between?: boolean;
  /** Your own version of what your pages say to each other (letters, digits, `.`, `_`, `-`; up to 32). A match meets
      pages of any build whose rooms run the same room code (rooms from r27); naming a `net` keeps apart builds whose
      pages differ while the code doesn't, and lets a relay room's builds (no room.js) meet across builds. */
  net?: string;
  /** Milliseconds (1 000 to 600 000): the room says "alone" once if nobody else has come by then, so the game can
      offer its bots, another mode or playing offline. */
  alone?: number;
  /** Bots in the match's empty seats once it has waited `after` seconds (rooms from r31): room.js moves them
      (room.move), or in a room without code the host's page does (room.sync(target, { as }), room.send(..., { as })).
      Not with world, watch or party (bad-ask). */
  bots?: BotsOptions;
}

/** A player's PlayerTwo party for your game (p2.party.get). */
export interface PartyInfo {
  id: string;
  me: { id: string; leader: boolean };
  leader: { id: string; handle: string; name: string } | null;
  /** Every member (the leader first): `here`, playing your game now. */
  members: { id: string; handle: string; name: string; leader: boolean; here: boolean }[];
}
/** The party's leader in your game, and what their game joins friends with now (p2.party.lead, "lead"). */
export interface PartyLead { leader: { handle: string; name: string }; join: Record<string, string> | null; at: number }
/** One of the game's public rooms open now (p2.rooms.live), to watch. `build`: the room's build; `joinable`: whether a
    match from this page could seat it there (the same build, or rooms running the same room code, and the same `net`
    when you name one). */
export interface LiveRoom { id: string; mode: string; size: number; teams?: number; players: number; bots?: number; watchers: number; skill: number | null; closed: boolean; build: string | null; joinable: boolean }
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
      on an older one hears "close" with "update" (reload it). With `region`, the area is kept in that region's one best
      place for all its players (the data centre nearest the region's middle), never near whoever opened it first; an
      area already open moves there the next time it is empty, with everything it keeps. */
  world(name?: string, options?: { area?: string; region?: "na" | "europe" | "asia" | "oceania" }): Promise<Room>;
  /** Watch a room (its id, from live() or a friend): you hear and draw everything its players do, with no seat, and can
      say nothing (room.watching). */
  watch(options: { room: string }): Promise<Room>;
  /** The game's public rooms open now, fullest first. { joinable: true }: only those a match from this page could seat it
      in (pass the `net` you join with, if you name one). */
  live(options?: { mode?: string; joinable?: boolean; net?: string }): Promise<LiveRoom[]>;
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

/** Voice chat in a room: each player's microphone to everyone else in voice, through PlayerTwo's servers. */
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
  /** Whether a player reaches you through PlayerTwo's party voice now (your party, both of you in its voice, their
      microphone on there): their voice in this room is silent to you meanwhile, so you don't hear them twice. They stay
      in `who`, and "speaking" still says when they talk (as the party's voice hears them). */
  viaParty(id: string): boolean;
}

export interface SendOptions {
  /** One player's id, or a list; everyone else in the room when left out. */
  to?: string | string[];
  /** As one of the room's bots (its id): the host's page, in a room without code, speaks for them; the others hear it
      from the bot, and you don't hear it back (rooms from r31). */
  as?: string;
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
  /** A bot's object, moved by this page as the room's host in a room without code (rooms from r31): its fields go as
      the bot's moves, which everyone else draws as a player's; this sync draws no one. */
  as?: string;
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
  /** Player to player over the fast lane (ms there and back, measured every 2 s once it is up), by player id; {}
      without a lane (PlayerTwo's rooms from r21). */
  peers: Record<string, { ping: number; jitter: number }>;
  /** The worst of `peers`, or null. */
  lanePing: number | null;
  /** (2026-11-21) How many times in the last 30 s a steady stream from the room (messages under 120 ms apart) was held
      up for over 400 ms while the page was free: TCP resending what a bad line lost. */
  stalls: number;
  /** The longest of those (ms), or 0. */
  stall: number;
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
  /** Who is here, you too (and the room's bots, bot: true). */
  readonly players: RoomPlayer[];
  /** When the room's bots come (the room's clock, ms), for a countdown; null when none were asked for or they came. */
  readonly botsAt: number | null;
  /** The shared state, key to value. */
  readonly state: Record<string, any>;
  /** Whose each key is (the first writer's; a leaver's become the host's). */
  readonly owners: Record<string, string | null>;
  /** The build has a room.js, running on PlayerTwo's servers: only it writes the shared state. */
  readonly scripted: boolean;
  /** Whether it is a world, kept for good (p2.rooms.world). */
  readonly world: boolean;
  /** Whether you're watching it (p2.rooms.watch, or a replay): you hear everything and can say nothing. */
  readonly watching: boolean;
  /** Messages a second you may send it, bursts of twice that: your game's rate (60 unless its developer raised it in
      the studio, up to 240). Past it a message is refused with too-fast. Pace inputs to it. */
  readonly rate: number;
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
  sync(target: object, options?: SyncOptions): Sync;
  /** A scripted room's objects (room.objects in room.js: what its code moves), drawn smoothly. */
  objects(options?: ObjectsOptions): RoomObjects;
  /** The room's empty seats given to bots now (n at most), by the host's page in a room without code (room.js calls
      room.fill itself). Each joins as a player does, bot: true. */
  fill(n?: number): void;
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
  /** Nobody else came within rooms.join's `alone` ms (once). */
  on(type: "alone", fn: (info: { ms: number }) => void): () => void;
  on(type: "error", fn: (error: P2Error) => void): () => void;
}

/* ---------- touch controls and haptics (docs: /docs/sdk#touch) ---------- */

/** Four keys a stick presses as it leans: up, left, down, right. */
export interface StickKeys { up: KeyName; left: KeyName; down: KeyName; right: KeyName }
/** A key by its name ("w", "Space", " ", "ArrowUp", "Enter", "Shift", "1", "F1", "KeyW"), or as a KeyboardEvent says it. */
export type KeyName = string | { key: string; code?: string; keyCode?: number };

export interface TouchButton {
  /** What pad.pressed(), "down" and "up" call it (the key's code, "KeyX", when left out). */
  id?: string;
  /** The text on it (up to 8 characters; the key's when left out). */
  label?: string;
  /** The key it holds down while pressed: real keydown and keyup events on the page. */
  key?: KeyName;
  /** The side it sits on (the side away from the stick when left out). */
  side?: "left" | "right";
}

export interface TouchOptions {
  /** true (the default): a stick on the left; "wasd", "arrows" or four keys in the order up, left, down, right ("ijkl")
      to press them as it leans; or { side, keys, dead } (dead: 0 to 0.9 of its reach that reads 0, 0.15); false: none. */
  stick?: boolean | "wasd" | "arrows" | string | { side?: "left" | "right"; keys?: "wasd" | "arrows" | string | StickKeys; dead?: number };
  /** Up to 8 buttons, from the bottom corner: each { id, label, key, side } or a key's name. */
  buttons?: (TouchButton | string)[];
  /** The buttons' side when theirs isn't said (the side away from the stick). */
  side?: "left" | "right";
  /** 0.5 to 2 (1: a stick 128 px across, buttons 66 px). */
  size?: number;
  /** 0.1 to 1 (0.6). */
  opacity?: number;
  /** CSS pixels from the frame's edges (16), past the safe area and p2.screen.edges()'s insets. */
  margin?: number;
  /** "touch" (the default): on a touch device, or once the player touches the screen, and hidden again as a real
      keyboard is used; "always": everywhere. */
  show?: "touch" | "always";
  /** Start hidden, until pad.show(). */
  hidden?: boolean;
  /** A short buzz as a button goes down, where the device can (true). */
  haptics?: boolean;
}

export interface TouchPad {
  /** The stick now: -1 to 1 each way (right and down positive), 0 within its dead zone. */
  stick(): { x: number; y: number; active: boolean };
  /** Whether a button is held now. */
  pressed(id: string): boolean;
  on(type: "stick", fn: (x: number, y: number) => void): () => void;
  on(type: "down" | "up", fn: (id: string) => void): () => void;
  on(type: "show", fn: (shown: boolean) => void): () => void;
  /** Shown (as the device allows, in "touch"); hidden until shown again, letting go of whatever was held. */
  show(): TouchPad;
  hide(): TouchPad;
  /** Whether they are on screen now. */
  readonly visible: boolean;
  /** More room to keep clear of the frame's edges, in CSS pixels (your own bars). */
  insets(insets: { top?: number; right?: number; bottom?: number; left?: number }): TouchPad;
  /** Gone for good. */
  remove(): void;
}

export interface TouchKit {
  /** A stick and buttons over the game, drawn by the SDK in its frame; mapped to keys, they send real keydown and keyup
      events, so a keyboard game plays on a phone with one line. */
  controls(options?: TouchOptions): TouchPad;
  /** Whether this is a touch device (its main pointer a finger: a phone or a tablet). */
  device(): boolean;
}

/* ---------- builds (docs: /docs/sdk#build) ---------- */

/** The build a reload gives this player, beside this page's. */
export interface LiveBuild {
  /** The game's live build (its testers' build for a tester), or null for a game with no build on PlayerTwo. */
  id: string | null;
  /** Its version: the name it was sent with, or its number in the game's builds. */
  version: string | null;
  /** Whether it is newer than the build this page loaded: p2.reload() at a safe moment brings it. */
  newer: boolean;
}

export interface Builds {
  /** The build this page loaded from PlayerTwo; null on your own site, in the desktop app and on localhost. */
  readonly id: string | null;
  /** The live build and whether it is newer than this page's. Never rejects: offline or off PlayerTwo's builds it is
      { id: null, version: null, newer: false }. */
  live(): Promise<LiveBuild>;
  /** Calls fn once for each newer build that goes live while the page is open (PlayerTwo is asked every five minutes
      while the page is seen, as it comes back into view, and at once when a match is refused with "old-build").
      Returns a function that stops it. */
  onNewer(fn: (build: { id: string; version: string | null }) => void): () => void;
}

export interface Haptics {
  /** Whether this browser can vibrate: false on iPhone and iPad (no browser vibration there) and most computers. */
  readonly supported: boolean;
  /** A short tap (10 ms). Whether the browser took it. */
  tap(): boolean;
  /** A buzz of `ms` (1 to 1000; 40), or a pattern [on, off, on, ...]. */
  pulse(ms?: number | number[]): boolean;
  /** Any buzz stopped. */
  stop(): boolean;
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
    /** The name it is drawn from: the same name, the same critter, everywhere on PlayerTwo. */
    face: string;
    /** Its box: 18 pixels a side. */
    size: number;
    /** The colour of the tile it stands on in PlayerTwo's own pages. */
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

/** One of the player's things from PlayerTwo's shop in the Plaza (p2.items.list). */
export interface Item {
  key: string;
  name: string;
  kind: "skin" | "avatar" | "wear" | "emote" | "effect" | "frame" | "colour" | "ring";
  tier: "common" | "rare" | "epic" | "legendary" | "mythic" | "divine";
  /** Where it goes: head, face, neck or back for a wearable; skin, avatar, effect, frame (what the moments a player
      shares on PlayerTwo wear, earned, never sold: "crew-frame"), ring (a card frame round their critter wherever their
      name shows on PlayerTwo) or colour (their name's colour there); none for an emote. */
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

/** Travel to other games on PlayerTwo, with the player's party. In PlayerTwo's player on the web; elsewhere each
    rejects with code "no-travel". */
export interface Travel {
  /** To another game, by its address (playertwo.plus/game/<slug>): it is given p2.params (yours, then `from`, this
      game's address, and `place`). Resolves as the player goes; this page is closed after. */
  to(slug: string, options?: { params?: Record<string, string>; place?: string }): Promise<{ to: { slug: string; title: string }; params: Record<string, string> }>;
  /** Back to the Plaza, where every game on PlayerTwo has its screen. */
  home(): Promise<{ to: { slug: null; title: string; url: string } }>;
  /** The doors to show in your own menu: where the party is, the games friends are in, the player's recent ones, the
      busiest (up to 12). */
  links(): Promise<{ home: { title: string; url: string }; links: Door[] }>;
}

/* ---------- the SDK ---------- */

/** What PlayerTwo.init() answers: who is playing, and every call. */
/** p2.track's data: up to 12 keys (a letter, then up to 31 letters, digits, _ and -), each text (cut to 120
    characters), a finite number or true/false; anything else is left out. */
export type TrackData = Record<string, string | number | boolean>;

/** Your game's errors, in your studio's analytics and for your agent (GET /api/v1/agent/games/<slug>/events). The
    page's uncaught errors and unhandled rejections are caught by themselves from the moment the SDK loads. Ten a page
    load, each message and place once. */
export interface Errors {
  /** Stop catching them for this page (report still sends). */
  off(): void;
  /** Report one by hand: an Error (or its message), and where in your game, in your own words (up to 40 characters). */
  report(error: unknown, where?: string): void;
}

/** Bug reports: what your game says of where the player is, sent with every report they file from PlayerTwo's player
    beside the SDK's black box (console, failed loads, frames, events) and the last 20 seconds of play. */
export interface Bugs {
  /** Up to 30 keys, each a string (up to 200 characters), a number or a boolean; null takes a key away, and
      context(null) all of them. Kept on the device: sent only with a report. */
  context(values: Record<string, string | number | boolean | null> | null): void;
}

/** A feed's last good answer, as PlayerTwo fetched it: when (null before its first good fetch), its HTTP status, and its
    JSON as it came (or its text). */
export interface FeedAnswer<T = Json> {
  at: number | null;
  status: number | null;
  body: T | string | null;
}
/** A feed of items (its `items` names a list in the answer): each item, and its signature, the hex HMAC-SHA256 of
    JSON.stringify(item) keyed with the feed's key (its 64 hex characters as text); null for a feed that isn't signed.
    Relay an item and its sig to your room, and check it there with the key in your room.js. */
export interface FeedItems<T = Json> {
  at: number | null;
  items: { item: T; sig: string | null }[];
}

/** Outside data PlayerTwo fetches for your game on a clock (set up by your agent: PUT /api/v1/agent/games/<slug>/feeds/<name>). */
export interface Feeds {
  /** The feed's last good answer. Rejects with code unknown-feed (404), or no-feeds in the PlayerTwo app for now. */
  get<T = Json>(name: string): Promise<FeedAnswer<T> | FeedItems<T>>;
}

/** What an API answered a call with a secret: its status (a 2xx) and its JSON as it came, or its text (with the call's
    pick, that part, or null). A signed call also carries `call`, `player` (the game's id for the player it was made
    for), `at` (ms) and `sig`: the hex HMAC-SHA256 of this answer without sig, as JSON, keyed with the call's key (its 64
    hex characters as text). Relay it to your room, which checks it with checkFeedItem(key, { status, body, call, player,
    at }, sig). */
export interface CallAnswer<T = Json> {
  status: number;
  body: T | string | null;
  call?: string;
  player?: string;
  at?: number;
  sig?: string;
}

/** Outside APIs PlayerTwo calls for the player with a secret your game never holds (set up by your agent:
    PUT /api/v1/agent/games/<slug>/calls/<name>). For players signed in to PlayerTwo, and your team in test mode. */
export interface Calls {
  /** Make one: `data` holds exactly the call's inputs. Rejects with code guest, no-such-call (404), paused (409),
      unknown-input, missing-input, bad-input (422), too-many (429; e.per "minute" | "day", e.retryAfter seconds),
      cap-reached (429; e.until ms), upstream (502; e.upstream: the API's status), upstream-timeout (504),
      upstream-too-big, upstream-unreachable, upstream-not-json (502), secret-lost (503), or no-calls in a PlayerTwo
      app from before them. */
  run<T = Json>(name: string, data?: Record<string, string | number | boolean>): Promise<CallAnswer<T>>;
}

export interface P2 {
  env: Env;
  /** "ios" while the game plays in PlayerTwo's iPhone app, else null. There p2.store.buy and p2.store.pay open the app's
      own pay sheet, paid from the player's Balance; donations, ads, notifications, travel and the shop screen
      (p2.store.open rejects "no-store") answer as off. Never send the player to a price on the web from inside it
      (Apple's rule 3.1.1). "desktop" in a desktop game made with web tech that the PlayerTwo app started, its calls
      going through the app's bridge (store.buy and store.pay open PlayerTwo's sheet in the app; nothing sells offline). */
  app: "ios" | "desktop" | null;
  player: Player | null;
  game: Game | null;
  /** The game's studio and the player's id for every game of it, with saves they share (docs: /docs/sdk#studio). Null
      (or absent, before playertwo-sdk 0.2.21) where PlayerTwo doesn't say it: the app on a computer, an older player
      page. Fall back to the game's own data then. */
  studio?: Studio | null;
  /** True while its developer (or an admin) plays. */
  test: boolean;
  /** True in a demo: demos earn no trophies. */
  demo: boolean;
  /** True for a guest: playing without a PlayerTwo account (in Instagram's browser, or a card on X). Nothing is sold to
      a guest (the store's calls reject "guest"): ask them to sign up with signUp(). Their trophies and bests are kept for
      them until they sign in (answered with guest: true). */
  guest: boolean;
  /** Asks a guest to sign up to PlayerTwo, on PlayerTwo's own card, with your reason (`why`, up to 80 characters: "To
      buy the Gold Pack"). In PlayerTwo's player: { ok: true } as they press Sign up (your last saves are asked for,
      the game closes, and it opens again for them signed in, their play theirs), or { ok: false, reason: "cancelled" }.
      In a card on X: the card's own Continue on PlayerTwo comes up, { ok: true, card: true }. Rejects with code
      "not-guest" (they have an account), "busy", "no-sign-up" or "offline". */
  signUp(options?: { why?: string }): Promise<SignUpAnswer>;
  /** The invite params the player came with (a join link, or a friend's Join), or null. */
  params: Record<string, string> | null;
  /** Who brought the player to your game, or null (docs: /docs/sdk#brought): a player new to it who came through a
      friend's clip or a friend's link with ?ref=, guests included, from their first session. In PlayerTwo's player on
      the web; on localhost with PlayerTwo.init({ local: { brought: true } }). */
  brought: Brought | null;
  /** Any call by its name (the helpers are these). */
  call<T = unknown>(method: string, args?: unknown[]): Promise<T>;
  me(): Promise<Me>;
  /** Who is playing, for your own servers: a JWT signed by PlayerTwo (RS256, typed "p2-id"), ten minutes. */
  identity(): Promise<string>;
  /** A link to your game on PlayerTwo that opens it with these params (up to 16 strings, 512 bytes). */
  invite(params?: Record<string, string>): Promise<string>;
  /** (2026-12-14) Reports a player of the game to PlayerTwo's moderators, by their id for it (a room's player.id), with
      what is wrong (`reason`, up to 40 characters kept) and what they said as your game has it (`text`, up to 500):
      for your game's own chat. Rejects with code guest, unknown-player, self or too-many (20 a player a day, 200 a
      game an hour). Room code has room.report. */
  report(playerId: string, options?: { reason?: string; text?: string }): Promise<{ reported: boolean }>;
  /** (2026-12-19) Friend requests inside your game (docs: /docs/sdk#friends), as the player's profile page sends them. */
  friends: Friends;
  trophies: Trophies;
  addons: Addons;
  /** What the game sells inside itself: consumables, items and skins, mods, packs made in its studio, or charges its
      own server makes at its own prices. */
  store: Store;
  /** Donations to the game's developer, when its studio put them inside the game. */
  donate: Donate;
  camera: Camera;
  creator: Creator;
  /** Music while they play: radio, songs, their files, their YouTube. PlayerTwo's page plays it, not the game. */
  music: Music;
  moments: Moments;
  clips: Clips;
  /** Ads PlayerTwo shows over the game when the game asks: rewarded ones and breaks. */
  ads: Ads;
  /** Notifications from the game's server, to players who said yes. */
  notify: Notify;
  /** The device: a quality tier and what it was worked out from. */
  device: { get(): Promise<DeviceInfo> };
  /** The screen on a phone: edges(true) takes the whole screen, under the notch, the rounded corners and the home bar,
      for a game that keeps its own buttons clear of them; `insets` are how many CSS pixels of each of your frame's sides
      are under them (turned with your game). Ask again as your page resizes. { edges: false }, every inset 0, on a
      computer, a tablet, or outside PlayerTwo's player. */
  screen: { edges(on?: boolean): Promise<{ edges: boolean; insets: { top: number; right: number; bottom: number; left: number } }> };
  /** On-screen controls for phones and tablets (docs: /docs/sdk#touch): a stick and buttons, shown on a touch device. */
  touch: TouchKit;
  /** Vibration where the browser has it (docs: /docs/sdk#haptics); nothing, quietly, on iPhone and iPad. */
  haptics: Haptics;
  /** This page's build and the live one (docs: /docs/sdk#build): onNewer tells you when to p2.reload(). */
  build: Builds;
  /** Opens your game again on its live build (a page's address is signed for the build it loaded): its saves go first.
      Call it at a safe moment. { reloading: false, reason: "too-soon" } within two minutes of the last one. */
  reload(): Promise<{ reloading: true } | { reloading: false; reason: "too-soon" }>;
  stats: Stats;
  scores: Scores;
  saves: Saves;
  /** The line friends see, and with { join } what they join the player with. */
  presence: { set(status: string | null, options?: { join?: Record<string, string> }): Promise<unknown> };
  /** The player's PlayerTwo party, to play together: the leader decides (docs: /docs/sdk/travel#party-play). */
  party: {
    /** The party for your game, or null when the player isn't in one (or is a guest). Ids are each one's for your game. */
    get(): Promise<PartyInfo | null>;
    /** The leader in your game now and what their game joins friends with (p2.presence.set's join), or null. */
    lead(): PartyLead | null;
    /** Told as the leader's pick changes (null: the leader left your game). Says how to stop listening. */
    on(type: "lead", fn: (lead: PartyLead | null) => void): () => void;
  };
  loading: {
    /** Your game has loaded: PlayerTwo's loading watch stops, and Analytics counts the visit as ready. */
    done(): Promise<unknown>;
    /** How far your loading is, 0 to 1 (1 ends it like done(), without counting it as ready). Fire and forget: kept on
        the page, never sent; when it stops moving for 20 s, the Player tells the player and its report says where. */
    progress(fraction: number): void;
  };
  /** start(): play begins (a round, a level, a run). Left unsaid, the player's first key, pointer, touch or gamepad
      press once the game is on screen counts as an inferred start in Analytics, until your game says start() itself.
      won(): the player won (a match, a level, a run); made(what): they made something of their own in your game ("a
      character" when unsaid; up to 24 characters). For a guest, PlayerTwo's card asks them to sign up to keep it, once
      a session; nothing for a player with an account. Fire and forget. */
  gameplay: { start(): Promise<unknown>; stop(): Promise<unknown>; won(): void; made(what?: string): void };
  /** A moment your game names itself (a lowercase letter, then up to 31 lowercase letters, digits and _), with data:
      kept in your studio's analytics. Fire and forget: never throws, never waits; 200 a page load. */
  track(name: string, data?: TrackData): void;
  /** Your game's errors: caught by themselves, or reported by hand. */
  errors: Errors;
  /** Bug reports: where the player is, in your game's words (p2.bugs.context). */
  bugs: Bugs;
  /** Outside data PlayerTwo fetches for your game, each item signed for your room code to check. */
  feeds: Feeds;
  /** Outside APIs PlayerTwo calls for the player, with a secret your game never holds. */
  calls: Calls;
  /** Multiplayer with no server of your own. */
  rooms: Rooms;
  /** Who the player is, to dress your game's character with: their critter as pixels and as a 3D model, and what they
      wear. */
  avatar(): Promise<Avatar>;
  /** What the player has from PlayerTwo's shop in the Plaza (avatars, skins, wearables, emotes, effects), and what
      they have on: a game can dress its own character in them. */
  items: { list(): Promise<Item[]> };
  /** Travel to other games on PlayerTwo, with the player's party. */
  travel: Travel;
  /** Whether a small live picture of the game goes to the Plaza's screens while it is played here (PlayerTwo does
      it; the player can stop it). */
  onAir: boolean;
  /** PlayerTwo's own layer over the game opened (true) or closed (false). */
  on(type: "overlay", fn: (open: boolean) => void): () => void;
  /** A friend request came for the player while they play (heard within about 15 s; PlayerTwo's player also shows its
      own small toast). Requests from before you listened are in p2.friends.requests(). */
  on(type: "friend-request", fn: (request: FriendRequest) => void): () => void;
  /** A new friend: the player accepted (in your game, PlayerTwo's toast or People), or someone accepted theirs. */
  on(type: "friend-added", fn: (friend: GameFriend) => void): () => void;
  /** An ad PlayerTwo shows over the page (p2.ads) began (true) or ended (false); the game's sound is off meanwhile. */
  on(type: "ad", fn: (showing: boolean) => void): () => void;
  /** The player is about to close the game: what you keep should go now (a promise is waited for). */
  on(type: "flush", fn: (closing: true) => void | Promise<unknown>): () => void;
}

/** window.PlayerTwo. */
export interface PlayerTwoGlobal {
  readonly v: 1;
  /** Certain once init has settled; "disabled" turns "p2" if PlayerTwo is found late (PlayerTwo.on("ready")). */
  env: Env;
  /** Finds PlayerTwo once: every call answers the same promise, and the first call's options are the ones used. */
  init(options?: InitOptions): Promise<P2>;
  /** Settles once init has been called and PlayerTwo found, or not; a new promise, resolved with p2, once found late. */
  readonly ready: Promise<P2>;
  /** (from 2026-12-14) PlayerTwo found after init gave up: in a frame of PlayerTwo's, the SDK goes on saying hello in the
      background (2 s after, then twice as long each time up to once a minute, 10 minutes at most), and once the
      player's page answers, PlayerTwo.env turns "p2", init and PlayerTwo.ready answer p2 from then on, and `fn` is
      called with it, once. Called a moment after on() when it already was; never when init itself found PlayerTwo.
      Says how to stop listening. Throws bad-handler for another type or no function. */
  on(type: "ready", fn: (p2: P2) => void): () => void;
  /** On localhost, in a tab in the stand-in's party (?p2-party or local.party): "lead" takes the lead, "leave" leaves
      the party, "join" comes back. Says the party as this tab now sees it. */
  local?: { party(how: "lead" | "leave" | "join"): PartyInfo | null };
  /** On the game's old site (an origin listed in its studio's Where it played before), with no init: hands PlayerTwo
      the player's progress, up to 8 saves and 1 MB in all, for a one-time code and a link (docs: /docs/sdk#saves-import).
      Rejects with origin-not-listed, unknown-game, empty, too-big, too-many-saves, too-many-keys, too-many-transfers or
      offline. */
  transfer(options: TransferOptions): Promise<TransferMade>;
}

declare global {
  /** PlayerTwo's SDK, from https://playertwo.plus/sdk/v1.js (on PlayerTwo, already in the page). */
  var PlayerTwo: PlayerTwoGlobal;
}

/** Where the SDK is loaded from when the page doesn't have it. */
export const SDK_URL: string;
/** Where it is looked for, in turn: SDK_URL (playertwo.plus). */
export const SDK_URLS: readonly string[];

/** window.PlayerTwo, loading the script from `src`, else from each of SDK_URLS in turn, if the page doesn't have it. */
export function load(src?: string): Promise<PlayerTwoGlobal>;

/** PlayerTwo.init(options), loading the SDK first if the page doesn't have it. */
export function init(options?: InitOptions): Promise<P2>;

/** PlayerTwo.transfer(options), on the game's old site, loading the SDK first if the page doesn't have it. */
export function transfer(options: TransferOptions): Promise<TransferMade>;

/** PlayerTwo.on("ready", fn), loading the SDK first if the page doesn't have it: fn(p2) once PlayerTwo is found after
    init gave up. Says how to stop listening (before the SDK has loaded too). */
export function on(type: "ready", fn: (p2: P2) => void): () => void;

declare const sdk: { init: typeof init; load: typeof load; transfer: typeof transfer; on: typeof on; SDK_URL: string; SDK_URLS: readonly string[] };
export default sdk;
