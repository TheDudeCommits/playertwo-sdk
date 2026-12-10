---
title: "Travel and avatars · PlayerTwo"
url: https://playertwo.plus/docs/sdk/travel
description: "PlayerTwo's SDK for travel and avatars: dress your game's character as the player's own critter, and send players and their party to other games on PlayerTwo (playertwo.plus) through doors in your game."
source: PlayerTwo (https://playertwo.plus), made from the page itself
---

Documentation · Game SDK · Travel

# Travel and avatars

Every player on PlayerTwo has a critter, the same one everywhere. `p2.avatar()` gives it to your game, as pixels and as a 3D model, so your character can be theirs. `p2.travel` puts doors in your game: through one, the player (and their party) goes on to another game on PlayerTwo, or back to the Plaza. Both are opt-in: a game that uses neither is as it was. Back to [the game SDK](https://playertwo.plus/docs/sdk).

1. **Your game opens a door** `p2.travel.to("hoop-it")`: its last saves go up, as they do when the player closes it.
2. **PlayerTwo swaps the game** In the same player, with no new page: the next game opens, given where the player came from.
3. **The party follows** Members playing with the leader are asked to follow, and the party is called to the game.

## The avatar

`p2.avatar()` says who is playing, to dress your character with: their name and level, their critter, and what they wear. It never says their email or anything about their balance, as nothing in the SDK does.

```
const me = await p2.avatar();
// {
//   id: "Xq3...",  handle: "amber", name: "Amber", level: 7, picture: null,
//   critter: { face: "amber", size: 18, tile: "#1c1a26",
//              pixels: [[6, 3, "#f2c14e"], [7, 3, "hsl(40, 85%, 62%)"], ...],
//              model: "https://playertwo.plus/api/v1/critters/amber.glb" },
//   worn: [],
// }
```

- **The critter** is drawn from its `face` (their handle, unless they picked another): the same name always gives the same critter, on every page of PlayerTwo and in every game. Its `pixels` sit in an 18 by 18 box, from its top left; colours are CSS.
- **`worn`** is what they have on from the shop in the Plaza: each `{ key, name, slot, model, picture }`, the picture an SVG of it, the model none yet.
- Ask once a session: the critter only changes when the player picks another face.

### Drawing the pixels

A 2D game

```
// the critter on a canvas, crisp at any size: one rectangle a pixel
function drawCritter(ctx, critter, x, y, size) {
  const u = size / critter.size;
  for (const [px, py, colour] of critter.pixels) {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x + px * u), Math.round(y + py * u), Math.ceil(u), Math.ceil(u));
  }
}
drawCritter(ctx, me.critter, 24, 24, 72);
```

### What they have from the shop

`p2.items.list()` lists everything the player has from PlayerTwo’s shop in the Plaza (avatars, skins, wearables, emotes, effects, and frames: `kind` and `slot` `"frame"`, what the moments they share on PlayerTwo wear, earned and never sold, so far only The Crew, `crew-frame`, for three friends who joined through their shares; name colours, `kind` and `slot` `"colour"`, and card frames round their critter, `"ring"`, which show beside their name on PlayerTwo), each with whether they have it on, so your game can dress its own character in them or let them choose. A name colour’s and a card frame’s `picture` is a small SVG of it.

```
const items = await p2.items.list();
// [{ key: "halo", name: "Halo", kind: "wear", tier: "legendary", slot: "head", worn: true, number: null,
//    picture: "https://playertwo.plus/api/v1/items/halo/picture" }, ...]
const hat = items.find((i) => i.worn && i.slot === "head");
```

### The 3D model

`critter.model` is the same critter as the Plaza draws it, in 3D: a glTF binary (.glb), each pixel a cube 7 cm a side, standing on the origin and facing +Z, coloured by its vertices, a few thousand triangles. Anyone may fetch it, from anywhere, and it never changes, so cache it as long as you like.

three.js

```
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const { scene: critter } = await new GLTFLoader().loadAsync(me.critter.model);
critter.traverse((o) => { if (o.isMesh) o.material.vertexColors = true; });
critter.position.set(0, 0, 0);   // it stands on the origin, facing +Z, about 0.9 m tall
world.add(critter);
```

## Travel

### Through a door

`p2.travel.to(slug, { params, place })` sends the player to another game by its address on PlayerTwo (playertwo.plus/game/_slug_). `p2.travel.home()` sends them back to the Plaza. Each resolves as the player goes: PlayerTwo’s player sends your game’s last saves up, closes it, and opens the next game in its place.

Your game

```
// a door in your lobby: the player goes on to Hoop It, and their party with them
doorButton.onclick = () => p2.travel.to("hoop-it", { params: { mode: "pickup" }, place: "court" });

// back to the Plaza, where every game on PlayerTwo has its screen
homeButton.onclick = () => p2.travel.home();
```

- The game gone to plays as it would from its page: a free game they don’t have yet asks to be added, and a paid one they don’t own offers its demo, or Buy.
- `params` are invite params: up to 16 strings, 512 bytes in all, with `from` and `place`.
- Refused: `no-game` (there is none at that address), `not-out`, `not-playable` (it isn’t played in PlayerTwo’s player), `same-game`, `bad-params`, and `no-travel` where there is nowhere to send the player (below).

### Arriving

The game reached gets your params as `p2.params`, with `from`, your game’s address, and `place`, if you named one. A game without the SDK finds them in its address’s query, as it finds a join link’s.

The game reached

```
const p2 = await PlayerTwo.init();
if (p2.params?.from) {
  // came through another game's door: p2.params.from is its address on PlayerTwo
  toast(`Welcome from ${p2.params.from}`);
  if (p2.params.place === "court") goToCourt();
}
```

> Treat `p2.params` as you treat anything in an address: anyone can make a link with any params.

### A door menu

`p2.travel.links()` fills a menu of doors: the Plaza, then up to 12 games, in this order: where the party’s leader is, the games the player’s friends are in now, the ones they played lately, then the busiest. Only games played in PlayerTwo’s player, out and listed, never yours, never one with sexual content or nudity unless the player said they are 18 or older, nor one with a label they hide.

```
const { home, links } = await p2.travel.links();
// home:  { title: "The Plaza", url }
// links: [{ slug, title, tagline, art, players, friends: [{ handle, name }], why, free, owned }, ...]
menu.add(home.title, () => p2.travel.home());
for (const d of links) menu.add(d.title, () => p2.travel.to(d.slug), { art: d.art, note: d.friends.length ? `${d.friends[0].name} is here` : `${d.players} playing` });
```

### The party

A party moves as one, and its leader decides (from 2026-11-20). When the leader goes into a game, by a door, the Plaza or the store, every member playing or standing in the Plaza is told in PlayerTwo’s own bar, “_Amber_ went into Hoop It. Following...”, and three seconds later goes there too (their game’s last saves first), unless they press Stay here for that one move; the leader going back to the Plaza takes them back the same way. They land where the leader is, with what the leader set friends to join them with there (`p2.presence.set(text, { join })`), and `p2.params.from` their own last game. Members elsewhere on PlayerTwo are called to the game, as the leader’s “Join my game” calls them. Nothing in your game is needed for this.

### Playing together

```
const party = await p2.party.get();   // null: not in one
// { id, me: { id, leader }, leader: { id, handle, name }, members: [{ id, handle, name, leader, here }] }
if (party && !party.me.leader) {
  showWaiting(`${party.leader.name} picks the game`); // the leader decides: no menu of your own
  const go = (lead) => lead?.join && joinWhatTheLeaderPicked(lead.join);
  go(p2.party.lead() ?? { join: p2.params });                // what you came in with
  p2.party.on("lead", go);                                  // and every pick after (null: the leader left)
}
// the leader's game: say what friends join with, each time they pick a mode or open a room
p2.presence.set("Playing Duel", { join: { mode: "duel", room: room.id } });
```

**Only a party that’s playing together.** `p2.party.get()` answers a party only while it is playing your game together: another of its members is in your game now, or its leader has just taken the party into it (walking in from the Plaza, through a game’s door, or with the members following) and another member is on PlayerTwo to come along. A player who opens your game by themselves, with the rest of their party elsewhere or away, gets `null` and plays alone, as anyone else. Ask once your game’s home is up, and again when the player comes back to it. And a PlayerTwo party with nothing done in it for 30 minutes (no message, nobody joining, its leader taking it nowhere, never two of its members on PlayerTwo at once) closes by itself.

Inside your game the leader decides too. `p2.party.get()` says whether the player is in a PlayerTwo party, who leads it and who of it is in your game now (`here`), each with their id for your game (the same as `room.players`’ ids). The leader’s game says what friends join it with, as it already does for invites (`p2.presence.set(text, { join })`: a mode, a room’s id or code, anything up to 8 values), each time the leader picks; every member’s game is told within a few seconds (`p2.party.on("lead", ...)`, and `p2.party.lead()` now), and joins the same: `p2.rooms.join({ room: join.room })`, or a match together (`rooms.join({ mode: join.mode, together: true })`), or the party’s own room (`rooms.party()`). A member’s game shows who picks instead of its menus. A game with no online play still has the party with it, in its voice, each playing their own.

**The player’s mix.** The party pane in PlayerTwo’s chat has Game and Party voice levels, kept on the device. The Game level turns your game’s own sound down inside its frame, whatever plays it (Web Audio, `<audio>`, `<video>`, `new Audio()`): the SDK puts one gain between each audio context and its speakers as it loads in PlayerTwo’s player, at 1 until the player moves it, and a media element plays at the volume you set times the level (reading `volume` gives yours back). An OfflineAudioContext’s rendering is left alone. Nothing in your game is needed for this.

### Where it works

- **In PlayerTwo’s player on the web**, for a game PlayerTwo hosts or serves, or one on its own site with [Connect](https://playertwo.plus/docs/sdk/connect) on.
- **In the PlayerTwo app** on a computer, and anywhere else: `travel.to` and `travel.home` reject with `no-travel`. Show your doors only when `PlayerTwo.env` is `"p2"`, and hide them if one is refused.
- **On localhost**, the stand-in says where it would have gone and stays. Its party is this browser’s tabs opened with `?p2-party` ([building without PlayerTwo](https://playertwo.plus/docs/sdk#start-local)): `p2.party` and the leader’s picks work there, to test playing together; moving between games doesn’t.

## Played with recently

A player’s profile lists who they played with in the last 14 days, to find them again, and the Party tab of the Plaza’s chat shows those of them who are in the Plaza now (with Walk to, Add friend and Message). Your game adds to it by being played:

- **Rooms:** players in the same room for a minute or more ([p2.rooms](https://playertwo.plus/docs/sdk#rooms)). The SDK says who, once a minute; only players in the same game now count.
- **Parties:** members of the same party in your game at the same time.
- **Your own server’s matches:** report them (below).

A player who keeps their activity private is never shown on anyone’s list; blocked players are never shown to each other; guests are never counted.

### Match reports

A game with its own servers reports a match when it ends, with its game key (your studio: Game keys). Name each player by their id for your game (the identity’s `sub`, as you name them for trophies: a player of your game in the last six hours), or by the identity their client sent you (`p2.identity()`, taken up to six hours past its time), or by their play session’s token. Each one’s list gets the others.

Your server

```
// your game's server, when a match ends: who was in it, by their ids for your game (the identity's sub)
await fetch("https://playertwo.plus/api/v1/sdk/server/match", {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.P2_GAME_KEY}`, "content-type": "application/json" },
  body: JSON.stringify({
    id: match.id,                                  // counted once
    minutes: Math.ceil(match.ms / 60000),
    players: match.players.map((p) => ({ id: p.p2 })),   // or { token }: an identity a client sent you
  }),
});
// { counted: 6, players: [{ id, counted: true }, { id, counted: false, why: "guest" }, ...] }
```

## Trophies across games

Two of PlayerTwo’s own trophies are earned across games, and count toward the player’s level like every other. They show on a profile once earned, never before.

_PlayerTwo's trophies across games_

| Trophy | How |
| --- | --- |
| Through five portals | Go through a door (p2.travel.to), one of the Plaza's screens, or after the party's leader, into five different games. |
| Three games with one party | Play three different games with the same party, at the same time as another of its members. |

## Reference

_The calls and their requests_

| Call | Request | Answer |
| --- | --- | --- |
| p2.avatar() | `GET /api/v1/sdk/avatar` | `{ id, handle, name, level, picture, critter, worn }` |
| p2.items.list() | `GET /api/v1/sdk/items` | `{ items }` |
| p2.travel.to(slug, { params, place }) | `POST /api/v1/sdk/travel { to, params, place }` | `{ to, params, unlocked }` |
| p2.travel.home() | `POST /api/v1/sdk/travel { home: true }` | `{ to }` |
| p2.travel.links() | `GET /api/v1/sdk/travel` | `{ home, links }` |
| p2.params.from, .place | In the player's answer to the game's hello | Strings, or none |
| A critter's model | `GET /api/v1/critters/{name}.glb` | model/gltf-binary |
| Your server: report a match | `POST /api/v1/sdk/server/match { players, minutes, id }` | `{ counted, players }` |

Every route is in the [API spec](https://playertwo.plus/openapi.json).
