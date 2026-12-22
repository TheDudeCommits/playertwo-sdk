---
name: playertwo-montage
description: Cut a gameplay montage to a song. Covers measuring the song into a beat map, finding and ranking the best moments, putting each payoff on a beat to the frame, pacing in waves, clean effects, sound under music, and checking the finished cut. Use when making a highlight reel, a frag movie or a music-led gameplay video, when cuts feel off the beat, or when a montage gets boring halfway.
license: MIT
---

# A montage

A montage is a song played with a game. The viewer should feel that the player hit things because the music did. That
takes three things: a measured song, moments worth seeing, and payoffs that land on the exact frame.

For a film that explains a game to new people, use `playertwo-trailer`.

## 1. Measure the song

```sh
node helpers/beats.mjs song.mp3 --fps 60 > beats.json
```

You get the tempo, each beat as a frame number with its strength and its place in the bar, the strongest hits, and the
energy of every second. On test tracks between 93 and 174 beats a minute it finds each beat to within 20 ms.

Then check it, because a wrong map ruins everything after it:

- Put a white flash on every beat over ten seconds of black and watch it with the song. Half or double tempo shows at
  once.
- The first beat of the bar is a guess (`bar: 0`). Listen for it.
- A song that drifts, or a live recording: map each section alone with `--from` and `--seconds`.

Write the song down as a map in words: intro to 0:12, first drop 0:12, breakdown 0:44, second drop 0:58, end 1:20. The
energy list shows where they are.

**60 to 90 seconds is enough.** Cut the song at bar lines, not the film.

## 2. Collect more moments than you need

Collect four times as many as will fit. For each: file, second of the **payoff** (the frame of the hit, the landing, the
goal), what is special, and a mark from 1 to 5.

- A moment earns its place when a player of this game would say "how?" and a stranger would still see that something
  happened.
- Different kinds: skill, luck, speed, a trick, a team play, something funny. Five of the same kind are one moment.
- Different places, enemies, times of day, tools.
- In your own game, let a scripted player run hundreds of seeds and rank them: `playertwo-capture` shows how. Each take
  can then be filmed again from another camera.

Leave out what needs explaining, what misses the middle of the picture, and what was filmed at half the frame rate.

## 3. Put the best moments on the map first

1. The best goes on the biggest drop.
2. The second best opens the film: people decide in three seconds.
3. The third best ends it.
4. Then fill in, from the strongest beats down.

Work in **waves**: 8 to 16 bars that rise, then a rest of one or two bars with one long, calm, good-looking shot.
Without a rest, everything is loud and nothing is.

As a guide, at 120 to 150 beats a minute: a cut each bar in the build-up, each two beats in the drop, now and then one
on every beat for a bar. Never the same length of shot for more than four in a row.

## 4. Payoff on the beat, to the frame

What lands on the beat is the hit, not the cut. The cut comes before it, usually by one or two beats, so the eye has
time to find the action.

```js
import { placeShot } from './helpers/beats.mjs';
// the hit is 3.217 s into the take; it must land on frame 1440; the shot runs from 1380 to 1500
placeShot({ payoff: 3.217, takeFps: 60, beat: 1440, cutIn: 1380, cutOut: 1500, fps: 60 });
// → { firstTakeFrame: 133, frames: 120 }
```

- **Find the payoff by stepping frames,** not by ear. The frame where things first touch.
- **Round to the nearest frame from the start of the film each time.** Adding up rounded lengths drifts: at 93 beats a
  minute a beat is 38.7 frames, and after 100 beats you would be half a second off.
- **An early hit feels wrong sooner than a late one.** If you must miss, be one frame late, never two early.
- Two or three payoffs in one shot: put the last on the strong beat, and choose a take whose own rhythm fits.

## 5. Speed

Changing speed is the one effect a montage can't do without, and the easiest to overdo.

- Fast into the action, normal or slower at the payoff, then on. The change takes 6 to 12 frames, not one.
- **Slow only what has the frames.** Slowing 60 to a quarter shows each frame four times. Film at 240, or step the
  game's clock finer.
- Don't speed up play to make the player look better. People who play the game see it at once.
- One long slow shot in the film, on the drop. If every kill is slow, none is.

## 6. Effects

- Cut plainly nine times of ten. When you use a flash, a zoom or a shake, put it on the payoff, keep it to 2 to 6
  frames, and use the same one through the film.
- No strobing: never more than three flashes a second.
- One grade for all clips, so they belong together: match the black, the white and the skin or ground tone. Then stop.
- Names, kill counts and combo text: only from the game itself, only where they add something.
- Keep the action in the middle third, and the tall version comes from the same cut.

## 7. Sound

- The song leads, at about -14 LUFS for the whole film.
- Keep the game's sounds on payoffs only: the hit, the shot, the landing. Under the music by a few dB, on the same frame
  as the picture. All game sound all the time is noise; none is a slideshow.
- In the rest before the drop, let the music fall away and the game's own sound fill it: breath, wind, footsteps.
- Fit the game sound's length to the beat. A long tail over the next cut smears it.
- Use a song you have the rights to, for the recording as well. Otherwise the platforms mute it or take it down.

## 8. Check the finished file

```sh
node ../playertwo-trailer/helpers/check-film.mjs montage.mp4 --fps 60 --max-seconds 95
```

- **Beat check:** for every payoff compare the frame in the film with the frame in the map. All within one frame. Then
  watch once looking only at the beats.
- **Sheet:** one frame a second, all on one page. Same place, same enemy, same angle three times in a row: change one.
- **Frame by frame at every cut:** a leftover frame of the previous shot shows as a flicker.
- **Boredom:** play it to someone and watch their eyes, not the film. Where they look away, cut.
- Muted, once. If it falls apart, the moments are too weak and the song is carrying them.

**Usual mistakes:** cuts on the beat and hits beside it; every moment at the same intensity; two and a half minutes
long; effects over ordinary play; the best moment in the middle where nobody sees it.
