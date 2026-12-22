---
name: playertwo-verify
description: Proves that a change to a game works by playing it the way a player does. Covers scripted runs, screenshots and films you can trust, comparing before and after, checks that are shown to fail first, and keeping old faults from returning. Use when about to say something is fixed or done, when tests pass but the game is broken, when two screenshots never match, or when setting up automated play.
license: MIT
---

# Verify

"It works" means: I did what a player does, on the build a player gets, and saw it. Anything less is a different sentence.
Use the one that is true:

| Say | When |
| --- | --- |
| "Fixed. I played X and saw Y" | you did |
| "Changed, tests pass, not seen in play" | you didn't look |
| "Can't check here: needs a real phone" | that is an answer too |

## 1. Walk the player's path

- Start from the address a player opens, in a fresh window: no saved data, no debug flag, no special start.
- Press real keys and real buttons. Calling `game.startLevel(3)` skips the part that is broken.
- Go to the end. Then go round again: the second match finds what the first left behind.
- Test the built game, not only the development server. File names, compression and paths differ.
- Measure the way in that players use. Read your script beside a film of someone playing: is it the same path?

## 2. Prove the check first

A check that can't fail is decoration. Before you trust one:

1. Break the game on purpose in the way it should catch.
2. See it fail, with a message that names the fault.
3. Mend it and see it pass.

Real ones that passed for the wrong reason: a check for bare ground that skipped every mesh with "terrain" in its name; a
leg-speed check that read zero because the legs were frozen; a leak that was the test tool's own handle; a list of files
filtered to nothing.

- **Nothing checked is a failure.** Print how many things were looked at, and fail at zero.
- Never loosen a limit to get a pass. If the limit is wrong, change it in its own commit and say why.

## 3. Scripted play

```js
// Playwright, hidden browser. Waits for things to be true, never for a number of seconds.
import { test, expect } from "@playwright/test";
test("a new player reaches results and plays again", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.GAME_URL);
  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() => window.__game?.state === "play");
  await page.keyboard.down("KeyD"); await page.waitForFunction(() => window.__game.player.x > 5); await page.keyboard.up("KeyD");
  await page.waitForFunction(() => window.__game.state === "results", null, { timeout: 120_000 });
  await page.getByRole("button", { name: "Again" }).click();
  await page.waitForFunction(() => window.__game.state === "play");
  expect(errors).toEqual([]);
});
```

- Show the state to tests (`window.__game`), read only. Don't let tests change it, except through a seed and a speed.
- Seed everything: the same run twice gives the same result. Run it twice to prove it.
- Don't let a test depend on who wins. Make the scripted player unkillable, or script both sides.
- Reach every ending: won, lost, out of time, quit, the other player gone.
- Wait for the state, not for the loading screen to vanish.
- A game that locks the mouse: put a stand-in for `requestPointerLock` in the page first (see `playertwo-controls`).

## 4. Screenshots worth trusting

Two loads of the same build of one of our games differed in a third of all pixels, because lanterns flicker and leaves
drift on clocks of their own. So a plain before-and-after proves nothing.

**Freeze one frame and draw it three times: off, on, off.** Same page, same moment, only your change switched.

```js
// In the page: draw one frozen moment and count the pixels that differ.
export function shots(renderer, scene, camera, setChange) {
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const shot = (on) => { setChange(on); renderer.render(scene, camera); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n; };
  const off = shot(false), on = shot(true), back = shot(false);
  return { noise: differ(off, back), change: differ(off, on), of: w * h };      // noise must be 0
}
```

If `noise` isn't zero, something still moves. Find it before you read `change`.

- Take pictures from the player's camera, in the middle of play, at the player's size. A posed close view hides what they
  see.
- Look at them full size. Thumbnails hide crossed arms, missing faces and unreadable text.
- A black or empty picture is a failed test, not a dark scene. Check the spread of brightness.
- Reading "it looks right" from your own change is weak. Ask what is worse than before, and look for that.

## 5. Film for anything that moves

Stills can't show shaking, popping, sliding or a late hit. One of our games got better marks on its stills round after
round while it became worse to play.

- Film ten seconds of play and step through the parts that matter.
- Better, measure: the largest jump of the camera, of each bone, of each foot on the ground, frame by frame.
- Compare with the last version you were happy with, same seed, side by side.

## 6. What a hidden browser can't tell you

| It can | It can't |
| --- | --- |
| errors, state, endings, counts, bytes | frame rates |
| most pictures | shader faults of real graphics drivers: a negative base in `pow` is fine here and black on a Mac |
| that a sound was started | how it sounds |
| layout at every size | how it feels under a thumb |

For the right-hand side use a real computer and a real phone, and say which.

Compile every shader in a real browser before a release. A word reserved in the shader language (`half`) broke one of ours
without a visible error.

## 7. Faults that come back

- Each fixed fault leaves a check behind, named after it, seen to fail on the old build.
- Keep it fast: under a minute for the ones run on each change, the rest before a release.
- A test that sometimes fails is a fault in the test or the game. Find out which before you run it again.
- Test the published build after you push. Give it a minute: one of our checks failed only because the new files weren't
  out yet. `p2.build.id` tells you which build answered.

With PlayerTwo you can put a build out to testers before players get it, and go back with one press:
https://playertwo.plus/docs/hosting#push

## 8. Reporting

Three lines: what you did, on which build and device, what you saw. Then what you did not check. Add the picture, the film
or the numbers. If someone else can repeat it from your words, it is a good report.

## Before you call it done

- [ ] The player's path walked on the built game, twice in a row, no errors.
- [ ] The new check seen failing without the change.
- [ ] Off, on, off: noise 0, change where you expected it and nowhere else.
- [ ] Every ending reached.
- [ ] What you couldn't check, written down.
