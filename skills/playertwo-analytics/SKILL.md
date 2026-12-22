---
name: playertwo-analytics
description: Find out what players do in a game on PlayerTwo and decide what to fix next. Covers events worth sending, funnels from page to play to purchase, reading retention and session length, errors and freezes by build, phones against computers, telling a real change between two builds from chance, and a weekly routine. Use when players leave early, a release may have broken something, or nobody knows what to work on.
license: MIT
---

# Decide with numbers

Numbers say where players leave. They don't say why. So: find the biggest drop, watch someone reach that spot, fix it,
look at the same number again.

## 1. What you get with no work

`get_game_analytics` with `{ "slug": "your-game", "days": 30 }`, for the 30 days:

- How far visits got: opened, loaded, shown, ready, played, closed.
- Load times, session length, frame rate: the middle one (`p50`) and the slow end.
- Who came back after 1, 7 and 30 days.
- All of it by build, device, browser, country and source.
- The store: asked, refused and why, paid.

Your own team and your testers are left out. Two calls make it truthful: `p2.loading.done()` when the first screen can be
used, and `p2.gameplay.start()` when play begins. Without them "ready" and "played" are guesses.

## 2. Send a few events

Ten good ones beat a hundred. Send one when the player reaches a step or makes a choice:

```js
p2.track("tutorial_done", { secs: 48 });
p2.track("level_start", { level: 3, tries: 2 });
p2.track("level_end", { level: 3, won: false, secs: 71, by: "spikes" });
p2.track("menu_open", { from: "death" });
```

- Names: small letters, digits and `_`, up to 32, starting with a letter. Past tense or a noun, one style for all.
- Up to 12 keys, text up to 120 characters. 200 events a page load: never one a frame, never one a coin.
- Put the reason in: `by: "spikes"` is what tells you which trap is unfair.
- Never a name, an email or what someone typed.

Write the list down with what each question is. An event nobody has a question for gets deleted.

## 3. The funnel

`get_game_funnel` takes 2 to 8 steps in order, your names and PlayerTwo's own:

```json
{ "slug": "your-game", "days": 30, "per": "player",
  "steps": ["p2.open", "p2.ready", "p2.play", "tutorial_done", "level_end"] }
```

Read `ofPrevious`: the share of the step before that got here. The lowest one is your next job.

| Drop between | Usual cause | Look at |
| --- | --- | --- |
| `p2.open` and `p2.loaded` | A big download, or a file that fails | Load time by device. `playertwo-loading` |
| `p2.loaded` and `p2.ready` | Work on the main thread, shaders, a stuck promise | `stalled` and `nogpu` in the same answer |
| `p2.ready` and `p2.play` | The menu: they don't see how to start | Watch one person |
| `p2.play` and your first goal | Too hard, unclear, or slow | `level_end` by `by` |
| `p2.store.ask` and `p2.purchase` | Guests, the price, no balance | `reasons` in the store's part. `playertwo-earn` |

`p2.play` counts a first press when a game never says `start()`: the answer says how many were inferred.

## 4. Coming back

`retention` has the share back after 1, 7 and 30 days, each with `of`: how many players it rests on.

- Day 1 is the first session: was it good, did it end on a reason to return?
- Day 7 is depth: is there something new to do?
- Compare with your own last month. Compare with others through `get_game_milestones`: its `compare` sets you beside games
  of your kind on PlayerTwo.

Session length has a middle and a tail. A middle of two minutes in a game whose good part starts at five means most never
saw it. Move the good part.

## 5. Errors and freezes

Uncaught errors come in by themselves. Send those you catch too:

```js
try { loadLevel(n); } catch (err) { p2.errors.report(err, "level " + n); showRetry(); }
p2.bugs.context({ level: n, mode, seed });        // where they are, on every report from here
```

`get_game_events` lists errors, the most seen first, with the builds and the line. Sort by **how many visits**, not how
many times: one broken tab can send ten.

A page that answers nothing for 8 seconds (20 while loading) is kept as a freeze, in `get_bug_reports` under `freezes`,
with the file it was on.

PlayerTwo tells the studio when far more players than usual hit an error or a freeze, or when a new error comes with a new
build: by notification, push and email, and as the `errors` webhook for Discord or your own tools. `get_game_events`
answers the latest as `alert`: what, on which build, and how many players. Look there first.

After a release, look at the new build alone. An error whose `builds` has only the new one came with it. Go back first
(`make_build_live`), then fix.

## 6. Did it help?

Two builds never have the same number, even when they are the same. `helpers/compare.mjs` says if a difference is real:

```
node compare.mjs 200/290 238/301        # played, out of shown: the old build, the new build
```

- Fewer than about 100 visits on a side says very little. Wait.
- Compare whole weeks: weekends differ from weekdays.
- Change one thing at a time where you can. Otherwise you learn that something helped, not what.
- Look at the number you meant to move, and one you didn't want to hurt. A shorter tutorial that loses day 7 is a loss.

## 7. Phones apart from computers

Read everything by device once. Players on phones often stay a fraction as long, and one average hides it. When phones
are far behind, look at touch buttons and frame rate before you look at levels. `measured.budget` in the analytics holds the phone budget, each line met or not. See `playertwo-phone`.

## 8. The raw events

For a question the tools don't answer, take the events themselves (REST, with your agent key):

```
curl "https://playertwo.plus/api/v1/agent/games/your-game/export?days=30&format=ndjson&name=level_end" \
  -H "Authorization: Bearer $P2_AGENT_KEY" -o level_end.ndjson
```

5,000 a page, newest first. The page before: `&before=` with the `x-next` header's value. Players are your game's own ids.
Keep the file out of the repository.

## 9. Every week, twenty minutes

1. `get_game_analytics` for 7 days: players, load time, day 1. Anything a fifth worse than last week?
2. Errors on the live build: the top one.
3. `get_bug_reports`: what do several say?
4. The funnel: the lowest step. One idea to raise it.
5. Pick **one** thing. Write down the number now and what you expect. Look again next week.

Say how many players a number rests on, every time you give it to someone.

## More

Docs: [events](https://playertwo.plus/docs/sdk#call-track), [errors](https://playertwo.plus/docs/sdk#call-crashes),
[analytics](https://playertwo.plus/docs/sdk#analytics), [bug reports](https://playertwo.plus/docs/sdk#reports-read),
[how frame rate and load time are measured](https://playertwo.plus/docs/measured#mark).
