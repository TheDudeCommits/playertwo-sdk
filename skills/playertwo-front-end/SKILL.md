---
name: playertwo-front-end
description: Builds the screens around the play. Covers title, menus, first run, pause, settings, results, HUD, and moving focus with keyboard and gamepad. Use when making or fixing a game's menus or HUD, when new players leave in the first minute, when a button is off screen or dead, or when a controller can't reach a screen.
license: MIT
---

# Front end

Screens have one job: get the player into play, and back into it. Count presses. Two from the title to moving is good,
three is the most we accept.

**Look at one that works first.** With PlayerTwo's MCP server connected (no key needed), `search_game_ui` finds real
game screens by plain words ("inventory for a survival game", "a HUD that stays out of the way") and `get_game_ui` shows
one and how it is built. Look at two or three, say which shape suits this game and why, then build it in the game's own
words and art. Without MCP: `node p2.mjs ui "survival inventory" --json`, or
`https://playertwo.plus/api/v1/ui?q=survival+inventory`.

## 1. The title

- One main action, largest, already focused. Enter, Space, a click, a tap and the pad's south button all press it.
- Don't make the title wait for things it doesn't draw. Load the likely first match behind it (see `playertwo-loading`).
- A returning player's main action is "continue", with what it continues.
- Four things at most ask to be read: the name, the main action, other ways to play, settings.

## 2. The first minute

**Play first, words later.** In one of our games two-line instructions appeared while the first blow was in the air. New
players read, and were hit. One line of up to eight words, shown in a lull, worked better. In the end the drill went, and
new players start in a real, easy fight that counts.

- The player starts the first fight, not the clock. Begin somewhere quiet where moving is safe.
- Teach one thing at a time, by making it needed: a gap that only a jump crosses.
- Let anyone skip any teaching from its second step on. A long, safe lesson that can't be skipped loses the players who
  already know.
- Show the control for the device in the hand. No key names on a phone, no "tap" on a pad. Change it live when the
  player picks up another device.

Check: give it to someone new and say nothing. Time to first real action, and the first moment they stop and look for
help. Fix that moment, then find another person: nobody is new twice.

## 3. Menus that every device can use

**Focus is always somewhere, and always visible.** Opening a screen focuses its main action; closing one returns focus to
the button that opened it.

```js
// Arrow keys and a pad move focus to the nearest button in that direction.
export function nextFocus(root, dx, dy) {
  const all = [...root.querySelectorAll("button, a[href], input, select, [tabindex='0']")].filter((e) => !e.disabled && e.offsetParent);
  const from = document.activeElement;
  if (!all.includes(from)) return all[0]?.focus();
  const a = from.getBoundingClientRect(), mid = (r) => [r.left + r.width / 2, r.top + r.height / 2], [ax, ay] = mid(a);
  let best = null, cost = Infinity;
  for (const e of all) {
    if (e === from) continue;
    const [x, y] = mid(e.getBoundingClientRect()), along = (x - ax) * dx + (y - ay) * dy, aside = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx);
    if (along > 1 && along + aside * 2 < cost) { cost = along + aside * 2; best = e; }
  }
  best?.focus();
}
```

**Back always works.** Escape and the pad's east button go one step back from every screen, sub-pages of the pause menu
included. In one of our games Back was a dead end in exactly those, because the pause menu only knew how to close itself
during a round.

**One press, one act.** Disable the button, or remember the request, until it answers. Five impatient presses on "Play
online" once opened five rooms.

**Don't rebuild a button under the pointer.** If a list is redrawn between press and release the browser sends no click.
Redraw what changed, or act on `pointerdown` for things that can't be undone by sliding off.

**Hover is for a mouse.** Browsers send a made-up `mouseenter` before a tap. Check `event.pointerType === "mouse"` first,
or the first tap opens the wrong row.

Check: unplug the mouse. Reach every screen and every setting, and get back to play, with keys only, then with a pad only.

## 4. Fits the window it gets

Your game's window is rarely the size of your monitor. Test every screen at 1280 x 560, 1366 x 768, 1536 x 730, 1920 x
1080, and on phones at 844 x 390 and 390 x 844.

- The main action is visible without scrolling at every size. One of our victory screens had all its buttons below the
  bottom edge. In another game a new mode sat under the fold of the menu at every common window size, and went unopened.
- If a menu can overflow it must scroll, by wheel, by finger and by moving focus.
- Text 16 px or more on a phone, buttons at least 44 px square with 8 px between them.
- A phone's keyboard covers half the screen: keep a text field in the top half, or scroll it up.

```js
// Paste in the console on any screen: what is cut off or too small?
export const cut = () => [...document.querySelectorAll("button, a[href], input")].filter((e) => e.offsetParent).flatMap((e) => {
  const r = e.getBoundingClientRect(), out = r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth;
  return out || Math.min(r.width, r.height) < 44 ? [`${e.textContent.trim().slice(0, 30)}: ${out ? "off screen" : "small"} ${Math.round(r.width)}x${Math.round(r.height)}`] : [];
});
```

On PlayerTwo a phone's notch and home bar are told by the SDK, because the CSS safe area is 0 inside a frame:

```js
const { insets } = await p2.screen.edges(true);         // ask again when the window changes size
for (const side of ["top", "right", "bottom", "left"]) hud.style.setProperty(`--${side}`, `${insets[side]}px`);
```

https://playertwo.plus/docs/sdk#screen-edges

## 5. The HUD

- Show what changes a decision in the next five seconds. The rest belongs on the pause screen.
- The world is calm and the threat is the loudest thing. The HUD is quieter than both, until it warns.
- Warnings near where the eye already is: the crosshair, the player's body. Corners are for things checked at leisure.
- Text holds solid, then goes quickly. Banners that faded evenly over their whole life were ghosts for most of it, and
  players missed them.
- Change one thing at a time and show before and after. We were told "too cluttered" and, one round later, "too bare".
  Keep each piece behind its own switch so you can put back exactly one.
- Update text only when its value changes, and move things with `transform`. A HUD that lays out every frame costs
  milliseconds.

## 6. Pause and settings

Pause stops the game, the sound of the world and the timers. Pause by yourself when the tab is hidden or PlayerTwo's own
overlay opens, and in an online match show the menu without stopping anyone else.

```js
p2.on("overlay", (open) => { if (open) game.pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) game.pause(); });
```

Settings apply at once, show their effect, and survive a reload. The least we ship: sound in three sliders (all, music,
effects), look speed, invert look, controls to remap, quality, less shake, less flashing, text size. Keep them with the
player's save, not only in this browser:

```js
await p2.saves.put("settings", settings, { version: 1 });
```

https://playertwo.plus/docs/sdk#call-saves

## 7. Results

Say what happened, one thing that got better, and offer the next go, focused. "Again" is one press and restarts in under
two seconds, without a trip to the title. Test every way a round can end: won, lost, out of time, quit, the other player
gone. In one of our games an extra on the results screen threw an error, and for seven hours no round reached its results.
Wrap the extras so they can never stop the screen, and let a scripted browser reach each ending before every release.

```js
p2.gameplay.won();                    // tells PlayerTwo's player this went well
p2.gameplay.stop();                   // a menu is up: the round is over
```

https://playertwo.plus/docs/sdk#call-gameplay

## Before you call it done

- [ ] Title to moving in three presses or fewer, on keys, pad, mouse and touch.
- [ ] Every screen opened at the six sizes above, `cut()` empty.
- [ ] Back works from every screen. Focus is visible on every screen.
- [ ] Every ending reaches a results screen, and "Again" works from each.
- [ ] A new player started a real round without help.
