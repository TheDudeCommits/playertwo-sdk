---
name: playertwo-trailer
description: Plan, shoot, cut and check a trailer for a game. Covers what one film should say, the first three seconds, choosing the music first, a shot list, real gameplay footage, pacing, words on screen, sound, and checking the finished file. Use when making a launch trailer, a listing video or a short vertical cut, when a trailer feels slow or generic, or before uploading any film of a game.
license: MIT
---

# A trailer

A trailer answers one question: what will I be doing, and why will I like it? Everything that doesn't help answer it
goes, however good it looks.

## 1. One sentence first

Write what the film says in one sentence a player would say to a friend: "You land a plane with half its wing gone." If
you can't, look for it in play before you open an editor. The sentence decides the first shot, the best shot and the
last words.

Choose the length by where it will be seen:

| Film | Length | Job |
| --- | --- | --- |
| Listing trailer | 30 to 60 s | show the game to someone already on the page |
| Launch trailer | 60 to 90 s | the same, with a build and an ending |
| Vertical cut | 15 to 30 s | stop a thumb; one idea only |

Your PlayerTwo listing needs a trailer (MP4, WebM or MOV) and takes up to four gameplay videos beside it
([listing](https://playertwo.plus/docs#dev-listing)).

## 2. The first three seconds

- **Frame 1 is already the game,** in motion, at its best. It is also the still that many places show: never black,
  never a logo.
- By second 3 the viewer has seen what the player does. Not the world, not the story: the verb.
- Logos, company names and "from the makers of" go to the end.
- Test: show only the first three seconds to someone. Ask what you do in this game.

## 3. Music before pictures

Choose the track, then cut to it. The other way round you will fight it to the end.

1. Pick three tracks. Play each against the same ten seconds of rough footage. The right one is obvious.
2. Measure it: `node ../playertwo-montage/helpers/beats.mjs song.mp3 --fps 60` gives the tempo, every beat as a frame
   number and the energy of each second.
3. Mark the three places that matter: where it starts, where it breaks open, where it ends. Your best shot goes on the
   second.
4. Get the rights in writing, for the song and for the recording, for the places you will post it.

## 4. A shot list with reasons

No filming without it. The form, with a full example, is in [references/shot-list.md](references/shot-list.md). Each
shot has: what it shows that no other shot shows, the seed or save it comes from, the camera, the moment of its payoff,
how long.

- 60 seconds are 20 to 30 shots. A new thing at least every five seconds: a place, an enemy, a move, a rule.
- Build up: what you do, what makes it harder, what you didn't expect, the biggest moment, quiet, the name.
- **Two shots that show the same thing: cut the weaker.**

## 5. Footage

Set the game up as `playertwo-capture` describes, then:

- **Real play.** What is in the film must be in the build people get, at the speed it has. No effects added afterwards
  that the game doesn't have, no pre-drawn scenes passed off as play. If something isn't in yet, leave it out.
- **Played by someone good.** Smooth aim, decisions, no wandering, no standing still. Film five times what you need.
- **The middle of the action.** Start each shot when something is already happening and leave before it is over. Run-ups
  are cut.
- **The highest settings that are real,** at 60 frames a second, in the size you will deliver.
- **Interface:** on where it explains (a combo, a clock running out), off where it doesn't. Never half of it.
- **Slow motion only if you filmed more frames,** or stepped the clock finer. Stretched footage stutters.

Watch every chosen take frame by frame once: a limb through a wall, a pop, a debug word. You won't see it at full speed.
The internet will.

## 6. The cut

- **On the beat, to the frame.** Put the payoff of the shot (the contact, the landing), not the cut itself, on the
  strong beat. `placeShot()` in `beats.mjs` works out where the take has to start.
- **Length follows clarity.** A shot needs about a second to be read when the place is new, half a second when it isn't.
- **Keep the eye in one place across a cut.** If the action left one shot on the right, start the next on the right.
- **Rhythm needs rest.** After ten fast shots, one long one of two or three seconds. Without it nothing is fast.
- **Plain cuts.** Fades, wipes and shakes on every cut say you don't trust the footage.

## 7. Words on screen

- Few: three to five lines in a minute, two to six words each. Say what the pictures can't: "One life." "Your friends
  build the level."
- Never adjectives about the game. Show it.
- On screen long enough to read twice, at least 1.2 s, and still while being read. At least 4% of the picture's height.
- The game's own font and colours. Check it on a phone at arm's length, over the busiest shot.
- Vertical video: keep words out of about the top 150, the bottom 350 and the right 120 pixels of 1080 by 1920, where
  the app puts its buttons.
- No price. It changes, it differs between countries, and the page has it.

End on the name of the game, large, over the last frame or a calm one, for two to three seconds.

## 8. Sound

The game's own sounds make a trailer feel real: keep the big hits, the engine, the voice. Lower the music under them by
4 to 8 dB for the moment instead of pushing the hits up. Cut the music to silence once, just before the biggest shot.

Most viewers see it without sound at first. Watch it muted: does it still say your sentence?

Deliver at about -14 LUFS with a true peak under -1 dBTP.

## 9. Check the finished file

Check the file you will upload, not the project:

```sh
node helpers/check-film.mjs trailer.mp4 --fps 60 --size 1920x1080 --max-seconds 90
```

It finds a black first frame, black gaps, parts that stand still, doubled frames, the wrong size, rate or pixel format,
loudness off the mark, and sound that ends early. Black and still parts are listed for you to judge: a title card is
fine, a stall isn't.

Export as H.264, yuv420p, 60 frames a second, 1920 by 1080 or larger, 15 to 25 Mbit/s, AAC sound at 48 kHz, index at the
front.

## 10. Review

Look at it in this order, writing seconds beside each note:

1. Muted, on a phone. Is the sentence clear?
2. With sound, once, without stopping. Where did you get bored? Cut there.
3. As a sheet, one frame a second. Are two neighbours too alike? Is there a place you see too much?
4. Someone who doesn't know the game, first three seconds only. Then the whole, once. Ask what they remember.
5. Every word on screen, letter by letter.

Fix the largest thing, export, check the file again. After three rounds the opening shot matters more than any fix in
the middle: try two others.

**Usual mistakes:** thirty seconds of world before the first action; every feature in one film; text that explains what
the picture already shows; one level all the way through; an ending that fades out before the name can be read.
