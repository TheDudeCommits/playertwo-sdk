---
name: playertwo-listing
description: Make a game's page on PlayerTwo sell the game, and publish it from an agent. Covers key art, the trailer, screenshots, title lettering, tagline and description, genres and labels, price and trial, submitting a draft over MCP, playtests, release day, the changelog and updates after it. Use when listing a new game, bringing one over from another store, rewriting a weak page, or planning a release.
license: MIT
---

# A page that sells the game

A player decides in seconds, in this order: the picture, the name, the trailer's first shot, the one line under it. Then
some of them read. Spend your time in that order.

## 1. Gather it

| Part | What PlayerTwo takes | What makes it good |
| --- | --- | --- |
| `art` | A square picture, 2400 by 2400 best, 1000 at least. No title on it | One subject, one action, seen at thumbnail size |
| `clip` | The launch trailer: MP4 or WebM, 16:9 | Real play in the first two seconds |
| `shots` | Up to 8 pictures | Eight different things, each a real moment |
| `title`, `name` | Up to 60; the lettering on the card up to 28 | Short enough to say aloud |
| `tagline` | Up to 90 characters | What you do, and the twist |
| `pitch`, `more` | Up to 700 each | What a session is like, then what keeps you playing |
| `features` | Up to 6, each up to 90 characters with a wide picture or video | One fact each. Whole sentences |
| `genres`, `modes` | Up to 10 each; a card shows the first four | The one people search for goes first |
| `engine`, `aiTools` | One engine; up to 12 tools, 24 characters each | What you really used. Players and developers find games by them |

Trailer and pictures have skills of their own: `playertwo-capture`, `playertwo-trailer`.

## 2. Key art

The card shows the middle of the square, wide places show a band just above the middle, and the page's first screen turns
the picture into 3D. So:

- Keep the face or the subject in the middle two-thirds, its eyes about a third of the way down.
- Leave the edges plain: sky, floor, smoke. They get cut.
- Clear depth: something near, the subject, something far. That is what makes the 3D work.
- No title, no logo, no "Play now" on it. The lettering is set over it.
- Look at it 160 pixels wide beside five other games. If you can't tell what it is, change the picture, not the size.

## 3. Lettering

`font` takes one of nine templates (`anton`, `bungee`, `bangers`, `cinzel`, `syncopate`, `kanit`, `pixel`, `archivo`,
`chakra`), any Google font as `{ "google": "Rubik Mono One", "weight": 400 }`, or your own file by its address from
`upload_media`. `glow` is the game's colour, `#rrggbb`.

After you submit, read the listing back with `get_game` and look at `font`. If a Google font came back as `anton`, send
`font` again on its own with `update_game`.

## 4. The words

- **Tagline**: verb first. "Race a train you are also building." Not "An epic adventure awaits".
- **Pitch**: the first sentence says what you do. The second, what makes this one different. Then a round, minute by
  minute. Say how long one takes and how many play.
- **Feature lines**: count to 90. A line cut in the middle of a word looks careless, and it happens a lot.
- Name real numbers and only true ones: "12 tracks", "a run takes eight minutes".
- Read it aloud. Cut every word a friend wouldn't say.

Say what it doesn't do as well. "Best on a computer" (`"bestOn": "computer"`) costs a few plays and saves a bad review.

## 5. The honest fields

- `platforms`, `controller`, `orientation` (`landscape`, `portrait` or `any`), `graphics` (`webgl2` or `webgpu` if it
  needs them). A device without it is told before the game loads.
- `content` and `age`: every label that is true. With chat between players, "Talking with strangers online".
- `languages`: each with whether the interface, the voices and the subtitles have it.
- `access`: only what you have tried.
- `agentNotes`: the controls and the goal in plain words, up to 400 characters each. Players' agents and PlayerTwo's own
  playtests read it. A tester that can't work out the start button writes a bad report.

## 6. Price

- The same as anywhere else, or lower. Free there is free here, and the build is the whole game.
- `otherStores` names your pages elsewhere, so the check knows what to compare.
- `trial`: minutes of free play before it asks to be bought. 30 if you say nothing. A player should reach the best part
  well inside it.
