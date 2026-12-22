---
name: playertwo-physics
description: Makes a world solid and predictable. Covers collision that matches the picture, character controllers, slopes and stairs, fast bodies that don't tunnel, vehicles, falls and ragdolls. Use when bodies pass through things, stick, jitter, launch, sink or stop on nothing, when stairs or slopes feel wrong, or when choosing between a physics engine and your own controller.
license: MIT
---

# Physics

Solid means three things: what looks solid stops you, what looks open lets you through, and the same press gives the same
result every time.

## 1. The step

Fixed step, always: 60 a second, or 120 for fast vehicles, with the picture drawn between the last two steps.

```js
const STEP = 1 / 60;
let owed = 0;
export function advance(world, seconds) {
  owed = Math.min(owed + seconds, STEP * 5);        // after a freeze: catch up a little, never spiral
  while (owed >= STEP) { world.before = world.now; world.now = world.step(world.now, STEP); owed -= STEP; }
  return owed / STEP;                               // how far to draw between before and now
}
```

Check: the same inputs at 30, 60 and 144 pictures a second end in the same place, to the millimetre.

## 2. What stops you is what you see

- Hold the two worlds against each other. From a grid of points, cast each ray twice, into the drawn triangles and into the
  solid shapes. List every ray whose two answers are over 5 cm apart, and look at the ten worst.
- Shapes are simple: boxes, capsules, convex hulls. The ground uses the picture's own points and triangles.
- A fighter has one capsule for walking and one for each limb a blade can meet.
- Give yourself a drawing of the collision world on a key, on top of the picture. You will use it every day.
- When something stops in empty air, ask what is there. One flyer of ours halted two metres short of its target; a blocker
  meant for walkers was forty metres high and invisible. Write a helper that lists every solid at a point.

## 3. The character controller

Don't use a rigid body for a hero. Use a capsule you move yourself: sweep, stop at the first thing, slide along it, up to
four times a step.

| Setting | Start with |
| --- | --- |
| capsule | radius 0.3 to 0.35 m, height 1.75 m |
| skin (gap kept to walls) | 0.01 to 0.02 m |
| step up | 0.3 to 0.4 m |
| steepest walk | 45 to 50 degrees |
| stick to the ground going down | up to the step height, only when it was on the ground and isn't jumping |
| gravity | 1.5 to 2.5 times real; more on the way down |
| late jump | still allowed 80 to 120 ms after leaving an edge |

- **Order in a step:** read input, choose the wanted speed, move by sweeping, find the ground, then anything that forces a
  position. Safety rules go last. One of our games ran its "pull up before the ground" rule before the rule that turns you
  round at the map's edge, and the second flew planes into hills.
- **Corners:** when a slide would push into a second wall, move along the line where both meet, or stop. Otherwise you get
  shaking.
- **Stairs:** collide with a ramp, draw the steps, put the feet on the steps (see `playertwo-characters`).
- **Moving floors:** add the floor's movement first, then the player's own.

## 4. Pushing changes speed

If you fix an overlap by moving a body, the next step sees that move as speed. A pull of ours moved a spear's end 0.75 m a
tick, and it flew off. Two safe ways:

- Move the position, and take the same move out of the remembered speed.
- Or change only speeds, with a limit, and let the step move the body.

Say who owns each part. When two systems both place the feet, each corrects the other for ever. One owner and a speed limit
took our count of impossible speeds (over 25 m/s) from 778 to 0.

Check: log the fastest point of every body, each step. Any speed no person or machine could have is a fault, even if
nobody saw it.

## 5. Fast things

A body that moves further in a step than half its own size can pass through a wall. Sweep it: test the whole path from the
last place to this one.

- Keep the place it had **before** any other correction in this step. We rebuilt the start of a path after bodies had
  been pushed apart, and a wave passed over ships without touching them.
- Bullets, blades, dashes, falling bodies and doors all need it.

Check: fire a thousand at a wall 5 cm thick, at every angle. None gets through.

## 6. Vehicles

- Start with a model you can tune: springs at each wheel by a ray, grip along and across the tyre, a curve from slip to
  grip. A full simulation is harder to drive and harder to fix.
- Steering angle falls with speed. A key press reaches full lock over 0.15 to 0.3 s and returns faster.
- Help quietly: a little turn toward the road, a little less spin. Test with help off as well.
- Low centre of mass. Add a push down with speed.
- Never cut the player's control to nothing after a hit. One of ours could fall to 45% of it, and it felt like none; the
  floor is now 78%, and the damage still shows.

Check: the same bot drives ten laps. Lap times within 1%, never upside down, never stuck for over 3 s.

## 7. Falls and ragdolls

A body blended to the floor falls like a board, in one or two frames. A fall takes time: about 0.6 s from the blow to
sitting, 0.9 to lying, for a grown person.

- Start the ragdoll from the drawn pose **and** the drawn speed of each limb. From rest, a runner drops straight down.
- Limits on every joint, and more damping than you expect.
- Bone lengths never change. Ours stretched by a third in falls before they were held; measure the worst stretch over the
  whole fall and aim under 3%.
- Mix in some muscle: arms reach for the ground, the head stays up.
- Put it to sleep when all of it has moved under 1 cm in half a second. A twitching body on the floor ruins the scene.
- Don't let a held joint give speed to a weapon. When we held joints by moving points, blades picked up
  that speed, and the middle wound grew more than four times as strong.

## 8. An engine or your own?

Stacks, debris, vehicles with many parts: use an engine (Rapier runs well in a browser). A platformer, a fighter, a shooter
with a capsule: your own sweeps are smaller, quicker to load, and give the same answer everywhere, which netplay needs (see
`playertwo-netplay`).

With an engine: metres and kilograms, nothing under 5 cm or over 100 m if it moves, and one heavy thing never rests on a
light one.

## Before you call it done

- [ ] Same end place at 30, 60 and 144 pictures a second.
- [ ] Rays into the drawn and the solid world agree to 5 cm.
- [ ] A bot pushes into every wall, corner and stair for ten minutes: never stuck, never through, never under the ground.
- [ ] No impossible speed in an hour's log.
- [ ] A thousand fast shots at a thin wall, none through.
