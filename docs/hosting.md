# Hosting a web game on PlayerTwo

A web game plays in PlayerTwo's player. Hosted here, it gets its own address on `playertwo.cc` and needs no code
changes. Playing from your own site is closed to new games (since November 27, 2026): a game that already plays from
its own site keeps it, and every update put live there is live on PlayerTwo at once; it can move to hosting here in
its studio (its card, Where it plays), but a game hosted here can't move to its own site. Live docs:
https://playertwo.plus/docs/hosting.

## The two ways

| | Hosted on PlayerTwo (recommended) | On your own site (games already there) |
| --- | --- | --- |
| How it gets here | Upload a zip, or push the folder with one command. Up to 5 GB. | Paste its address. |
| Updates | The same way, a zip or the command (put it in your deploy script). | Nothing to send: what is live on your site is live here, on the next page load. |
| Its address | Its own, on playertwo.cc | Its own on playertwo.cc, read from yours (served through PlayerTwo), or yours |
| Code changes | None. PlayerTwo puts the SDK in its page. | None, served through PlayerTwo. With that off, one script tag and Connect on. |
| Saves | Work as in any browser, and follow players to any device. | Served through PlayerTwo, the same. |
| Trophies, leaderboards, friends, invites | Built in: a few SDK calls. | With Connect, the same calls. |
| Serving it | PlayerTwo's, from a CDN. | Yours. |

**Your site, served through PlayerTwo.** Turn on "Serve it through PlayerTwo" and the game plays at
`https://your-game.playertwo.cc`, each page read from your site as it is, with PlayerTwo's SDK first in its head. Its
rooms can run your code: push the room code alone with `node p2.mjs push dist --game your-game --room`.
Docs: https://playertwo.plus/docs/hosting#follow and https://playertwo.plus/docs/hosting#room-code

**Your own site, with Connect.** Your site plays in PlayerTwo's player at its own address; add the SDK's script tag
and turn on PlayerTwo Connect for saves that follow players, trophies, a signed identity and PlayerTwo's sign-in.
Docs: https://playertwo.plus/docs/sdk/connect

## What PlayerTwo puts in a hosted page

```html
<script src="https://playertwo.plus/sdk/v1.js" data-p2-auto data-game="your-game"></script>
```

If the game already loads the SDK and calls `PlayerTwo.init()`, nothing changes: it gets the same answer. Paths work
as on any server, root-absolute ones too. Your own servers (an API, a multiplayer server) should accept the origin
`https://your-game.playertwo.cc` in their CORS and WebSocket origin checks.

## Saves with no code

A hosted game's localStorage and IndexedDB are copied to each player's cloud saves and put back before the game runs,
on any device: up to 2 MB of each a player. Keys starting `p2_ignore` or `p2-ignore` stay on the device.
Docs: https://playertwo.plus/docs/hosting#saves

## Unity, Godot and SharedArrayBuffer

Unity: export for WebGL and push the folder; `.br` and `.gz` files are sent with their encoding. Godot: export for
the Web; Godot 4 with threads needs SharedArrayBuffer, which needs Cross-origin isolation turned on in your studio.
Docs: https://playertwo.plus/docs/hosting#engines

## Pushing a build

```
# once: the tool (Node 20 or later), and an agent key from your studio
curl -fsSLO https://playertwo.plus/cli/p2.mjs
# then, each time: the folder your engine exported
P2_AGENT_KEY=p2_agent_... node p2.mjs push ./build --game your-game --version 1.4.0
```

It sends only the files PlayerTwo doesn't have yet, picks up where it left off if stopped, and makes the build live
once every file has arrived. Players get it on their next page load. The game must be on PlayerTwo first (submit it
at https://playertwo.plus/submit). Flags and output: [cli.md](./cli.md).

Your studio lists the game's builds, with Try it, Make live (roll back or forward) and Name it. An agent does the same
with the MCP tools `list_builds`, `make_build_live` and `name_build`, or `GET`, `POST` and `PATCH`
`/api/v1/agent/games/<slug>/web/builds`.

### The three calls

`p2.mjs` makes three calls, which your own scripts can make with an agent key:

```
POST https://playertwo.plus/api/v1/agent/games/your-game/web
Authorization: Bearer p2_agent_...
{ "entry": "index.html", "version": "1.4.0",
  "files": [{ "path": "index.html", "size": 1841, "sha256": "9f2c...", "type": "text/html" }, ...] }
200 { "build": "6f1d0c9a2b7e4f3a8c5d1e0b",
      "upload": [{ "sha256": "9f2c...", "method": "PUT", "url": "https://...", "headers": { ... } }, ...] }
```

Then each listed file, as it is, to its `url` with its method and headers (the addresses last six hours). Last:

```
POST https://playertwo.plus/api/v1/agent/games/your-game/web/6f1d0c9a2b7e4f3a8c5d1e0b/done
200 { "live": true, "url": "https://your-game.playertwo.cc/", "version": "1.4.0" }
409 { "code": "missing", "missing": ["path", ...] }
422 { "code": "mismatch", "mismatched": ["path", ...] }
```

Docs: https://playertwo.plus/docs/hosting#push-calls

## From GitHub

Link a public GitHub repository to a game in your studio (Where it plays, Update it from GitHub): the repository, the
branch, and the folder that holds the built game. PlayerTwo looks at the branch every two minutes, and each new
commit becomes the build. A game that needs building can let a GitHub Action build it into a branch of its own:

```yaml
# .github/workflows/player-two.yml
name: Build for PlayerTwo
on: { push: { branches: [main] } }
permissions: { contents: write }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npm run build
      - uses: JamesIves/github-pages-deploy-action@v4
        with: { branch: player-two, folder: dist }   # then link branch player-two, folder empty
```

A private repository pushes its build from an Action instead:

```yaml
name: Push to PlayerTwo
on: { push: { branches: [main] } }
jobs:
  push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npm run build
      - run: curl -fsSO https://playertwo.plus/cli/p2.mjs && node p2.mjs push ./dist --game your-game
        env: { P2_AGENT_KEY: "${{ secrets.P2_AGENT_KEY }}" }   # an agent key, as a repository secret
```

A linked game can also take its downloads from the repository's releases. Docs: https://playertwo.plus/docs/hosting#github

## A free trial

A paid game played here can offer a free trial of 15 minutes to 2 hours (half an hour for a new game unless you
choose otherwise). PlayerTwo counts only the time it is open, closes the game when it is used up and offers Buy; what
the player saved carries on if they buy it. Docs: https://playertwo.plus/docs/hosting#trial

## Limits

| | Up to |
| --- | --- |
| A pushed folder | 5 GB, 20,000 files |
| One file in it | 512 MB |
| A zip in the submit form | 5 GB and 20,000 files unpacked, 512 MB a file |
| A zip from an agent (`upload_web_build`) | 100 MB; 300 MB and 3,000 files unpacked |
| A linked GitHub repository at a commit | 250 MB; its game's folder 300 MB and 3,000 files |
| One .html page | 10 MB |
| A player's copy of localStorage, and of IndexedDB | 2 MB each |

The submit form's zip is opened in the developer's browser, never sent whole: it is unpacked and sent as a push is,
only the files PlayerTwo doesn't hold yet, each straight to PlayerTwo's file store, and checked there once they have
all arrived. Its index.html is at the top, or inside one folder that holds everything.

Docs: https://playertwo.plus/docs/hosting#limits
