# The calls map

Every call on `p2`, what it is for and what it answers. The types are in the npm package `playertwo-sdk` (`index.d.ts`).
The last column is the skill that covers it.

## Starting

| Call | For | Skill |
| --- | --- | --- |
| `PlayerTwo.init(options)` | Start. Answers `p2`, or is refused off PlayerTwo | sdk |
| `PlayerTwo.on("ready", fn)` | PlayerTwo found after `init` gave up | sdk |
| `PlayerTwo.ready` | A promise of the same `p2`, for other files | sdk |
| `PlayerTwo.env` | `"p2"`, `"local"` or `"disabled"` | sdk |
| `PlayerTwo.transfer(options)` | On your old site: hand a player's progress over | saves |

## The player

| Call | For | Skill |
| --- | --- | --- |
| `p2.player`, `p2.game`, `p2.test`, `p2.demo`, `p2.guest`, `p2.params`, `p2.app`, `p2.brought`, `p2.onAir` | What `init` knows | sdk, clips |
| `p2.me()` | The same, asked again | sdk |
| `p2.identity()` | A signed token for your own server | sdk |
| `p2.signUp({ why })` | Ask a guest to make an account | sdk |
| `p2.avatar()`, `p2.items.list()` | Their creature in pixels and 3D, what they wear | sdk |
| `p2.friends.add(id)`, `.status(ids)`, `.requests()`, `.accept(id)`, `.decline(id)` | Friend requests in your game, from the player's own press | sdk |
| `p2.report(id, { reason, text })` | Report another player | rooms |

## Progress and saves

| Call | For | Skill |
| --- | --- | --- |
| `p2.trophies.list()`, `.unlock(key)` | Trophies | progress |
| `p2.stats.get(key)`, `.set(key, n)`, `.add(key, n)` | Whole numbers kept for each player | progress |
| `p2.scores.submit(board, value, { stats, tags })`, `.list(board, options)`, `.runs(board, options)`, `.challenge(board)` | Leaderboards, "Beat my score" links | progress |
| `p2.saves.list()`, `.get(slot)`, `.put(slot, data, { version })`, `.delete(slot)`, `.import(code)` | Cloud saves | saves |
| `p2.studio.saves.get(slot)`, `.set(slot, text, { rev })`, `.list()`, `.on("change", fn)` | Saves shared by a studio's games | saves |

## Playing together

| Call | For | Skill |
| --- | --- | --- |
| `p2.rooms.join(options)`, `.create(options)`, `.party(options)`, `.world(name, options)` | Get a room | rooms |
| `p2.rooms.live(options)`, `.watch({ room })`, `.replays(options)`, `.replay(id)` | Watch | rooms |
| `p2.rooms.simulate({ lag, jitter, loss })` | A bad line, on purpose | rooms |
| `p2.party.get()`, `.lead()`, `.on("lead", fn)` | The player's party | rooms |
| `p2.invite(params)` | A link that opens your game with these params | rooms |
| `p2.presence.set(text, { join })` | The line friends see, with Join | rooms |
| `p2.travel.to(slug, options)`, `.home()`, `.links()` | Doors to other games, the party with them | rooms |

## Money

| Call | For | Skill |
| --- | --- | --- |
| `p2.store.list(options)`, `.owned()`, `.access()`, `.sold(refs)`, `.deal()` | What is for sale, what they have | earn |
| `p2.store.buy(key)`, `.pay(chargeId)`, `.open(options)`, `.onTryOn(fn)` | Sell | earn |
| `p2.addons.list()`, `.has(key)` | Add-ons sold on your page | earn |
| `p2.donate.available()`, `.open()`, `.button(options)` | Donations | earn |
| `p2.ads.available()`, `.rewarded()`, `.break()` | Ads | earn |

## Getting played

| Call | For | Skill |
| --- | --- | --- |
| `p2.moments.offer()` | Offer to share a new best or rare trophy | clips |
| `p2.clips.available()`, `.setup(options)`, `.mark(label, options)`, `.offer(label)`, `.audio(source)` | Clips of play | clips |
| `p2.creator.available()`, `.open(options)`, `.stop()`, `.on("start", fn)` | A player's own video | clips |
| `p2.camera.available()` | Whether a face cam may be asked for | clips |
| `p2.notify.ask({ why })`, `.allowed()` | Notices from your game | clips |

## The screen and the device

| Call | For | Skill |
| --- | --- | --- |
| `p2.music.available()`, `.open({ tab })`, `.now()`, `.on("change", fn)` | The player's own music over the game: radio, songs, files, YouTube links | audio |
| `p2.music.stations({ q, tag })`, `.search(words)`, `.play(row)`, `.pause()`, `.next()`, `.previous()`, `.stop()`, `.volume(level)`, `.duck(level, ms)`, `.favourites()`, `.favourite(row, on)` | A radio of your game's own | audio |
| `p2.device.get()` | A quality tier: `low`, `mid` or `high` | phone |
| `p2.screen.edges(true)` | Use the whole screen; what is under the notch | phone |
| `p2.touch.controls(options)`, `.device()` | A stick and buttons | phone |
| `p2.haptics.tap()`, `.pulse(ms)`, `.stop()`, `.supported` | Vibration | phone |

## Running it

| Call | For | Skill |
| --- | --- | --- |
| `p2.loading.progress(f)`, `.done()` | How far loading is | sdk |
| `p2.gameplay.start()`, `.stop()`, `.won()`, `.made(what)` | When play begins and ends | sdk |
| `p2.on("overlay", fn)`, `("flush", fn)`, `("ad", fn)`, `("friend-request", fn)`, `("friend-added", fn)` | What PlayerTwo tells the game | sdk |
| `p2.track(name, data)` | Your own events | analytics |
| `p2.errors.report(err, where)`, `.off()` | Errors you caught | analytics |
| `p2.bugs.context(values)` | Where the player is, for bug reports | analytics |
| `p2.build.id`, `.live()`, `.onNewer(fn)`, `p2.reload()` | Which build this is, and moving to a newer one | deploy |
| `p2.feeds.get(name)` | Outside data PlayerTwo fetches for you | mcp |
| `p2.calls.run(name, data)` | An outside API whose key stays secret | mcp |
| `p2.call(name, args)` | Any call by its name | engines |
