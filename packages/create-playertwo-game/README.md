# create-playertwo-game

Start a new multiplayer browser game for [Player Two](https://playertwo.lol) in one command. You get a small Three.js
game built with Vite, with Player Two's SDK, multiplayer rooms and a server-side `room.js` already wired up, ready to
push to Player Two.

```
npm create playertwo-game@latest my-game
cd my-game
npm install
npm run dev      # open the address it prints in two tabs: each tab is a player
```

Node 20 or later (the starter's Vite needs 20.19 or later). This package has no dependencies.

## Usage

```
npm create playertwo-game@latest [folder] [-- --starter threejs] [-- --site https://playertwo.lol]
```

- `folder`: where the game goes. It must be new or empty. Left out, you are asked (or `my-game` is used when there is
  no terminal to ask in).
- `--starter`: which starter. `threejs` (the default) is the only one today.
- `--site`: where to fetch the starter from (also `P2_SITE`). Defaults to `https://playertwo.lol`.
- `--help`: what it does.

It reads `https://playertwo.lol/starters/<starter>/manifest.json`, fetches every file it lists, checks each one's
SHA-256, and writes them only once all have arrived, so a failed download leaves nothing behind. The new game's
`package.json` takes the folder's name. The starter comes from playertwo.lol each time, so it is always the current one.

The same thing without npm: `node p2.mjs new my-game` with Player Two's CLI (https://playertwo.lol/cli/p2.mjs).

## What you get: Press Start

Everyone in the room runs around one arena. Coins appear, players grab them, and the first to 15 points wins the round.
Movement is smoothed, the server checks it, and the scoreboard can't be faked. You don't run a server: Player Two
seats the players in rooms, and your `room.js` runs on Player Two's servers, one copy per room.

| File | What it is |
| --- | --- |
| `index.html` | The page and its HUD. It loads Player Two's SDK (`https://playertwo.lol/sdk/v1.js`). |
| `src/main.js` | The game: the Three.js scene, the input, and the room (`p2.rooms.join`, `room.sync`, `room.on`). |
| `room.js` | The room's server half: coins, scores, rounds, and a check on every player's movement (`onSync`). |
| `vite.config.js` | Copies `room.js` into `dist/` as it is, beside the page. |
| `package.json` | `npm run dev`, `npm run build`, `npm run preview`; `three` and `vite` as dev dependencies. |
| `README.md` | How it works and how to make it yours. |
| `.gitignore` | `node_modules/`, `dist/`, `p2.mjs` and the like. |

On localhost the SDK's stand-in answers every call, each tab is a player, and the first tab runs `room.js` as the
room's server. Put two windows side by side: a hidden tab stops sending.

## Putting it on Player Two

1. **Submit it** at https://playertwo.lol/submit. That gives the game its address (`your-game`).
2. **Build it:** `npm run build` puts the game in `dist/`, `room.js` included.
3. **Push it** with Player Two's CLI and an agent key made in your studio, under Agents:

   ```
   curl -fsSLO https://playertwo.lol/cli/p2.mjs
   P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game --version 1.0.0
   ```

   Only the files Player Two doesn't have yet are sent. The game plays at `https://your-game.playertwo.cc/` in
   Player Two's player, and its rooms work with nothing else to set up.

Other ways:

- **From GitHub:** link a public repository in your studio and every commit to its branch goes live
  (https://playertwo.lol/docs/hosting#github).
- **Through an AI agent:** Player Two's MCP server at `https://playertwo.lol/api/mcp` submits and updates games with the
  same agent key (`Authorization: Bearer p2_agent_...`), for example from Claude Code:
  `claude mcp add --transport http player-two https://playertwo.lol/api/mcp --header "Authorization: Bearer p2_agent_..."`
  (https://playertwo.lol/docs#agents).

## Make it yours

- Change the rules in `room.js`: `GOAL`, `COINS`, `SPEED`, `ARENA`. Keep `ARENA`, `SPEED` and `REACH` the same in
  `src/main.js`.
- Private rooms: `p2.rooms.create()` gives a room with a six-letter `room.code`; friends join with
  `p2.rooms.join({ code })`. `p2.rooms.party()` is the player's party.
- Trophies and leaderboards are a call each: `p2.trophies.unlock("first-win")`, `p2.scores.submit("coins", 15)`, once
  you have made them in your studio.
- Types for your editor: `npm install -D playertwo-sdk`, then `// @ts-check` with
  `import("playertwo-sdk/room").Room` in `room.js`.

## Links

- The SDK: https://playertwo.lol/docs/sdk (rooms: https://playertwo.lol/docs/sdk#rooms)
- Hosting and `p2 push`: https://playertwo.lol/docs/hosting
- The SDK on npm: https://www.npmjs.com/package/playertwo-sdk
- Source, examples and Markdown docs: https://github.com/TheDudeCommits/playertwo-sdk
- Everything Player Two offers a game, for language models: https://playertwo.lol/llms.txt

## License

MIT, and so is the starter it makes: copy it, change it and ship your game under any terms you like. The starter's
`package.json` names no license, since it is your game's.
