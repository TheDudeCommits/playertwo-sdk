# Refusal codes

Every refusal is an `Error` with `code` and `status`. Rooms have their own table in the `playertwo-rooms` skill, and the
store in `playertwo-earn`. Source: [when a call is refused](https://playertwo.plus/docs/sdk#call-errors).

| Code | Status | From | What to do |
| --- | --- | --- | --- |
| `not-on-player-two` | none | `init` | Play on alone. Keep listening for `ready`. |
| `not-connected` | 409 | `init` | A game on its own site with Connect turned off in its studio. Turn it on. |
| `signed-out` | 401 | any | Play on without services. |
| `offline` | 0 | any | Keep the change on the device and try again later. |
| `guest` | 403 | the store, `p2.calls.run` | Offer `p2.signUp()`, then try again once signed in. |
| `demo` | 403 | trophies | Trophies come with the full game. Say nothing, or say that. |
| `too-soon` | 409 | trophies, scores | The session is under ten seconds old. Send it again after that. |
| `unknown-trophy` | 404 | `p2.trophies.unlock` | The key is wrong, or the trophy is retired. Compare with `list_trophies`. |
| `server-only` | 403 | `p2.trophies.unlock` | Give it from room code or your server. |
| `revoked` | 403 | `p2.trophies.unlock` | PlayerTwo took it back from this player. Don't retry. |
| `trusted` | 403 | `p2.scores.submit` | Send it from room code or your server. |
| `out-of-range` | 422 | `p2.scores.submit` | Outside the board's `min` and `max`. Fix the score or the bounds. |
| `cooldown` | 429 | `p2.scores.submit` | Too soon after the last score on this board. Keep the best and send that. |
| `read-first` | 409 | `p2.saves.put` | Read the slot (`get` or `list`) before writing over it. |
| `version` | 409 | `p2.saves.put` | Another device saved. `e.version` is the one there: read, merge, put again. |
| `conflict` | 409 | `p2.studio.saves.set` | Another of the studio's games wrote. `e.rev` is the one there: read, merge, set again. |
| `full` | 409 | saves, stats | 8 slots, or 200 stats, already. |
| `too-big` | 413 | saves | Over 1 MB. Split it or make it smaller. |
| `trial-over` | 402 | any | The free trial is used up. PlayerTwo closes the game with Buy. |
| `trial-paused` | 409 | any | The trial's time isn't being counted. Play on without services. |
| `unknown-feed` | 404 | `p2.feeds.get` | No feed by that name. |
| `no-feeds` | 409 | `p2.feeds.get` | Not in the desktop app yet. |
| `no-such-call` | 404 | `p2.calls.run` | No call by that name. |
| `paused` | 409 | `p2.calls.run` | The studio paused it. |
| `unknown-input`, `missing-input`, `bad-input` | 422 | `p2.calls.run` | `e.field` says which. |
| `too-many` | 429 | `p2.calls.run` | The player's own limit. `e.retryAfter` is in seconds. |
| `cap-reached` | 429 | `p2.calls.run` | The game's cap for the UTC day. `e.until` is when it opens again. |
| `busy` | 429 | `p2.calls.run` | Over 600 asks a minute in one session. |
| `upstream` | 502 | `p2.calls.run` | The outside API said no. `e.upstream` is its status. |
| `upstream-timeout`, `upstream-too-big`, `upstream-unreachable`, `upstream-not-json` | 504, 502 | `p2.calls.run` | No usable answer from the outside API. Show the game's own fallback. |
| `secret-lost` | 503 | `p2.calls.run` | The studio sets the call's secret again. |

## Limits behind the refusals

| What | Limit |
| --- | --- |
| Unlocks | 20 a minute a session, none in its first 10 seconds |
| Stats | 200 a player a game, whole numbers, 20 in one call, 120 calls a minute |
| Scores | 60 a minute a session, plus each board's own wait |
| Saves | 8 slots, 1 MB each, 60 writes a minute a session |
| Reads | 240 a minute a session |
| `p2.track` | 200 a page load, 12 keys of data |
| Error reports | 10 a page load, each message and place once |

Full list: [limits](https://playertwo.plus/docs/sdk#rules-limits).
