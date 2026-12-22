---
name: playertwo-enemies
description: Makes enemies, bosses and bots that move well and fight fairly. Covers telling an attack before it lands, taking turns, reach that matches the picture, getting unstuck, pacing a wave and bots with human limits. Use when enemies feel cheap, dumb, stuck or harmless, when hits come from off screen, or when building bots to fill a match.
license: MIT
---

# Enemies

An enemy is fair when a player who is hit can say what they should have done. That takes three things: they could see it,
they had time, and there was an answer.

## 1. Tell, strike, open

Every attack has three parts. Set them in milliseconds and draw them so they can be told apart by outline alone.

| Part | Light | Heavy | What it is for |
| --- | --- | --- | --- |
| tell | 350 to 500 | 700 to 1,000 | the player sees it and chooses |
| strike | 80 to 150 | 120 to 250 | short: it lands or it doesn't |
| opening | 300 to 500 | 700 to 1,200 | the player's turn |

A person needs about 250 ms to react to something simple, 400 or more to choose between answers, and the picture and the
press take another 50 to 100. So measure the real tell: from the first frame that looks different to the first frame that
can hurt. One of our blows landed 283 ms after its first sign. Our bots never complained. People couldn't answer it.

Check: a scripted player that answers every tell after 300 ms should avoid every light attack. One at 450 ms, every heavy.

## 2. Nothing hits from where the player can't look

- Hold the tell until the enemy is in the picture. If that takes more than about 0.6 s, give the turn to someone else.
- If an enemy leaves the picture in the middle of its swing, the swing is called off.
- Shots from outside give a direction first: a sound from that side, a mark at the edge.

This took the blows from off screen to zero over four seeded fights in one of our games.

## 3. Take turns

Crowds are fun when they surround and unfair when they all strike.

- A fixed number of attack turns, one or two at once. An enemy asks for a turn, tells, strikes, and hands it back.
- The others stay busy: circle, shout, close a gap. They never stand and wait in a line.
- After arriving, an enemy settles for a second before its fire counts.

In a flying game of ours, a player who only flew straight took 340 to 520 hits in two minutes. Two attackers at most, a 1.2 s
settle and short bursts with pauses brought that to 70 to 120, and to nearly none for a player who weaved.

```js
export function turns(max) {
  const now = new Set();
  return {
    ask(who, inView) { if (!inView || now.size >= max) return false; now.add(who); return true; },
    done(who) { now.delete(who); },              // also when stunned, killed, or out of view
  };
}
```

The usual fault is a turn that is never handed back. Give each a time limit.

## 4. The hit matches the picture

- Test the drawn blade, claw or beam against the drawn body, on the frames it moves, sweeping between them.
- Compare the reach in your table with the reach on the screen: put a target at every 10 cm and film it. If it hurts from
  20 cm away, or passes through without hurting, fix the table.
- Check every part of the body. In one of our games shots up through an engine counted as a tail hit in 36 of 36 tries,
  because the table had all engines in the middle.

## 5. Moving like something alive

- The legs' speed follows the body's real speed (see `playertwo-characters`).
- Turn at a limited rate. A body that spins to face you in one frame looks like a turret.
- Pick a place to stand, not only a path to the player: beside, not behind each other, not against a wall. Moving fights
  off the walls took one of ours from 46% of the time within a metre of one to 6%.
- Add small, seeded differences in speed and delay, or a group moves like one body.

## 6. Never stuck

Every enemy has a reason to be reachable, and a way out when it isn't.

- Watch progress, not state: if it wants to move and has covered under 0.5 m in 2 s, it is stuck.
- Then, in order: try a side step, ask for a new path, walk round to another entrance, and last, step out of view and come
  back in from somewhere sensible. Never vanish in the player's sight.
- An attack or a stagger that ends "on landing" never ends for something that flies. Every state has a time limit.
- A wave that can't go on must fix itself. One of our fights waited five minutes for a reinforcement that nobody could see.
  Now, after 2.5 s it walks round.

Check: a hundred seeded fights with an unkillable, scripted player. Log every enemy that didn't move, attack or die for 10 s.

## 7. Bosses

- Three or four attacks with very different outlines. Two answers that suit most of them.
- Show an attack alone, safely, before you combine it.
- After about six hits in a row without an answer, the boss answers, with a clear tell. Ours could be hit 29 times in
  a row before.
- A new phase changes the question, not only the speed. Give the player a breath at the change.
- A fight a middling player wins in 2 to 4 minutes. If they die, they are back in under five seconds, at the door.

## 8. Bots that seem human

- See what a person would see: no positions through walls, no reading the player's buttons on the frame they press them.
- React after 200 to 350 ms, with a spread. Aim with an error that shrinks the longer they track.
- Make mistakes a person makes: swing early, reload at a bad time, look the wrong way after a noise.
- Test each level against the others and against players with one habit. See `playertwo-depth`.
- Say they are bots.

PlayerTwo can fill an online match's empty seats, and hand a seat to a real player who comes later:

```js
const room = await p2.rooms.join({ mode: "duel", size: 4, bots: { after: 20, replace: true } });
room.on("join", (p) => (p.bot ? spawnBot(p) : spawnPlayer(p)));
```

https://playertwo.plus/docs/sdk#rooms-bots

## 9. Pace a wave in numbers

Write what you want before you tune: enemies alive at once, attacks begun every ten seconds, longest calm, longest
pressure. Then run two scripted players through it:

- **The one who does nothing** must lose, in a time you chose. If standing still is safe, there is no danger.
- **The one who plays the basics** must win with something left.

## Before you call it done

- [ ] Real tells measured on the drawn frames, not read from the table.
- [ ] Zero hits from off screen over four seeds.
- [ ] No one stuck in a hundred seeded fights.
- [ ] The one who does nothing loses. The one who reacts at 300 ms can win.
- [ ] Someone hit by each attack can tell you what they should have done.
