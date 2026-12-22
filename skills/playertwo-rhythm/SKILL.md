---
name: playertwo-rhythm
description: Builds music and timing games that judge fairly. Covers owning the song clock, delay calibration, making and testing charts, judging windows, holds, scrolling notes and visuals on the beat. Use when making a rhythm game or any mechanic timed to music, when notes drift from the song, when players say "I pressed on time", or when setting up calibration.
license: MIT
---

# Rhythm

In a rhythm game the sound is the truth. The picture and the judging follow it. Three delays sit between the song and the
judge: the sound's way to the ear, the picture's way to the eye, and the press's way back. You can measure them, so do.

## 1. One clock: the sound card's

- Schedule the song with the Web Audio API and read the time from `audio.currentTime`. Never count frames, never add up
  `dt`, never use an `<audio>` tag's `currentTime`: it moves in jumps.
- `audio.currentTime` itself moves in small steps. Read raw, notes shake. Glide between steps, and never go back.

[helpers/timing.mjs](helpers/timing.mjs) has such a clock:

```js
import { songClock } from "./helpers/timing.mjs";
const audio = new AudioContext({ latencyHint: "interactive" });
const clock = songClock(() => audio.currentTime, () => performance.now() / 1000);
function play(buffer) {
  const source = new AudioBufferSourceNode(audio, { buffer }), at = audio.currentTime + 0.2;   // a little ahead
  source.connect(audio.destination); source.start(at); clock.start(at);
}
const y = (note, speed) => (note.t - clock.now()) * speed;       // place notes from the time, never by moving them
```

Decode the whole song before the round. Load it on the song's page of the menu, while a preview plays.

Pause stops the source and remembers the place. Resume counts in: three beats of clicks, from a bar before.

Check: play for five minutes, with a click in the song and a flash on every beat. Film it with a phone at 240 frames a
second. The gap between flash and click is the same in the last minute as in the first.

## 2. Measure the player's delay

Wireless headphones add 150 to 300 ms. A television adds 50 to 100. Without calibration those players can't win.

Ask for taps to a steady beat (100 to 120 a minute), 16 or more, skip the first four, and take the middle one, not the
average, so one stray tap changes nothing.

```js
import { offsetFromTaps } from "./helpers/timing.mjs";
const r = offsetFromTaps(taps, beats);                 // { offset, spread, used, ok }
if (!r.ok) askAgain(); else saveOffset(r.offset);
```

- Two numbers, not one: **sound** (tap with eyes closed) moves the judging, **picture** (tap to a flash with no sound)
  moves what is drawn.
- Put it on one screen ahead of a player's first song, and again in settings with a slider in steps of 5 ms.
- Keep them for this device. Headphones and phone differ from the desk:

```js
localStorage.setItem("offset-ms", String(Math.round(offset * 1000)));
```

- After each song, show the player's own middle: "you play 18 ms late". Offer to add it. Never change it silently.

`audio.outputLatency` is a useful first guess where the browser gives it. It is not reliable enough to replace the taps.

## 3. Judge the press, at its own time

- Use the event's `timeStamp`, not the time your frame got round to it. At 60 frames a second that alone is worth up to
  16 ms. Turn it into song time with the difference to `performance.now()`.
- Listen to `pointerdown` and `keydown`, ignore `event.repeat`, and judge on the way down, never on the click.
- A press takes the nearest note still waiting in its lane. One press, one note. A note is judged once.
- A gamepad has to be asked. Ask as often as you can and accept that it is less exact; widen its window a little.

```js
addEventListener("keydown", (e) => {
  if (e.repeat || !(e.code in LANES)) return;
  presses.push({ t: clock.now() - (performance.now() - e.timeStamp) / 1000, lane: LANES[e.code] });
});
```

Windows to start from, either side of the note:

| Grade | Easy | Normal | Hard |
| --- | --- | --- | --- |
| best | 45 ms | 30 ms | 22 ms |
| good | 90 ms | 65 ms | 45 ms |
| counts | 140 ms | 110 ms | 90 ms |

A practised player spreads 10 to 15 ms, a new one 40 or more. A window under the player's own spread is luck.

`judge(chart, presses, { offset, windows })` in the helper does all of this and is easy to test with written presses.

**Holds:** judge the start like a note. Let the end be looser, twice the window, and forgive a slip under 100 ms in the
middle. **Extra presses:** break nothing on easy, cost a little on hard. If they are free, mashing wins.

## 4. Charts

- **Get the tempo and the first beat exactly right.** An error of 0.1 beats a minute is about 50 ms off after a minute at
  120. Check at the end of the song, not at the start. Live recordings change tempo: keep a list of tempo changes.
- Store notes in beats, with the tempo list, and work out seconds once at load.
- **Chart what can be heard.** Each note belongs to a sound: drums, then voice, then melody. Changing which one you follow
  inside a phrase is what makes a chart feel random.
- Write the chart by tapping it yourself while the song plays, then snap to the beat and correct by ear. Charts placed only
  with the mouse look tidy and play badly.
- Play your own easy chart with one hand and your hard one ten times. Two notes for one finger closer than 110 ms (250 on
  easy) are a fault, and a script can find them.
- Leave rests. A phrase without notes before the big one makes the big one.

Check, by script on every chart: notes in order, none before the first beat or after the end, no two in one lane closer
than the widest window, the finger times above, and the share of notes within 10 ms of a real onset in the sound.

## 5. What the player sees

- Notes reach the line at an even speed. Any easing on the way makes the arrival a guess.
- Show 1.5 to 2 seconds ahead at first and let players choose the speed. The speed never changes the judging.
- The answer comes on the frame of the press: the lane lights, the note bursts, "early" or "late" in small.
- **Don't play a sound on each press** unless it is on time by itself. With 150 ms of headphone delay it is an echo that
  pulls the player off. Offer it, off by default on phones.
- Pulse the world on the beat from the same clock, lightly, and never the lane. Offer "less movement".

## 6. Fair online

Each player is judged on their own machine, against their own sound. Send the grades, not the presses, and show the rival's
score a second behind: nobody can tell. If a score counts, send the list of offsets as well and refuse what no hand could
do: every note within 2 ms, or the same offset throughout. See `playertwo-netplay`.

```js
await p2.scores.submit("song-12-hard", score);
```

https://playertwo.plus/docs/sdk#call-scores

## Before you call it done

- [ ] No drift between flash and click over five minutes.
- [ ] `node timing.mjs --test` passes, and your own judge gives the same grades on the same written presses.
- [ ] A player on wireless headphones, calibrated, scores as well as with a cable.
- [ ] Every chart passes the script.
- [ ] Turn the sound off: it should be much harder. Turn the picture off: a known song should still be half playable.