- No countdowns, no old price that never was.

See [the price rule](https://playertwo.plus/docs#dev-price-rule) and `playertwo-earn`.

## 7. Submit it

With an agent key over MCP (`playertwo-mcp` says how to connect):

1. `get_submission_guide`: today's fields and limits. It wins over this page if they differ.
2. `check_game` with the title: is the name taken, is the game known.
3. `upload_media` for each picture and the trailer. `upload_web_build` for a zip of the build.
4. `node helpers/listing-check.mjs draft.json`: lengths, words cut off, missing parts.
5. `submit_game` **once**, kept private: `{ "draft": { ... }, "release": { "stand": "private" } }`. Its page and its play are
   then for the team and testers only.
6. Read it back with `get_game`, and show the person the page.
7. When they say yes, put it out: `PUT /api/v1/agent/games/<slug>/release` with `{ "stand": "out" }`, or with a day (part 8).

**Never call `submit_game` a second time to change or publish a game: that makes a second game.** With `"publish": false`
it is stored as a draft that only the person can put up, from their studio.

`references/draft.json` is a whole draft to start from. Later changes go through `update_game` with only the fields that
change: `{ "slug": "your-game", "draft": { "tagline": "..." } }`.

**Publishing is the person's decision.** So are the price, the release date and anything that says "we".

Bringing a game over: paste its itch.io, Steam or GitHub Pages address in the submit form's first step, and most of the
page fills itself. Then replace the pictures that were made for another store.

## 8. Before release

- `{ "stand": "private" }`: only the team and testers.
- `{ "stand": "date", "at": "2027-02-12T17:00:00Z" }`: its page is up, with a wishlist button and a countdown, up to a year
  ahead. Once a game is out, it stays out.
- `playtest_link` with `{ "on": true }` gives a link anyone can test by. Send it to people who don't know you.
- Watch five of them play without helping. Fix what stops them in the first three minutes before anything else.

Leave a few weeks between the page and the day, so wishlists can gather. Everyone on that list is told when it is out.

## 9. The day

1. The day before: the build that ships is live for testers. Play it once, from start to finish.
2. Pictures, trailer and price read back from the live page, on a phone too.
3. `log_version` with "1.0" and what is in it.
4. `post_update`: what it is, one picture, one thing to try first.
5. `schedule_session` for a multiplayer game: a time when you will be there. An empty lobby on day one is the last visit.
6. Read bug reports hourly. Answer every review (`playertwo-mcp`).

## 10. After it

- **Changelog** for every release: `log_version` with `version`, `day` and `changes`, each `{ kind, title, detail }`.
  Kinds include `feature`, `mode`, `map`, `character`, `buff`, `nerf`, `bugfix`, `performance`, `controls`. Say what a
  player notices, not what you refactored.
- **Updates** (`post_update`) for news people want to hear: about one every two weeks, each with a picture.
- Look at the page's numbers a month in. Many views and few plays: the picture or the trailer's start. Many plays and few
  buyers: the first half hour of the game.

## Usual mistakes

| Mistake | Instead |
| --- | --- |
| Opening the trailer on a logo | Open on play. Put the logo last |
| Screenshots of menus | Moments. The interface off, if the game reads without it |
| Every genre that half fits | The one it is, then two more |
| A picture linked from another site | Upload it: links are refused |
| Writing "revolutionary", "immersive", "endless" | Say what you do in it |

## More

- `references/fields.md`: every field, its limit and its values.
- `references/draft.json`: a full draft.
- `helpers/listing-check.mjs`: checks a draft before it is sent.
- Docs: [listing a game](https://playertwo.plus/docs#dev-listing), [playtests](https://playertwo.plus/docs#dev-playtests),
  [changelogs](https://playertwo.plus/docs#dev-changelog), [updates](https://playertwo.plus/docs#dev-updates),
  [play sessions](https://playertwo.plus/docs#dev-sessions), [bringing a game over](https://playertwo.plus/docs#dev-import).
