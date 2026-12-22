---
name: playertwo-clips
description: Let players spread a game themselves on PlayerTwo. Covers share cards for big moments, clips of the last 20 seconds of play, a recorder for players who make videos, rewards for bringing a friend, welcoming the friend who arrives, and notices that bring a player back. Use when a game should be shared more, when adding a clip button or a record mode, or when players don't return.
license: MIT
---

# Shared moments

People share a moment when it makes them look good and costs one press. Your part is to know when that moment is, and to
offer once, at a good time.

| Tool | What the player gets | When |
| --- | --- | --- |
| `p2.moments.offer()` | A picture or short video of their new best or rare trophy | Results screen |
| `p2.clips` | The last seconds of real play, with sound | Results screen, after something great |
| `p2.creator` | A take of up to 3 minutes, with a face cam and captions | A Record button for those who want it |
| `p2.scores.challenge()` | A "Beat 1:23.40" link | Beside a score: see `playertwo-progress` |
| `p2.notify` | A notice when something they wait for is ready | After they started something |

**Never interrupt play to ask for a share.** Every one of these belongs on a screen where the round has ended.

## 1. The offer after a big moment

```js
async function showResults(run) {
  drawResults(run);
  await p2.scores.submit("time-attack", run.ms);
  const { offered } = await p2.moments.offer();     // PlayerTwo knows if this one is worth it; often it isn't
  if (!offered) showPlayAgain();
}
```

Call it after the score is in. PlayerTwo offers only for a new best near the top, a pass over a friend, an Epic or rarer
trophy, or a level gained. **There is one offer a session**, shared with `p2.clips.offer()`: call the one that fits, and
don't spend it on an ordinary run.

## 2. Clips of play

Turn it on in the listing: `update_game` with `{ "draft": { "clips": true } }`. Then:

```js
await p2.clips.setup({ seconds: 25, auto: true, audio: true });          // once, at start-up

function onLastEnemyDown(streak) {                                       // the moment itself
  if (p2.clips.available()) p2.clips.mark("last-stand", { title: `${streak} in a row`, seconds: 20, after: 2 });
}

const { offered, shared } = await p2.clips.offer();                      // on the results screen
```

- Mark the moment as it happens, not at the end. `after` keeps filming for up to 5 more seconds: the reaction, the replay,
  the body falling.
- Mark only what a stranger would understand in 20 seconds. Two or three kinds of moment for the whole game.
- `title` is up to 60 characters. "Last one standing, 1 HP" beats "Kill streak".
- Up to 12 marks a session, one in 5 seconds. `mark` answers `{ kept, why }`; don't show the player a refusal.
- Web Audio is heard by itself. For an `<audio>` element, call `p2.clips.audio(element.captureStream())`.

What gets recorded is your largest canvas, at least 320 by 180. HTML over the canvas isn't in it, so draw what matters
(the score, the timer) in the canvas if it must be in the clip. It isn't there for guests, for testers, or on devices with
little memory: `available()` says so.

**Is the clip good?** Watch five of your own on a phone, sound off. You should know what happened, and where to look, in
the first two seconds. If not, mark later, or bring the camera closer at that moment.

## 3. A recorder for players who make videos

**Players can already record your game with no work from you.** The bar above every web game has Record, and an instant
replay they can switch on for their last 15, 30 or 60 seconds. To leave your game out, set `"record": false` in the listing
([limits](https://playertwo.plus/docs/sdk#record)). Two things make those recordings better:

- Keep drawing while you are paused, if only the still scene. A game that draws nothing has no picture to begin with.
- Leave Alt+Shift+R and Alt+Shift+S free. If your game needs them, call `preventDefault()` on the key and it is yours.

Add `p2.creator` when you want a Record button of your own, with a hook, a layout and a face cam already set.

```js
recordButton.hidden = !p2.creator.available();
recordButton.onclick = async () => {                                      // from their press
  const r = await p2.creator.open({ layout: "9:16", hook: "One life, no armour", camera: "frame", mic: true, seconds: 45 });
  if (r.recorded && !r.shared) say("Saved. You can share it later.");
};
p2.creator.on("start", () => hud.classList.add("clean"));
p2.creator.on("stop", () => hud.classList.remove("clean"));
```

In a tall video your whole picture runs across the middle, about a third of the height, with the hook above it and the
camera below. So while it records, bring the camera closer, make the score bigger and hide your own buttons. The face cam
needs `"camera": true` in the listing. If it can't start, `r.reason` says why (`off`, `busy`, `no-canvas`, `cant`,
`short`).

## 4. Reward the player who brings someone

In the listing's draft, beside `clips`:

```json
"clipRewards": { "goal": { "kind": "play", "minutes": 10 }, "product": "golden-skin", "days": 30, "weekly": 10 }
```

A sharer gets the product when somebody new, who came by their clip or link, reaches the goal. Goals: `play`, `trophy`
(`key`), `score` (`board`, `value`), `buy`, or `server` when your own server decides. Choose a goal that means the friend
liked the game: ten minutes, or the first win. The reward is a look, never power.

## 5. Welcome the friend

```js
if (p2.brought) {
  const { by, via, reward } = p2.brought;                       // via: "clip" or "link"
  welcome(`${by.name} brought you here`);
  if (reward === "waiting") hint(`Win your first match and ${by.name} gets the Golden Skin`);
  if (reward === "sign-up") hint(`Sign up and win a match, and ${by.name} gets the Golden Skin`);
}
```

Say it in one line, then let them play. If the clip showed a level, open that level: put it in the link's params
(`p2.invite({ level: "7" })`) and read `p2.params`.

Try it on localhost with `local: { brought: { ... } }` in `PlayerTwo.init`.

## 6. Notices

Only for something the player is waiting for: a crop, a turn in a long game, a tournament.

```js
remindButton.onclick = async () => {
  const { allowed } = await p2.notify.ask({ why: "to tell you when your ship is built" });
  if (allowed) scheduleOnMyServer();
};
```

A guest can't be asked (`guest`): hide the button while `p2.guest` is true.

Your server sends it: `POST /api/v1/sdk/server/notify` with your game key and `{ player, title, body, join }`. A title is
up to 60 characters, a body 160. At most one an hour and three a day a player. `join` comes back as `p2.params`, so the
notice opens the right place.

"We miss you" isn't news. One bad notice and they turn yours off for good.

## How to tell it is right

1. Play until each marked moment happens. The clip has the whole of it, and its sound.
2. Finish an ordinary run. Nothing is offered.
3. Open an invite link in another browser, signed in as somebody else. They see who brought them.
4. After a week: `get_game_analytics` has clips shared, their views, and the players brought. Many clips and few arrivals
   means the clip doesn't show why the game is fun.

## Usual mistakes

| Mistake | Instead |
| --- | --- |
| A share prompt after every run | Only when PlayerTwo or your mark says it was special |
| Marking the start of a fight | Mark the end; the clip looks backwards |
| `creator.open` from a timer | From the player's press |
| Rewarding the share itself | Reward a friend who stayed |

## More

Docs: [moments](https://playertwo.plus/docs/sdk#moments), [clips](https://playertwo.plus/docs/sdk#clips),
[rewards](https://playertwo.plus/docs/sdk#clip-rewards), [brought by a friend](https://playertwo.plus/docs/sdk#brought),
[the recorder](https://playertwo.plus/docs/sdk#creator), [notices](https://playertwo.plus/docs/sdk#notify).
