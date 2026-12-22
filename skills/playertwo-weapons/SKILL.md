---
name: playertwo-weapons
description: Makes weapons that look right in the hand and hit where they seem to. Covers first and third person size and lens, sway and recoil, springs that don't shake, hit registration for shots and blades, and the timing of sound and effects. Use when a gun or sword looks too big, floats, jitters or clips, when hits miss or feel weak, or when building a held weapon.
license: MIT
---

# Weapons

A weapon is a picture, a motion, a sound and a rule. Build them against one timeline, on the same clock.

## 1. In the hand

**Real size first.** Model it at its true length in metres and check it beside a 1.75 m person. Most "wrong" weapons are
right in shape and wrong in size.

**First person has its own lens.** Draw the weapon with a narrower lens than the world, about 50 to 60 degrees up and down,
in a pass of its own with its own near plane. A wide lens on a near object stretches it. Keep the weapon in the lower
third, muzzle or blade pointing at the crosshair's place some 10 m out, not parallel to the view.

- It is lit by the world: same sun, same dark rooms. A bright gun in a dark hall gives the trick away.
- It covers less than a quarter of the picture at rest, and never the crosshair.
- Test it at 16:9, 21:9 and on an upright phone. The part you hid off screen shows on one of them.

**Third person: the hand owns the grip.** Attach to the hand bone, then put the second hand on the weapon with inverse
kinematics, last, after all other motion. Measure the distance from palm to grip over a whole swing: under 2 cm.

**It never goes through the body.** Check it against the wearer's own legs, chest and cape, over every clip, by measuring.

## 2. Sway, bob and recoil

- Sway follows the look with a delay of 60 to 100 ms and a limit of 2 to 4 degrees. Turn it down when aiming.
- Bob follows distance covered, not time. It fades when standing.
- Recoil is quick up, slow back: up in 1 or 2 frames, back over 120 to 250 ms. The kick has a fixed part players can learn
  and a small random part.
- Decide which part moves the real aim and which only the picture. If they differ, the player must be able to tell: the
  crosshair always shows the truth.

**Use an exact spring.** A stiff spring stepped once a tick shakes, and past a limit it explodes. In our sword game a hand
spring with stiffness times step at 0.81 buzzed at 30 steps a second. This one can't, at any step:

```js
// Critically damped: gets there fast, never overshoots, same path at any frame rate.
export function follow(s, target, stiffness, dt) {     // s = { x, v }, stiffness in 1/s (10 slow, 40 quick)
  const y = s.x - target, c = s.v + stiffness * y, e = Math.exp(-stiffness * dt);
  s.x = target + (y + c * dt) * e;
  s.v = (s.v - stiffness * c * dt) * e;
  return s.x;
}
```

Use it for what trails: sway, the recoil's return, the off hand. Don't put it on the attack itself. When we did, blows
arrived late and that side's wins fell from 53 to 44.

## 3. Hits: shots

- **Fast shots are rays,** from the eye to the crosshair for the rule, from the muzzle for the picture. If a wall stands
  between the muzzle and the target, block it and show why.
- **Slow shots are bodies.** Sweep from the last place to this one. A bullet at 800 m/s moves 13 m in a frame.
- **Be a little generous.** A radius of a few centimetres to people, more to small and fast targets, none to walls.
- **Generous to whom?** Give the small body to the player who is dodging and the full one to everyone they shoot at. One of
  our games gave every human the small one, so online planes were 2.5 m wide instead of 5.6 and looked immortal.
- The mark on the crosshair comes from the rule's own answer, not from the picture.

## 4. Hits: blades

Sweep the edge. Take the blade's line at the last tick and at this one, and test the sheet between them against each limb.
At 30 to 60 ticks a second, a fast tip moves half a metre a tick; testing single poses misses limbs.

```js
// Did segment a0-a1 (last tick) to b0-b1 (this tick) pass through a limb (a capsule c0-c1 with radius r)?
export function sweptHit(a0, a1, b0, b1, c0, c1, r, distance) {      // distance: shortest between two segments
  const length = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const steps = Math.max(1, Math.ceil(Math.max(length(a0, b0), length(a1, b1)) / r));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (distance(mix(a0, b0, t), mix(a1, b1, t), c0, c1) <= r) return t;    // when, inside this tick
  }
  return null;
}
```

- One swing hits one body once, unless it is meant to do more. Keep the list on the swing.
- The first thing met wins: guard, then limb, then the ground.
- Scale the reaction to the measured strength. Ours was tuned for a 500 J blow, while the median was 110. Most blows did
  nothing to be seen. Print the spread (median and slowest and strongest tenth) and tune to that.

## 5. The timeline of one attack

| When | Picture | Sound |
| --- | --- | --- |
| press | the pose changes within 2 frames | cloth, a breath |
| 200 to 130 ms before contact | fastest part of the swing | the rush is loudest, then quiet by 85 ms before |
| contact | flash, spark, still frames, target's pose | the hit, in the gap |
| 45 ms after | the jolt fades | the shout |
| after | weapon settles by its spring | tail, echo of the place |

For a gun: flash one or two frames only, light on the walls for the same frames, the case thrown out on the next, smoke that
stays. Fire sound on the press frame, a different one each time, the tail by the size of the room.

Loud enough: record the mix and compare the 50 ms from each hit's start with the 60 ms before the contact. In one of our
games hits stood 3.6 dB above what was already sounding, and nearly half were under 3. Aim for 10 dB. Lowering the bed for
a moment at each hit does more than raising the hit.

## 6. Touch and pad

- Hold and tap must both do something at once. An attack that only worked by holding made one of our games much harder than
  it should have been. Tap cuts, holding charges, letting go swings.
- On touch, a stroke of 12 px is a direction. A finger that is still for 100 ms is a hold.
- Aim help slows the look near a target. It never pulls while the player isn't moving the stick.

## Before you call it done

- [ ] A film at quarter speed: hand on grip, no part through the body, over every clip.
- [ ] Targets every 10 cm: the reach in the rule equals the reach in the picture.
- [ ] A thin wall and a fast shot: 1,000 shots, none through.
- [ ] The weapon at 30, 60 and 120 frames a second: same reach, same time to hit, no shaking.
- [ ] Hits judged by ear alone: light and heavy can be told apart.
