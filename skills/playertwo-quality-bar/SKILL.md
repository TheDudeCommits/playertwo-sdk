---
name: playertwo-quality-bar
description: Judge your own game honestly before players do. Covers naming a target, side-by-side sheets from the gameplay camera, the signs of an unfinished game, judging motion as well as stills, critics who can't flatter you, and when to change the method instead of polishing. Use when deciding if a game or a change is good enough, when feedback says it looks cheap or unfinished, or when rounds of fixes stop helping.
license: MIT
---

# The quality bar

You will always like your own work more than a stranger does. This skill replaces "it looks good now" with a comparison
somebody else could repeat.

## 1. Name the target in the first hour

Pick two or three released games that a player would compare yours with. For each, find a minute of real play (not its
trailer) and write down what is true of it, as statements that can be passed or failed:

| Not this | This |
| --- | --- |
| "Moody lighting" | "Ground beside the player is brighter than the wall behind; the darkest tenth of the picture still shows shapes" |
| "Chunky characters" | "The hero is a quarter of the picture's height in play" |
| "Snappy combat" | "A light blow lands on the 6th frame and the next can start on the 14th" |

Count frames and measure pixels in the footage. Ten to fifteen statements are enough. Ask the person you work for to
agree to them before you build: a wrong target costs more than any bug.

One target a question. Take the look from one game and the pace from another if you like, but never the look from two.

## 2. Compare side by side, from the gameplay camera

```sh
node helpers/sheet.mjs --a target.mp4 --b ours.mp4 --a-times 2,5.5,9 --b-times 4,8,12 --out sheet.jpg
```

The target is the top row, yours is under it, at the same size. Rules that keep it honest:

- **The camera the player has.** Not a beauty shot, not a debug orbit, not a close-up of the model you just made.
- **Like with like.** The same kind of moment: a fight beside a fight, an empty street beside an empty street.
- **Ordinary moments.** Take times from a list written before you look, not the best frames you can find.
- **Real settings.** The size, the pixel ratio and the quality tier most players will get.

Look at the sheet for ten seconds and write the three biggest differences, largest first. Work on the first one only.
Most teams fix the third, because it is the one they know how to fix.

## 3. Judge in this order

1. **Can I read it?** Where am I, what can hurt me, where do I go? Nothing below matters until this passes.
2. **One image?** Do all the parts share one light, one palette, one level of detail? See `playertwo-look`.
3. **How does it move?** Weight, contact with the ground, camera, blows. See section 4.
4. **Detail.** Materials, props, small effects.

The common signs of an unfinished game, each with its check, are in [references/tells.md](references/tells.md). Run
through them on every sheet: they are cheap to find and cheap to fix, and players notice all of them.

## 4. Stills lie about motion

A still can't show sliding feet, a shimmering pattern, a pop between two poses or a camera that jerks. In one of our
games the scores for stills went up round after round while the game got worse to play: a dot pattern that looked fine
frozen crawled over everything as soon as the camera moved.

```sh
node helpers/sheet.mjs --strip ours.mp4 --from 4 --frames 12 --out strip.jpg
```

That is twelve frames in a row. Look for:

- **Feet:** the planted foot stays on one spot of the ground until it lifts.
- **Limbs:** no part that goes back and forth by a few pixels on alternate frames. A model with shaking arms passed
  every still we took of it.
- **Edges and patterns:** thin lines, dots and shadow edges move with the thing they are on.
- **Pops:** no pose, light or object that changes completely between two frames without a cause.

Then watch at full speed, and once at a quarter speed. Watch five minutes of your own game from the first press of Play,
with the sound on, before you send anyone a link.

## 5. Keep your best build as the standard

Save a build you can still run each time the game reaches a new best, and compare every change with it: same place, same
seed, same scripted play, both made by the same build step.

- **Approving the parts doesn't approve the sum.** In one of our games seven additions were each approved alone.
  Together they looked worse than the first prototype, and nobody saw it until the two were put side by side.
- **Prove you compare two different things.** Show the build number in both. We once praised a change that wasn't there:
  the server had handed out the same page twice.
- **Undo by switching off.** Give each large addition its own switch, so you can take it out in a minute and see.

## 6. Critics that can't flatter you

Ask someone, or a fresh agent, who hasn't seen the work and doesn't know what you changed. Give them:

- The footage, the target sheet, and your list of statements. Not your notes, not your hopes, not which one is new.
- This rule: every fault names its frame or its second. "Feels flat" isn't a finding; "at 0:14 the enemy and the wall
  are the same brown" is.
- This cap: if anything on screen looks like a placeholder, that part can't score above 4 of 10.

Ask at least three, separately. One score means nothing: the same footage, shown twice, came back a full point lower
from the same kind of critic. Compare rounds like this:

```sh
node helpers/scores.mjs --before 6,7,6.5 --after 7.5,7,8
```

It says whether the change is larger than the critics' own disagreement. If not, treat it as no change, whichever way it
points.

Critics find faults. They are poor at saying what to do about them, and they can't tell you if it's fun. For that you
need players: on PlayerTwo you can invite testers while the game is private
([playtesters](https://playertwo.plus/docs#dev-playtests)). Watch one play without helping. Write down where they stop.

## 7. When to change the method

Polishing the wrong approach has a ceiling. Signs that you have reached it:

- Three rounds in a row with no change that `scores.mjs` calls real.
- The same complaint in different words after each fix.
- Every fix needs a special case for one place, one camera or one character.
- You explain the picture instead of showing it.

In one game ten rounds of local fixes stayed between 4 and 6 of 10. What moved it was a different method for the whole
picture. Before the fourth round, spend an hour on one small scene done in a new way (another way of lighting, other
models, fewer things on screen) and put it on the sheet beside the old one. If it wins at that size, switch.

## 8. Before you call it done

- [ ] A sheet against the target, made this week, from the gameplay camera, with the three largest differences written
  down.
- [ ] No sign from `references/tells.md` in five minutes of play.
- [ ] A strip of the walk, the main action and the busiest moment, with nothing sliding, shaking or popping.
- [ ] The first five minutes played on a phone and on an ordinary laptop, sound on.
- [ ] Better than your own best earlier build in the same place, not only better than yesterday's.
- [ ] One person who had never seen it played it and wasn't told what to do.

If something fails and you ship anyway, say which one. "Known: the crowd slides" is honest; silence is not.
