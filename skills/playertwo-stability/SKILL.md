---
name: playertwo-stability
description: Keeps a browser game running. Covers crashes, lost WebGL contexts, memory that grows, leaks between matches, soak tests, bad numbers in shaders and sound, and error reports with a replay. Use when a game crashes, freezes, goes black or silent, reloads itself on a phone, slows down after several rounds, or before a release.
license: MIT
---

# Stability

Aim at zero: no uncaught errors, no black screens, no reloads in an hour of play. Every crash gets a cause, a fix, and a
test that fails without the fix.

## 1. Hear about it

On PlayerTwo uncaught errors reach your studio by themselves. Add what only your game knows, so a report can be played
again:

```js
const p2 = await PlayerTwo.init();
p2.bugs.context({ level: "harbour", mode: "duel", seed: 48213, quality: "mid" });  // goes with every bug report
try { await loadLevel(id); } catch (err) { p2.errors.report(err, "loadLevel"); showRetry(); }
```

A player's bug report on a computer or tablet carries the last 20 seconds of play. A page that stops answering is shown as
frozen, with where it was held, in browsers that can say. https://playertwo.plus/docs/sdk#call-crashes and
https://playertwo.plus/docs/sdk#bug-reports

Read them by how many players each hit, not by how many times it was thrown. Then reproduce with the seed. No
reproduction, no fix: say "guarded, cause unknown" and keep it open.

## 2. The loop never dies

```js
function frame(now) {
  requestAnimationFrame(frame);            // first: one bad frame must not be the last
  try { step(now); draw(); failures = 0; }
  catch (err) { p2.errors.report(err, "frame"); if (++failures > 30) stopAndExplain(err); }
}
let failures = 0;
```

Extras (clips, trophies, ads, share cards) are wrapped, so they can never stop the game. An error in one of ours kept
every round from reaching its results for seven hours.

## 3. A lost WebGL context

Phones take the graphics context away when memory is short, when the player switches apps, or after a long pause. Test it
on purpose:

```js
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); game.pause(); showNotice("Restoring the picture..."); });
canvas.addEventListener("webglcontextrestored", () => { rebuildRenderTargets(); hideNotice(); });
// in the console, in the middle of play:
const lose = renderer.getContext().getExtension("WEBGL_lose_context");
lose.loseContext(); setTimeout(() => lose.restoreContext(), 2000);
```

Three.js uploads geometry and pictures again by itself. What you drew into render targets, and any picture whose source
you threw away, is gone: redraw or fetch it. If you can't restore, save the run and offer a reload with one button.

On PlayerTwo, `p2.reload()` reloads the game's page and refuses to loop. Save first; the `flush` event asks you to:

```js
p2.on("flush", () => p2.saves.put("run", game.snapshot(), { version: 3 }));
```

https://playertwo.plus/docs/sdk#reload

## 4. Memory that grows

Play the same match ten times and compare. Everything should level off after the second.

| Count after each match | Where |
| --- | --- |
| geometries, textures, programs | `renderer.info.memory`, `renderer.info.programs.length` |
| heap after a forced collection | the browser's memory tool |
| listeners, timers, audio nodes | wrap `addEventListener`, `setInterval` and node creation in a counter for tests |
| matches still alive | a `WeakRef` to each match object, checked after a collection |

What we found that way, each invisible in a single match:

- One listener on the page, added per match, held the whole match. After five duels five were alive. Tie listeners to an
  `AbortController` and abort it at the end.
- A module-level `Set` of bodies was never emptied: the heap grew from 473 to 755 MB. Emptying it at the
  end of a match cut that growth in half.
- Shadow maps and render targets are not freed with the scene. Textures rose from 43 to 58 over ten rounds. Call
  `dispose()` on them by hand.
- A cache with no limit is a leak. Give it a size and drop the oldest.

```js
const match = new AbortController();
addEventListener("keydown", onKey, { signal: match.signal });
function end() {
  match.abort();
  scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
  for (const light of lights) light.shadow?.map?.dispose();
}
```

Shared things (the player's model, the font) are left out of that sweep: keep them in one place and mark them.

**Phones.** A tab is closed without a word when it takes too much. There is no warning and no error, just a reload. Some of
our sports games held 0.9 to 1.2 GB in a match. Aim under 400 MB: smaller pictures first (a 2048 picture with its small
copies is about 22 MB in graphics memory unless it is KTX2), then drop processor-side copies you never read again, then load
one hero, not three.

A test tool can leak too. Before you hunt, run the counter on an empty scene.

## 5. Bad numbers

- **`pow(x, 2.0)` with a negative `x` is not a number on Apple and Windows graphics drivers.** It then spreads through
  blur and bloom until the screen is black. It bit two of our games. Write `x * x`. For other powers use
  `pow(max(x, 1e-6), y)`. Software drawing hides this, so a test there proves nothing: search your shaders for `pow(`.
- **A NaN that reaches the sound graph silences it for good.** Check values before `setValueAtTime`, and watch the output:
  if it isn't finite, rebuild the graph.
- **A NaN in a position spreads through physics in a few ticks.** In development, check positions after every step and stop
  at the first bad one, with the tick and the name.
- `smoothstep` with its edges the wrong way round, `normalize` of a zero vector and division by a zero time step are the
  usual sources.

## 6. Browsers differ

- Some have no background shader compile. One of our games held the page for one to two minutes there. Compile one program
  at a time and give the page back between them.
- An audio context starts suspended until the player's first press. Resume it on every press until it runs, and again
  after a phone call or a tab switch.
- Storage may be refused in private windows and inside frames. Wrap every `localStorage` call; use `p2.saves` for what must
  last.
- Never hold a file's bytes for two readers without counting them. When the first took over the buffer, the second got
  nothing, but only when both fighters were the same.

## 7. The soak

A bot plays for an hour through every mode, with this written once a minute: frame summary, memory counts, errors, the
state of the match. Include the odd things: resize, rotate, hide the tab for a minute, lose the context, drop the network,
mash every button on every menu.

Speed up only what you can: a match run at ten times the speed tests rules, not memory or sound.

## Before you call it done

- [ ] An hour's soak, no uncaught error.
- [ ] Ten matches: counts flat after the second.
- [ ] Context lost and restored in play, in a menu and while loading.
- [ ] No `pow(` on a base that can be negative.
- [ ] Every ending of a round reached by a script in a real browser.
- [ ] One forced error found in your studio, with its context.
