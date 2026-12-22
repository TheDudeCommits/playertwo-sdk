---
name: playertwo-audio
description: Mix and place the sound of a game so what matters is heard. Covers waking audio on a press, the order of a mix, making room for hits, variation, space, music that follows play, loudness, and measuring sound when nobody can listen. Use when a game is silent at the start or on iPhone, when hits sound weak, when sounds repeat or pile up into noise, when music restarts badly, or when setting levels for a game or its video.
license: MIT
---

# Sound

Most weak game sound isn't bad samples. It is a mix in which everything is equally loud. Decide what matters in each
moment and make room for it.

`helpers/mixer.mjs` holds the parts below in one file: buses, unlock, variation, limits, ducking, limiter.
`helpers/listen.mjs` measures the result.

## 1. Sound from the first press

A browser starts audio only after a real press. Three rules cover every device:

- **Make the context at once, resume it on every kind of press** (`pointerdown`, `pointerup`, `touchend`, `keydown`)
  until its state is `running`. Which one counts differs between browsers. Then stop listening.
- **Start on the title screen.** The press on Start should make a sound, and the music should be there as the title
  answers. If the first sound comes with the first enemy, players have already decided the game is silent.
- **Don't queue what was asked for while locked.** It would all play at once on the first press. `mix.play` returns null
  until the context runs.

```js
import { createMixer } from './helpers/mixer.mjs';
const mix = createMixer(new AudioContext());
mix.unlockOn(window);
document.addEventListener('visibilitychange', () => (document.hidden ? mix.ctx.suspend() : mix.ctx.resume()));
p2.on('ad', (showing) => (showing ? mix.ctx.suspend() : mix.ctx.resume()));      // on PlayerTwo, if you show ads
```

On iPhone the side switch silences Web Audio. Where `navigator.audioSession` exists, setting its `type` to `"playback"`
changes that; otherwise say so once on your sound setting instead of looking for a bug. After a call or a change of
headphones the context can be `interrupted`: resume it on the next press.

**Check:** a fresh private window, press Start, and `mix.ctx.state` is `running` before the first level.

## 2. Load the short ones first

Decode the sounds of the first minute behind the loading screen. Decode the rest in small groups during play. Stream
music. Cut the silence at the start of every file: players feel 30 ms on a gunshot.

## 3. The order of the mix

Write one list, loudest first, and give each its own bus. Ours for action games:

1. What just happened to the player (hurt, last life)
2. The player's own action landing
3. A threat the player must answer
4. A voice they must understand
5. The player's own steps, reloads, menu
6. Everybody else's actions
7. Music
8. Place: wind, crowd, rain

When two play together, the higher one must be heard clearly. If not, don't raise it: lower the others.

## 4. Make room for the hit

A blow sounds strong by how far it stands out from the 100 ms before it. In a fight of ours the blows were lost: they
rose only 4 dB over the swish that led into them. Nothing was wrong with the samples. We made room and the same blows
rose 13 dB:

- The swish fades out 85 ms before contact. That short quiet does the work.
- Other sounds and voices step back 12 dB from 105 ms before contact, 15 before a heavy one.
- On contact everything else goes down within 12 ms, holds for about 0.1 s and comes back over 0.2 s: 5 dB for a light
  blow, 8, 11, and 14 for the heaviest. Music and place go down 3 to 10.
- When several ask for room at once, the deepest wins. Adding them up makes the mix pump.

```js
function onContact(weight) {                                         // 0 to 3
  mix.duck(['world', 'voice'], { db: [-5, -8, -11, -14][weight], hold: 0.1, back: 0.2 });
  mix.duck(['music', 'ambience'], { db: [-3, -5, -8, -10][weight], hold: 0.1, back: 0.25 });
  mix.play('hit' + weight, hits[weight], { bus: 'hits' });
}
```

If the contact is known in advance (most blows are), schedule the quiet before it.

**Silence is the strongest effect.** Before the finishing blow, take the music almost to nothing, then let it back over
half a second. Once a match, not once a minute.

**Keep the steps between weights.** Our four weights peak at about -19, -15.5, -12.5 and -10 dBFS. If a limiter presses
all of them to the same level, a jab and a finishing blow sound alike. Measure after the limiter, not before.

## 5. Variation

The ear finds a repeat faster than the eye.

- 3 to 5 takes for anything heard more than once every ten seconds; never the last two again.
- A few percent of pitch and 1 dB of level at random. More than that and the thing changes size.
- Build big sounds from layers (a click, a body, a tail) and pick each layer by itself: four of each give 64 results.
- **Limits:** 3 copies of one sound, 32 to 40 voices in all, the oldest fades first. Twenty footsteps are noise, not a
  crowd. A crowd is one recording of a crowd.

