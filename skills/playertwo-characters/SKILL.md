---
name: playertwo-characters
description: Makes 3D characters that stand, walk and fight without sliding, popping or passing through themselves. Covers rigs, retargeting, animation blending, foot locking, inverse kinematics and turning generated models into usable ones. Use when feet slide, limbs snap or cross, a clip looks wrong on a new body, a character floats, or when importing a generated or bought model.
license: MIT
---

# Characters

Judge characters in motion, from the camera the player has, and then with numbers. A still hides sliding, popping and
shaking. A thumbnail hides a hand inside a chest.

## 1. Take a model in

Run this list on every new model, generated or bought, before any animation. Fix it in the file, not in the game.

| Check | How | Right |
| --- | --- | --- |
| height | box of the standing pose | true metres, person 1.6 to 1.9 |
| feet | lowest point | at 0, within 1 cm |
| facing | the nose or toes | the same way for every character (three.js: +z) |
| bones | names, count, one root | your list; no bone with a scale other than 1 |
| weights | bend each joint to its limit | no torn cloth, no vertex left behind, four bones a vertex at most |
| parts | separate loose shells | no scraps floating in the hair or the feet |
| budget | triangles, pictures | about 10 to 30 thousand triangles, one or two pictures of 2048 |

Generated models often have the two legs joined at the thigh, fingers fused, and both sides painted alike. Look from four
sides at full size. If the views used to make the model disagree with each other, you get a third arm.

## 2. Put a clip on another body

- Copy turns, not positions, and copy them **relative to each rig's rest pose**. Absolute turns bend the knees sideways.
- First swing each limb so both rests point the same way. A rest with arms down needs it against a rest with arms out.
- Leave twist bones at rest. State the facing yourself: reading it from the hips was 14 degrees wrong for us, because
  fighters stand askew.
- Scale the root's travel by leg length, not by height.
- Then lock the feet and the hands again (below). Different proportions always move them.

## 3. Feet that don't slide

A planted foot doesn't move against the ground. That one rule finds most faults.

**Get the clip's real speed from the feet.** Measure how fast the planted foot goes backward in the clip. That is its
speed. We had one run down as 6.2 m/s that was really 3.8, and a walk as 1.9 that was 1.1: the feet slid the difference.

**Play by the ground covered.** Rate = the body's real speed divided by the clip's speed. Use the distance it really moved
this frame, after walls and pushes, not the speed you asked for. Keep the rate between about 0.7 and 1.4; beyond that,
change clip.

**Lock what's left.**

```js
// Once a frame, after the animation, before the leg's inverse kinematics.
export function lockFoot(foot, drawn, planted, far = 0.32) {
  if (!planted) { foot.held = null; foot.step = false; return drawn; }
  foot.held ??= { x: drawn.x, y: drawn.y, z: drawn.z };
  foot.step = Math.hypot(drawn.x - foot.held.x, drawn.z - foot.held.z) > far;   // too far to hold: lift it and step
  return foot.held;
}
```

When `foot.step` turns true, move the foot in an arc to where it is drawn (about 16 cm high, a quarter of a second), then
hold it there. It never skates and never stretches.

**Being pushed.** A fighter driven backward has to step. Ours stood with legs far apart in 20% of pushes; letting the
planted foot follow after a limit made it 8%.

**Four legs are harder.** Work out how far the legs can sweep before choosing the speed. A gallop of ours asked for a 1 m
stance from legs that sweep 0.46 m, and slid half a metre a step. No solver can hide that: change the stride.

Check: draw the planted foot's path on the ground as a line. It is a dot, or it slides.

## 4. Blending without pops

- Fade by game time, over 80 to 200 ms. Into a hit, 0 to 50.
- Line up the feet before you blend two walks: the same foot down at the same share of the clip.
- **Three.js puts a bone back to its old value when an action stops.** Between two clips that shows one frame of an older
  pose. Save the drawn pose before the change and put it back until the new clip has weight. It took our pops from 34
  to 1.
- Every animated thing needs a value in every clip it blends with, or it drifts to rest.
- Clips' ids come from `Math.random` in three.js. If you seed that for tests, two clips can get one id, and one of them
  never plays.

Check: the largest turn of any bone in one frame. Over about 25 degrees at 60 frames a second, in anything but the
fastest arm, is a pop. Print the clip, the bone and the frame.

## 5. Inverse kinematics

Order: animation, then the hips, then feet, then spine and head, then hands. Each uses the one before it.

- Lower the hips before you stretch a leg. Legs never go fully straight: stop at 99% of their length.
- Give each knee and elbow its direction from the clip. Without one it flips when the target crosses the line of the limb.
- **Limit how fast a joint may turn, last.** Two good passes can still fight. Legs of ours turned 60 to 180 degrees in one
  frame; a limit of 22 (thigh), 24 (shin) and 30 (foot) degrees a sixtieth of a second, after everything else, ended it.
- **Measure the drawn bone, after every pass.** Our solver's own report said 5 cm of error. On the screen it was 29 to 43,
  because a later pass moved the foot again.

## 6. Nothing through anything

Give each limb a capsule and measure, every frame of every clip and every blend.

- Self: forearm to chest, hands to hips, thigh to thigh, chin to shoulder. Limbs next to each other in the chain don't
  count.
- What is worn: capes, hair and scabbards push out from the capsules, then from the ground.
- What is held: both hands on the grip, blade clear of the wearer.
- Other bodies: two fighters stand apart by both radii. A grab is a paired clip, with one body placed by the other.

One of our fighters stood with their thighs 6 cm through each other for 82 frames in a row, in plain sight. Eyes get used
to things. Numbers don't.

Mend it where it starts. If one clip crosses, fix the clip. If every clip crosses on one body, its proportions need their
own offsets.

## 7. On the ground

- When a body looks above the floor, first measure where it is drawn against where the game has it. One run of
  ours was drawn a metre ahead of its own position: the ground was never at fault.
- Tilt feet to the slope, up to about 30 degrees. Move the hips by the lower foot.
- A small dark contact shadow under each foot does more for "standing there" than another thousand triangles.

## 8. Alive

Breath, weight on one leg, eyes that move before the head, a blink every 3 to 6 seconds. Add them on top, small, and take
them out when you read a pose to plant feet: breathing in that reading is how our thighs crossed.

## Before you call it done

- [ ] The table in step 1, passed by every model.
- [ ] Planted feet move under 1 cm a step, on flat ground, a slope and stairs.
- [ ] No bone turns over the limit in one frame, over every clip and every change between clips.
- [ ] No limb inside another by over 1 cm, over the same set.
- [ ] A ten-second film from the game's own camera, watched full size at quarter speed.
