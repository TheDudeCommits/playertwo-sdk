---
name: playertwo-deploy
description: Put a web game's build on PlayerTwo and keep it healthy. Covers starting from the template, the p2.mjs tool, checking the folder before a push, testers first, the automatic review, versions and rollback, GitHub, secret keys in builds, outside hosts, threads, and what each refusal means. Use when publishing a game or an update, when a build is held or won't start, or when a release has to be undone.
license: MIT
---

# Put a build online

You push the folder your bundler or engine made. PlayerTwo hosts it at `https://<your-game>.playertwo.cc/`, puts the SDK
in its pages, checks it, and gives it to players on their next page load.

## 0. Before the first push

**A new game:**

```
npm create playertwo-game@latest my-game     # three.js, trophies, a board, saves and a multiplayer room, wired up
cd my-game && npm install && npm run dev
```

Node 20.19 or later. The same comes with no npm: `node p2.mjs new my-game`.

**Two things only a person can do**, once: sign in at playertwo.plus and open a studio, then make an **agent key** in the
studio under Agents. It starts `p2_agent_` and is shown once. Keep it in your environment or your CI's secrets as
`P2_AGENT_KEY`. Never in a file of the game.

**The game has to be on PlayerTwo before you can push to it.** Submit it first, once, with its listing and a zip of the
build: `upload_web_build` and `submit_game` over MCP (see `playertwo-listing`). With `"release": { "stand": "private" }` it is
there for you and your testers only.

## 1. Check the folder

Half of all failed releases are the wrong folder. Run the checker on what you are about to send:

```
curl -fsSLO https://playertwo.plus/cli/p2.mjs
node p2.mjs check dist --json
```

