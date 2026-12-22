---
name: playertwo-accessibility
description: Lets more people play a game. Covers captions, contrast and text size, colour that is never the only sign, less motion and flashing, remapping, one-handed and one-button play, assists and screen readers for menus. Use when planning settings, before a release, when players report motion sickness, tiny text or colours they can't tell apart, or when a game needs fast or two-handed input.
license: MIT
---

# Accessibility

Most of this is cheap when it is in from the start, and all of it helps people who would never call themselves disabled:
in sunlight, with a baby on one arm, on a bus with the sound off.

Build these seven, in this order. Each has a test you can run today.

## 1. The game makes sense without sound

- Captions for speech, and for sounds that matter: "[footsteps, left]". On by default until the player says otherwise.
- Each line stays 1.8 seconds plus its length divided by 13 characters a second. New lines wait in a queue; a short
  warning may cut in, and the line it broke comes back.
- At most two lines of about 40 letters. White on a dark bed of 60 to 80%, 4.5% of the picture's height or more.
- Every warning sound has a sign on the screen, with its direction.

```js
export const readingTime = (line) => Math.min(10, 1.8 + line.length / 13);      // seconds
```

Test: play a whole round muted.

## 2. The game makes sense without colour

- Never colour alone. Add a shape, an icon, a word, a pattern: teams get different badges, rarities a letter.
- Red against green is the pair that fails most often. Blue against orange survives.
- Offer to choose enemy and ally colours. That beats three named filters.

Test: turn the picture grey and play.

```js
document.documentElement.style.filter = "grayscale(1)";
```

## 3. It can be read

- Body text 16 px or more on a phone and 18 px on a computer. In a game window that scales, size text by the window:
  2.2% of its height or more.
- Contrast 4.5 to 1 for text, 3 to 1 for large text and signs. Measure it against the brightest and darkest scene behind it,
  or put a bed under it.
- Text size in settings: 100, 125, 150%. Test the longest screen at 150%.
- No sentences in capitals, no thin strokes for small text.

```js
// Contrast of two colours, each [r, g, b] from 0 to 255. 4.5 or more for text.
export function contrast(a, b) {
  const light = (c) => { const [r, g, bl] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
```

## 4. It doesn't make people ill

- Settings for: camera shake, bob, motion blur, flashes, and the width of view (up to 100 degrees or more in first
  person).
- Start with less when the device asks for it:

```js
const { reducedMotion } = await p2.device.get();         // or matchMedia("(prefers-reduced-motion: reduce)").matches
if (reducedMotion) Object.assign(settings, { shake: 0, bob: 0, flashes: "soft" });
```

- **Flashes: never more than three in a second** over a large part of the picture, and none in strong red. This is a safety
  rule, not a preference. It applies with every setting. Check by script on filmed play: count swings of brightness of over
  a tenth, on more than a quarter of the picture, in each second.
- "Less motion" takes away movement that isn't the player's own: sliding menus, a swaying title, zooms. What tells the
  player something stays, in another form.
- Keep the horizon level in first person. Offer a small dot in the middle.

## 5. It can be controlled

- Remap everything, on every device (see `playertwo-controls`).
- **Hold or press,** as a choice, for aim, sprint, crouch and block.
- No fast tapping as the only way: offer hold instead.
- No two buttons at once for anything needed to finish the game.
- **One hand:** can the whole game be played with the mouse alone, or with one side of the keyboard? If aim and movement
  need both hands, offer automatic movement or automatic fire.
- Look speed from a tenth to three times the default. Dead zones the player can change.
- Generous targets: 44 px or more on a screen.

Test: play a round with one hand, then with one finger on a phone.

## 6. It can be slowed and helped

Assists belong in settings, off or on at any time, without a warning, a penalty or a joke.

| Assist | Costs little to build |
| --- | --- |
| game speed 70 to 100% | when everything reads one clock (see `playertwo-game-feel`) |
| longer warnings before attacks | one number per attack |
| more time to press | widen windows by a share |
| aim help | slow the look near a target |
| skip this part | after three failures, offered once |
| can't be hurt | one flag |

Trophies: give them with assists on. If a board of scores needs the same rules for all, give assisted runs their own
board and say so before the run, not after it.

Pause anywhere a match with others allows it. Save often enough that five minutes is a useful visit.

## 7. Menus work with a screen reader

Build menus in HTML over the canvas and most of this is free.

- Real `<button>`, `<input>`, `<label>` and headings. A `<div>` with a click handler can't be reached.
- Focus is visible: an outline of 3 px that stands out from what is behind it.
- Opening a panel moves focus into it; closing gives it back. The canvas has a name.
- Say changes in play that matter through one polite live region:

```html
<canvas id="game" tabindex="0" aria-label="Harbour Run, game screen"></canvas>
<p id="say" aria-live="polite" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden"></p>
```

Test: with the screen off, use the computer's screen reader from the title into a round and to the settings.

## 8. Ask before the game starts

On first run, one screen: text size, captions, less motion, and "more options". The four that matter most, before the first
thing that could hurt or lose someone. Keep the answers with the player, so they hold on every device:

```js
await p2.saves.put("comfort", { textSize: 125, captions: true, motion: "less" }, { version: 1 });
```

https://playertwo.plus/docs/sdk#call-saves

Say on your game's page what it offers, plainly: "captions, remapping, one-handed play, less motion".

## Before you call it done

- [ ] One round each: muted, in grey, with one hand, at 150% text, with less motion.
- [ ] No text under 4.5 to 1, measured on real screens of play.
- [ ] No more than three large flashes in any second, checked on film.
- [ ] Every setting works during a round and is still there after a reload.
- [ ] Someone who needs one of these has played it. If you couldn't find anyone, say so.
