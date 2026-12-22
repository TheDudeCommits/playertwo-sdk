---
name: playertwo-loading
description: Gets a browser game from the click to play quickly, and faster the second time. Covers a load budget, what to fetch first, compression, caching, honest progress and never showing a black screen. Use when a game takes long to start, shows black or a stuck bar, ships big files, or before publishing a build.
license: MIT
---

# Loading

Two clocks matter: the first picture, and the first moment the player can act. Give each a number and check both on a
slow line, with an empty cache, every release.

| From the click, on 20 Mbit/s with an empty cache | Aim |
| --- | --- |
| something drawn that is yours | under 1 s |
| a menu that answers | under 5 s |
| moving in the game | under 10 s |
| fetched before the menu | under 10 MB, under 5 MB on a phone |
| second visit, to the menu | under 2 s |

These are hard. Loading the first duel of our sword game took 49.9 s on that line after the press; fetching the likely
one behind the title brought it to about 20 s. That is much better, and still not good. Write your real figure down.

## 1. Measure as a stranger does

Use a private window with the cache off, at a throttled 20 Mbit/s and 40 ms, and again as a phone at 9 Mbit/s and 150 ms with
the processor slowed four times. Note: first picture, menu ready, play ready, files, megabytes, and the longest freeze.

```js
// Paste after the menu shows: the ten largest files and the total.
const files = performance.getEntriesByType("resource").map((r) => ({ file: r.name.split("/").pop(), kb: Math.round(r.transferSize / 1024), ms: Math.round(r.duration) }));
console.table(files.sort((a, b) => b.kb - a.kb).slice(0, 10));
console.log(files.length, "files,", (files.reduce((s, f) => s + f.kb, 0) / 1024).toFixed(1), "MB");
```

## 2. Draw something at once

Put a loading screen in `index.html` itself: plain HTML and inline CSS, your game's colours and name, no font and no
picture to wait for. On PlayerTwo the first thing the player sees is your page, and it is black until it paints.

- One loading screen from start to menu. Three in a row with black between them, which we have shipped, feel like
  three waits and a crash.
- Remove it only when the first real frame has been drawn, two frames later to be safe.
- If something fails, say so on it and offer "Try again". A bar that stops says nothing.

## 3. Sort every file into one of three piles

1. **Before the menu:** what the menu draws and plays. Nothing else.
2. **While the menu is up:** the most likely first match: that hero, that map, that music. Start as soon as the menu
   answers, in idle time, one or two files at a time.
3. **Later:** bosses, other maps, late sounds, other languages. Ask for them early in play, well before they are needed.

In one of our games the title fetched all 282 sounds. Forty-two were used there. Splitting them took the first 30 seconds
on a phone from 13.1 to 8.2 MB. In another, 32 packs (23 MB) moved to after the menu.

If a thing is asked for before it has arrived, move it to the front of the queue and use a stand-in: another variant of the
sound, a plain material. Never wait inside a frame.

Check: list the files fetched before the menu. Say out loud where each is seen or heard on the menu. Move the ones you
can't place.

## 4. Fewer trips

- **Relative paths.** Addresses from the root cost ours a redirect of 270 to 410 ms each, 19 or 20 times a load.
- **Preload the module chain.** Scripts that import scripts load one after another. Emit `<link rel="modulepreload">` for
  all of them, and make a test fail when the list is stale.
- **Nothing outside your game may block it.** A stylesheet from a font service held back every script of ours by 0.35 s.
  Pack fonts with the game and use `font-display: swap`.
- **One copy of the main script.** A tag and an import of the same file with different addresses run the game twice.

## 5. Smaller files

| Kind | Do |
| --- | --- |
| pictures | WebP or AVIF for paintings; KTX2 for 3D surfaces, which also stays small in graphics memory |
| models | shrink pictures inside, then pack geometry |
| sound | one format that every browser plays (MP3 or AAC), mono for effects, 64 to 96 kbit/s; no WAV |
| scripts | minified, compressed with Brotli, one main file and a few you load later |

PlayerTwo's tool shrinks models and tells you what each would save before it changes anything. Give it the built folder,
never your sources:

```
node p2.mjs shrink dist            # says what it would save
node p2.mjs shrink dist --write    # replaces the files in dist
```

On 39 models from our own games it saved 16% with no change to the game, and 38% with `--meshopt`, which needs one line in
your loader. https://playertwo.plus/docs/hosting#shrink

Already compressed `.br` and `.gz` files are sent with the right encoding. After a push, read the tips in the answer: they
name big WAVs, unpacked models and files sent twice. https://playertwo.plus/docs/hosting#push-tips

## 6. The second visit

On PlayerTwo the page itself is always fresh, and each file of a build has that build's own address, which the browser keeps
for a year. So a second visit to the same build fetches almost nothing. Two things spoil it:

- Asking for files with a changing query (`?t=` and the time). Every visit is then a first visit.
- Pushing often. A new build is a new address, so a returning player may fetch its files again. Gather small fixes into
  one push, and keep the build small: it is paid for more than once.

On a site of your own, put a hash of the contents in each name and let those files be kept for a year. A service worker
isn't needed for either. On PlayerTwo it is off unless you turn it on, so if you call `register()`, catch the refusal.
https://playertwo.plus/docs/hosting#serving

## 7. Unpacking is loading too

Bytes are half of it. The other half is the page standing still while it unpacks.

- No task over 50 ms while a bar is showing. Split long work, or move it to a worker.
- Reading a canvas back from the graphics card is slow. A table of bullet holes built that way froze one of our games for
  5.8 s at every start; `getContext("2d", { willReadFrequently: true })` made it 0.16 s.
- Work that is the same every time belongs in the build. A search over 408 animation clips took minutes at first and
  under a second once done with a box tree; the result can ship as a file.
- Spread pure arithmetic (terrain, noise) over workers, one band each, and compare the result with the old one byte for
  byte.
- Don't warm up shaders in the title's first frame. Ours made 91 to 245 ms freezes exactly when players reached for
  "Play".

## 8. Honest progress

Weigh the bar by bytes and by work, never by a timer. It only moves forward. Tell PlayerTwo too:

```js
const p2 = await PlayerTwo.init();
loader.onProgress = (done, total) => p2.loading.progress((done / total) * 0.8);  // the last fifth is shaders
await warmUp((share) => p2.loading.progress(0.8 + share * 0.2));
p2.loading.done();                                                              // the menu answers now
```

PlayerTwo tells the player when a load looks stuck: 20 seconds without a byte or a step of your bar. So don't sit at 99%
while shaders compile; report that work as well. In your studio you see how far visits got, and where they stopped.
https://playertwo.plus/docs/sdk#analytics

## Before you call it done

- [ ] The table at the top filled in with real figures, empty cache, both lines.
- [ ] No black frame between the click and the menu, seen in a filmed load.
- [ ] No file before the menu that the menu doesn't use.
- [ ] Longest freeze under 200 ms, and the bar never stops for 5 s.
- [ ] Cut the network halfway: the player is told and can try again.
