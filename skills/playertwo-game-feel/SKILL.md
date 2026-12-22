---
name: playertwo-game-feel
description: Makes a game answer the hand. Covers input to picture delay, input buffers and cancel windows, hit feedback, hit stop, camera, screen shake, slow motion and running everything from one clock. Use when a game feels slow, floaty, weak or unfair to control, when presses get lost, when hits have no weight, or when tuning a camera.
license: MIT
---

# Game feel

Feel is mostly timing. Before you add an effect, find out whether the game heard the press, when it answered, and what
the player saw in between. In our games, "it feels off" often came down to a lost press or a late answer.

## 1. Measure these four things first

| Measure | How | Aim |
| --- | --- | --- |
| Press to first changed picture | log the tick of the press and the first frame that differs | 2 frames or fewer at 60 fps, plus the move's own wind-up |
| Presses lost | script 100 presses at random moments, count the ones that never act | 0, or each one refused on purpose and shown |
| Longest gap with nothing to do | seconds between moments the player could act | under 1.5 s in an action game |
| Camera jerks | second difference of the camera's place, a frame at a time | none beyond the ones you authored |

Write the script once and keep it. It is how we learned that one of our action games refused attack presses, for want of
stamina, during 17 to 34 of every 60 seconds.

## 2. Presses are never lost

**Buffer every action, not just the attack.** Keep the last press and its time until it can act. In one of our games the
dash was forgotten after 0.16 s and a jump pressed in the middle of a blow was never read at all.

**Fill the buffer before the hit stop check.** A frozen tick still has to read input. If the freeze returns early, every
press made during the best moment of the fight disappears.

**Say when a move may be cut short.** Values that worked for us in a melee game, counted from the last contact:

| The blow | It can be cancelled after |
| --- | --- |
| light, landed | 0.02 s |
| heavy, landed | 0.07 s |
| missed | 0.12 s |
| guarded | not at all: it is the other fighter's turn |

The last row matters. When we let a guard cancel everything, the opponent's blows fell from 8.6 in 30 s to 0.2: the fight
felt quick and had no danger in it.

**Start a buffered move on the last tick of the one before.** Waiting for it to end shows one tick of the idle pose
between every two blows.

**Don't refuse, charge.** Let a tired player attack with a weaker or slower blow. If you do refuse, show it at the hand:
a sound, a short shake of the bar, on the same frame.

```js
// One fixed step. Input is read first, always; hit stop only stops the bodies.
const KEEP = 0.25; // seconds a press waits for its chance
const buffer = [];
export function step(game, presses, dt) {
  for (const name of presses) buffer.push({ name, left: KEEP });
  if (game.still > 0) { game.still--; return; }          // frozen: the presses above are kept
  for (const b of buffer) b.left -= dt;
  while (buffer.length && buffer[0].left <= 0) buffer.shift();
  const i = buffer.findIndex((b) => game.canStart(b.name));
  if (i >= 0) game.start(buffer.splice(i, 1)[0].name);
  game.move(dt);
}
```

Check: script a press on every tick of every move, including the frozen ones. Each must act, or be refused by a rule you
can name.

## 3. One clock

Everything that moves reads one game time: bodies, effects, camera, sound cues, cooldowns. Hit stop, slow motion and
pause change that one clock. A timer on `Date.now()` or `setTimeout` keeps running while the world stands still.

- Step the simulation in fixed ticks and draw between them. Let one long frame move the world a frame and a half at most.
- Look up a drawing by time with `Math.round`, not `Math.floor`. A float that lands a hair under the whole number skips
  one drawing and shows another twice, several times a second.
- Never read the time a network message arrived as the time it happened.

Check: pause for ten seconds in the middle of a jump, a cooldown and a sound. Resume. Nothing may have moved on.

## 4. A hit is one moment on one frame

On the contact frame, together: the target's pose changes, the flash or spark, the sound, the hit stop, the camera's
jolt, the number. If one of them is two frames late, players feel a weak hit and can't say why.

**Hit stop grows with weight.** Light blows about 50 to 100 ms, a finisher up to 0.5 s. In a string, light pauses must
stay short or the rhythm dies.

**A directional jolt beats a shake.** Push the picture along the blow: up in 30 ms, under a third of it by 120 ms, gone
by 180 ms. Our sword game uses 0.3% of the picture's height for a light cut and about 1% for the heaviest, and at least
0.9% for the killing one. The way back must be slow enough not to smear.

**Time the sound to the contact, not to the press.** The swing's rush is loudest 130 to 200 ms before contact (later for
heavier blows) and quiet by 85 ms before, so the hit lands in a gap. A shout goes 45 ms after contact.

**In a match over the network, never stop the clock.** Hold the picture for the pause, then play the missed ticks a
quarter faster until you have caught up.

Check: film one hit at 60 frames a second and step through it. Write down the frame of each part. They should be equal.

## 5. The camera

- **Ease the aim point, not only the position.** Look-ahead that is dropped the moment a dash ends moves the picture up to
  a metre in one frame. Easing it at about 8 per second took our jerks from 25 to 5 over fifteen test scenes.
- **It never enters a solid.** Test a circle of camera angles round every spot the player can stand: at least 0.1 m from
  any solid, never inside the player's head, and no jump over 0.35 m a frame beyond the player's own motion.
- **Keep the threat in the picture.** When the opponent has been behind the lens for about 0.8 s and the player stands
  still, turn once, eased. Never turn while the player is steering: if movement follows the camera, the player's own keys
  change meaning under their thumb.
- **First person: keep most of the head's throw out of the camera.** Taking 60% of it away made a heavy blow readable. No
  roll. Players forgive a stiff neck and get sick from a loose one.
- **Limit how far the aim may lead the body.** In our flying game the aim could run 75 degrees ahead of the nose, so a
  change of mind took 0.72 s to answer. Capped at 30 degrees it takes 0.08 s, with the turns unchanged.

## 6. Slow motion

Ease in over about 0.1 s and out over 0.4 to 0.8 s. In one of our games a drop to 45% speed in
one frame read as lag and cost players their next move; eased to 70% it reads as a moment. Never slow the hand: input is read at full rate throughout.

## 7. Restraint

Give each effect a job and a limit. If everything shakes, nothing is heavy. Offer "less shake" and "less flashing" (see
`playertwo-accessibility`) and test the game with both on: it must still read.

On PlayerTwo a phone can also answer in the hand. It is silent on iPhone and iPad, so it is never the only answer:

```js
const p2 = await PlayerTwo.init();
function onHit(heavy) { if (heavy) p2.haptics.pulse([30, 20, 50]); else p2.haptics.tap(); }
```

Docs: https://playertwo.plus/docs/sdk#haptics

## Before you call it done

- [ ] 100 scripted presses: none lost without a rule.
- [ ] Every part of a hit is on one frame, seen in a filmed clip.
- [ ] Pause and hit stop: no timer runs on.
- [ ] No camera jerk you didn't write.
- [ ] Someone who hasn't played before plays for two minutes and you only watch. Their hand tells you more than they do.