## 6. Space

- **Near is loud, bright and dry. Far is quiet, dull and wet.** Lower the level, close a low-pass and raise the reverb
  with distance. Volume alone sounds like a small thing nearby.
- Pan with equal power for most things. The browser's head model (HRTF) places a sound more exactly but dulls it: a
  metal hit of ours lost more than half its brightness. Use it for a threat behind the player, not for blows in front.
- One or two shared reverbs, chosen by place. Change over half a second when the player goes through a door.
- Never pan the player's own sounds. They are at the player.
- Behind a wall: low-pass to about 800 Hz and 6 dB down. That tells more than direction does.

## 7. Music that follows play

- **Change on the bar.** Know the tempo and the first beat, wait for the next bar line, then cross over in 100 ms or
  less. A long crossfade between two tempos sounds like a mistake.
- **Layers beat tracks.** The same piece in three or four layers (pulse, drums, bass, melody), all playing in step,
  faded by danger. Up within a beat, down over four to eight bars.
- **Losing doesn't restart the song.** On a retry, dull it and bring it back. Players who fail ten times hear the first
  eight seconds ten times otherwise.
- **Loops need care.** Compressed files add silence at the ends. Loop inside the buffer with `loopStart` and `loopEnd`,
  or leave a little before and after the loop and cut there.
- Give the ear a rest. A minute without music in a quiet part makes the next piece count.

## 8. Checking without ears

If you can't listen, record the game's own output (or a film of it: see `playertwo-capture`) and measure:

```sh
node helpers/listen.mjs fight.wav --hits 1.20,3.45,7.02
```

| Measure | Aim | What it means when off |
| --- | --- | --- |
| Step of a light hit | 6 dB or more | it won't be noticed |
| Step of a heavy hit | 10 dB or more | make room, section 4 |
| Loudness of a minute of play | -20 to -14 LUFS | quieter than other games, or tiring |
| True peak | under -1 dBTP | crackle on phones and in videos |
| Silence longer than 1 s | only where you meant it | a sound failed to load |

Also test by script: every event in the game asks for a sound, every name asked for exists, no two takes in a row are
the same, the number of voices stays under the limit in the busiest minute. We found missing footsteps that way: a lap
had 26 of them and should have had 162.

**Numbers can't tell you if it sounds good.** They catch silence, mush and clipping. Before you publish, one person
listens to five minutes on a phone speaker and on headphones. If nobody has, say so.

## 9. Settings and clips

Three sliders are enough: music, effects, voice. Save them. Add a mute key, and stop at once when the page is hidden.

On PlayerTwo the sound in a player's clip is taken from Web Audio nodes connected to the context's destination. An
`<audio>` element isn't heard until you pass it on: `p2.clips.audio(element.captureStream())`
([clips](https://playertwo.plus/docs/sdk#clips)).

## 10. What it costs

Playing 30 short sounds costs almost nothing. What costs: a reverb with a long impulse for each sound (share one),
dozens of HRTF panners, decoding a long file during play (a stall of tens of milliseconds), and music held in memory:
three minutes of stereo at 48 kHz unpacked is about 69 MB.

## 11. The player's own music

Players like to drive, build or fish to their own music. `p2.music.open()` puts PlayerTwo's panel over your game: world
radio, songs, their files and their YouTube links ([music](https://playertwo.plus/docs/sdk#music)). PlayerTwo's page
plays it, so your game loads nothing, and it goes on between levels.

```js
if (await p2.music.available()) musicButton.hidden = false;      // false in the iPhone app, embeds and cards on X
musicButton.onclick = () => p2.music.open();                     // from a press, not by itself
p2.music.on("change", (now) => { score.gain.value = now.playing ? 0 : 1; });   // your own score steps aside
await p2.music.duck(0.3, 4000);                                  // a line of speech: turned down for 4 s
```

- Never start it by yourself: music can bring a streamer a claim. Offer the button, and let the player press.
- Mute your own music while theirs plays, never your effects.
- It is not in your mix, and not in players' clips. Don't time anything to it: the game can't hear it.
- For a car radio of your own: `stations({ tag: "jazz" })`, then `play(row)`, `next()`, `volume(0.6)`. Show `by` beside
  each title and link the title to `link`: the licence of the songs asks for it.

## Check

- [ ] Sound on the title screen after one press, on a computer, an Android phone and an iPhone.
- [ ] `listen.mjs`: heavy hits 10 dB or more over what came before, true peak under -1.
- [ ] Ten quick repeats of the commonest action: no two the same in a row.
- [ ] Die and retry five times: the music doesn't start over.
- [ ] A person has listened.
