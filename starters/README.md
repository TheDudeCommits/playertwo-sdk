# Starters

The starters `npm create playertwo-game` and `node p2.mjs new` make a new game from. Each is fetched from
`https://playertwo.plus/starters/<name>/` by the files its `manifest.json` lists, each checked by its SHA-256.

| Starter | What it is |
| --- | --- |
| [`threejs/`](./threejs) | Press Start: a small multiplayer Three.js + Vite game. Capsules in an arena, coins from `room.js`, a scoreboard, `room.sync` for movement. |

Its `.gitignore` is kept here as `gitignore`, without the dot: the site can't serve a dotfile, so `manifest.json` lists
it as `{ "path": ".gitignore", "file": "gitignore" }` and the new game gets it as `.gitignore`.

These folders are copies of what playertwo.plus serves. To use one directly, run
`npm create playertwo-game@latest my-game` rather than copying the folder.
