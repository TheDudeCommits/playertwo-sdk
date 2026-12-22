---
name: playertwo-maps
description: Plans and tests a level as numbers before it is dressed. Covers scale, routes and loops, sight lines, spawn points, landmarks, cover, reachable goals and views that aren't empty. Use when laying out a map, arena, track or open world, when players get lost, stuck or shot at spawn, when a place feels empty or cramped, or before adding art to a level.
license: MIT
---

# Maps

Build it grey, walk it, measure it, and only then dress it. Art hides a bad map from you and never from the player.

## 1. Fix the scale first

Everything is measured against the player's body and how fast it moves. Put those in the file as constants and derive the
rest.

| Thing | Third person | First person |
| --- | --- | --- |
| door, wide x high | 1.4 x 2.4 m | 1.2 x 2.2 m |
| corridor for one | 2 m | 1.6 m |
| corridor for a fight | 4 to 5 m | 3 m |
| ceiling | 3.5 m or no ceiling: the camera needs it | 2.8 m |
| step without a jump | 0.3 to 0.4 m | the same |
| low cover | 1.0 to 1.1 m | the same |

Real sizes feel cramped behind a third-person camera, so give rooms about a third more. Stand a 1.75 m grey person in every
room and leave it there while you work.

Measure distances in seconds, not metres: at 5 m/s, 100 m is 20 s. Something should happen every 10 to 20 seconds of
walking.

## 2. The layout on one page

Draw places as dots and ways as lines, before any geometry.

- Every important place has at least two ways in. A single way in is a door someone will stand in.
- Loops, not branches. A dead end holds something worth the walk back.
- Three ways between two bases with different characters: short and open, long and safe, narrow and high.
- Each place has one landmark that can be seen from the next one, and no two alike. Test: from a screenshot anywhere, say
  where you are and which way is the goal.
- Light, slope and lines in the ground point the way. If you need an arrow, move a wall.

## 3. Test it as numbers

[helpers/reach.mjs](helpers/reach.mjs) walks the map with a body of the right width and step height, with no renderer:

```js
import { walk, tightest, sees } from "./helpers/reach.mjs";
const map = { min: [-60, -60], max: [60, 60], height: groundHeight, solid: isWall };     // the game's own functions
const r = walk(map, { from: spawnA, goals: { flag, bridge, spawnB }, body: 0.35, step: 0.35 });
console.log(r.ok, r.goals, r.lost);                 // metres to each goal, and what can't be reached
console.log("narrowest way:", tightest(map, { from: spawnA, goals: { flag } }), "m");
```

Read the same functions the game uses. A copy drifts: a set of our test scripts measured a ring of 6.2 m while players
fought in one of 6.5.

| Check | Pass |
| --- | --- |
| every goal and pickup can be reached, from every spawn | all |
| ground that is open but can't be reached | under 2%, or on purpose |
| narrowest way on a main route | twice the body, more with a crowd |
| travel from each side to the middle | equal within 5% |
| gaps between solids | none between 0.1 and 0.6 m: players see a way and get stuck |
| a target under the ground, under water, inside a hill | none |

One of our missions started the player 7 km out, so the edge of the map took the controls at once. A check of "start is
inside the play area" is one line.

## 4. Sight lines

- Longest open line for a fight with guns: 1.5 times the range where a good shot still feels fair. Break longer ones with
  something solid, not with fog.
- No spawn sees another spawn, or any place an enemy can stand within the first 3 seconds of walking.
- No spot sees more than two of the main ways at once.
- High ground gives sight and costs safety: it can be reached from behind.

`sees(a, b, solidAt)` answers for two eyes. Run it from each spawn against a grid of standing places.

## 5. Spawns

- Leave 0.6 m or more of free space around the player, on ground flatter than 10 degrees, facing the way out or the action.
- Two or more ways out of sight of the enemy.
- Choose a spawn when it is needed: furthest from enemies, not seen, not the last one used. Then two seconds of safety
  that end with the first attack.
- Nothing attacks in the first few seconds, unless the game is about that.

## 6. No empty views

Players notice emptiness before they notice detail. Test for it: stand at each spot a player can stand, look eight ways,
cast a coarse fan of rays in each picture (32 across, 8 down, from the horizon to about 24 degrees below it), and mark a
column bare when 3 of its 8 rays hit plain ground between 8 and 200 m. Flag a view with over 8% bare columns, and fix it
with a rise, a path, a wall, a group of things of three sizes.

Prove the check first. Ours reported a clean map because it skipped every mesh with "terrain" in its name, and the bare
ground was called that.

## 7. Walls and the camera

- Keep fights off the edges. Place what players want in the middle third, and let enemies prefer it.
- For a third-person camera, test a full circle of camera places at each standing spot. None may be inside a solid.
- The outer edge looks like an edge: a cliff, water, a wall. An invisible wall at an open field feels like a fault. If you
  must have one, warn before it, then turn the player gently.
- Collision on the ground uses the same points and the same triangles as the picture. Different diagonals in one square of
  ground put feet several centimetres in or out.

## 8. Dress it, then test it again

Art breaks maps. Bushes block shots, a new crate closes a gap, a railing makes a slit. After every pass run section 3
again, and `playertwo-scene-check` for floating, sunken and flickering pieces.

Large, medium, small: one big shape a place, three to five middle ones, small ones in groups near them. Spread evenly,
small things look like litter.

## Before you call it done

- [ ] `walk()` passes from every spawn, on the dressed map.
- [ ] Sides equal within 5% in travel, and within the margin in win rate (see `playertwo-depth`).
- [ ] No spawn seen from an enemy's early places.
- [ ] A new player, given no arrows, reaches the goal without stopping to ask.
- [ ] Ten screenshots at random standing spots: none empty, each says where you are.