It needs no key and no network. It finds: no `index.html`; the project's source in place of its build; files the page asks
for that aren't there, or are there in other capitals (works on a Mac, 404 on a server); addresses on your own computer;
secret keys; what is over a limit; and settings to turn on. Each find has its `id`, `level`, `file`, `line` and `fix`; an
error ends with exit code 1. Every push runs it first and stops at an error with nothing sent. Fix the find: `--ignore <id>`
is for one you have looked at and know is wrong, `--force` for a push that can't wait
([every find](https://playertwo.plus/docs/hosting#check)). The usual right folders:

| Made with | Push |
| --- | --- |
| Vite, Astro | `dist` |
| webpack, Parcel | `dist` or `build` |
| Next.js, static export only | `out` |
| Unity | the folder with `index.html` and `Build/` |
| Godot | the export folder, its page named `index.html` |
| No build step | The folder with `index.html`, without `node_modules` |

Then play the built folder itself once, from a plain file server. `npm run dev` working proves nothing about `dist`.

## 2. Push

```
P2_AGENT_KEY=... node p2.mjs push dist --game your-game --version 1.4.0 --note "Faster loading, new arena" --testers
```

Only changed files are sent. A push that stops half way is simply run again.

| Option | For |
| --- | --- |
| `--testers` | Only your testers get it. Players keep the build they have |
| `--version 1.4.0` | Its name everywhere: studio, notices, analytics. Up to 32 characters |
| `--note "..."` | What changed. With `--post` it goes on the game's Updates once live |
| `--entry play.html` | The page that starts the game, if it isn't `index.html` |
| `--room` | Only the room code, for a game on its own site |

**Read the last line of the answer.**

| It says | It means |
| --- | --- |
| `Live: https://...` | Players get it on their next page load |
| `Being checked` | PlayerTwo's automatic review is reading it. It goes live by itself, usually within minutes. Players keep the old one |
| Keys found | Held: a secret key is in the build. See below |

After it come up to three **tips**, from real players' sessions and from the files: freezes, low frame rates on phones,
heavy models, sounds and pictures. Fix those next.

## 3. Test it as a player

Three ways, best first:

1. **Test players.** `test_players` over MCP with `{ "slug": "your-game", "count": 2 }` answers play links that need no
   sign-in. Open each in its own headless browser. The page is ready when `document.body.dataset.p2Test` is `"ready"`.
   `window.__p2test` has the player and what they earned. Two links are two players in one room. Keep the links secret.
2. **Try it** in the studio opens any build in a tab, without making it live.
3. **Testers**: `playtest_link` gives a link to send people; `--testers` puts a build in front of them first.

Play from the game's page on PlayerTwo, not from the `playertwo.cc` address: a visit there goes to the page.

## 4. Make it live, or take it back

```
list_builds      { "slug": "your-game" }                                   every build kept, with who is on it
make_build_live  { "slug": "your-game", "key": "<build>", "note": "..." }  forward or back
```

- Builds are kept 30 days after they are replaced, and the last 20 always.
- **When a release goes wrong, go back first and look after.** Going back takes seconds. Then read errors by build
  (`playertwo-analytics`).
- Players with the page open keep their build. To move them between rounds:

```js
p2.build.onNewer(() => { if (inMenu) p2.reload(); else reloadAtMenu = true; });
```

`location.reload()` won't do it: it brings back the same build.

- If the new build changed the shape of saves, the old one must cope with them. See `playertwo-saves`.

## 5. The review

Every build is read by a machine before or just after it goes live. It looks for things that hurt players: selling outside
PlayerTwo, wallet and sign-in stealing, miners, redirects and pop-ups, tracking, code loaded from somewhere else, copied
games, and a listing that isn't true. `get_review` says what was found and where. Fix it and push again;
`send_review_again` is for when you think it was wrong.

To pass the first time:

- Put libraries in the build. Don't load code from a CDN.
- No analytics scripts, ad networks or checkouts of others.
- Don't hide code beyond ordinary minifying.
- Every picture and film in the listing is uploaded to PlayerTwo.

## 6. Secret keys

A build is public: anyone can read every file. A push with a secret key in it is held (`keys-found`), and the answer says
which file and line. Take the key out, **make a new one where it came from** (the old one has been in a build), and push
again. If the game needs that service:

- Data everyone sees the same: a feed. `p2.feeds.get("scores")`.
- A call on a player's behalf: a call with a secret. `p2.calls.run("hint", { level: 7 })`. PlayerTwo adds the key.

Both are set up through the agent API: see `playertwo-mcp`.

## 7. Outside hosts, workers, threads

- **Outside addresses are blocked** unless you name them: `set_web_settings` with
  `"hosts": { "connect": ["https://api.example.com"] }`, and `script` for scripts. Up to 20 each.
- **Service workers** are off until `"serviceWorker": true`. Hosted games rarely need one: files are cached for good
  already, and players can keep an offline copy.
- **Threads** (`SharedArrayBuffer`) need cross-origin isolation: a switch in your studio, and Chrome and Edge only inside
  PlayerTwo's page. Export without threads if you can. See `playertwo-engines`.

## 8. From GitHub

Link a repository in the studio and each push to the branch becomes a build. A public repository with a finished build in
it needs nothing else. One that needs building uses an Action. A private one pushes with `p2.mjs` and the key as a secret.
The files are in `references/github.md`.

## After every release

1. Open the game from its page, signed in as a normal player, on a computer and a phone.
2. Play five minutes. Buy nothing, finish a round, close it, open it again: progress is there.
3. In an hour, read `get_bug_reports` and errors for the new build. Compare its load time with the old one.
4. Say what changed: `log_version` for the changelog.

## More

- `references/limits-and-refusals.md`: sizes, counts and every code a push answers.
- `references/github.md`: Actions to copy.
- Docs: [hosting](https://playertwo.plus/docs/hosting), [pushing](https://playertwo.plus/docs/hosting#push),
  [the review](https://playertwo.plus/docs#dev-review), [test players](https://playertwo.plus/docs#dev-test-players),
  [keys](https://playertwo.plus/docs/hosting#keys).
