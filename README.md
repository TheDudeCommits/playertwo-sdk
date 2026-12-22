# PlayerTwo SDK

The open parts of [PlayerTwo](https://playertwo.plus) for game developers and AI agents: the game SDK
([`playertwo-sdk`](https://www.npmjs.com/package/playertwo-sdk)), the starter
([`create-playertwo-game`](https://www.npmjs.com/package/create-playertwo-game)), examples, and docs in Markdown.

PlayerTwo is a game store and a launchpad. Games are sold (or free) to play in the browser or download, and raises
let players back a game while it is being made, paid to its developer stage by stage as they post proof. A web game
hosted on PlayerTwo plays at its own address on `playertwo.cc` and gets, through one account per player: trophies, XP
and levels, stats, leaderboards, cloud saves, presence, invites, add-ons, in-game purchases (you keep 80%), the
player's avatar, travel between games, and multiplayer rooms with no server of your own, including server-side room
code, voice chat, worlds and replays.

This repository holds the SDK, the starter and their docs. The PlayerTwo platform itself is not open source.

## Quick start

```
npm create playertwo-game@latest my-game
cd my-game
npm install
npm run dev      # open it in two tabs: each tab is a player
```

Or add the SDK to your own game:

```html
<script src="https://playertwo.plus/sdk/v1.js"></script>
<script>
  PlayerTwo.init()
    .then(async (p2) => {
      await p2.trophies.unlock("first-win");
      await p2.scores.submit("time-attack", 83400);
      const room = await p2.rooms.join({ mode: "arena", size: 16 });
      room.on("message:emote", (kind, from) => console.log(from, kind));
      room.send("emote", "wave");
    })
    .catch((e) => { /* not on PlayerTwo (e.code "not-on-player-two"): play on without services */ });
</script>
```

```
npm install playertwo-sdk
```

```ts
import { init } from "playertwo-sdk";
const p2 = await init();
```

Put it on PlayerTwo: submit the game at https://playertwo.plus/submit, make an agent key in your studio (Agents), then

```
curl -fsSLO https://playertwo.plus/cli/p2.mjs
P2_AGENT_KEY=p2_agent_... node p2.mjs push dist --game your-game
```

## What's here

| Path | What it is |
| --- | --- |
| [`packages/sdk`](./packages/sdk) | `playertwo-sdk` on npm: `init()` for bundled code, TypeScript types for the page (`index.d.ts`) and for a room's server code (`playertwo-sdk/room`, `room.d.ts`) |
| [`packages/create-playertwo-game`](./packages/create-playertwo-game) | `npm create playertwo-game@latest my-game` |
| [`starters/threejs`](./starters/threejs) | Press Start, the multiplayer Three.js + Vite starter it makes |
| [`skills`](./skills) | 45 guides for coding agents that build games: `npx skills add TheDudeCommits/playertwo-sdk` |
| [`engines/desktop`](./engines/desktop) | The PlayerTwo app's helpers for desktop games: Unity (`PlayerTwo.cs`), Godot 4 (`player_two.gd`), the Unreal Engine 5.3+ plugin (new, not compiled yet) and Electron; [how to use them](./engines/desktop/README.md) |
| [`examples/trophies-and-leaderboard`](./examples/trophies-and-leaderboard) | One HTML file: a trophy and a leaderboard with the script tag |
| [`examples/multiplayer-room`](./examples/multiplayer-room) | A room with `room.sync`, messages, shared state and a server-side `room.js` |
| [`docs/`](./docs) | [getting started](./docs/getting-started.md), [every SDK call](./docs/sdk.md), [rooms](./docs/rooms.md), [in-game purchases](./docs/purchases.md), [hosting](./docs/hosting.md), [the CLI](./docs/cli.md), [agents and MCP](./docs/agents-and-mcp.md), [fees](./docs/fees.md) |
| [`docs/reference`](./docs/reference) | The live docs as Markdown, word for word (made from the pages themselves): [every SDK call](./docs/reference/sdk.md), [a game on its own site](./docs/reference/sdk-connect.md), [avatars, travel and parties](./docs/reference/sdk-travel.md), [Unity and Godot](./docs/reference/sdk-engines.md), [hosting](./docs/reference/hosting.md), [webhooks](./docs/reference/webhooks.md) |
| [`CHANGELOG.md`](./CHANGELOG.md) | Every change to the SDK, newest first |

## For AI agents: skills

```
npx skills add TheDudeCommits/playertwo-sdk
```

45 guides in the [Agent Skills](https://agentskills.io) format, for Claude Code, Codex, Cursor and others. Your agent opens
only the one it needs: `playertwo-start` picks. Thirteen are about PlayerTwo (the SDK, saves, rooms, trophies, the store,
releasing, phones, engines), eighteen about the craft of a game (feel, menus, speed, enemies, maps, netcode, physics), and
fourteen about how it looks, sounds and is filmed, six art styles among them. [The list](./skills/README.md).

## For AI agents: the MCP server

PlayerTwo runs a remote MCP server (Streamable HTTP) at `https://playertwo.plus/api/mcp`. With it an agent submits its
player's games, uploads their media and web builds, edits their pages, and manages trophies, leaderboards, products,
builds, posts and rooms.

```
claude mcp add --transport http player-two https://playertwo.plus/api/mcp
```

No key is needed for the public tools (`get_submission_guide`, `check_game`, `search_games`, `list_games`,
`get_game_facts`, `get_sdk_docs`, `where_to_publish`). For the tools that change a game, add the player's agent key,
made in their studio on playertwo.plus under Agents:

```
claude mcp add --transport http player-two https://playertwo.plus/api/mcp --header "Authorization: Bearer p2_agent_..."
```

Or no key at all: clients that sign in (Claude's and ChatGPT's connectors, Claude Code, Cursor) ask the player to sign
in to PlayerTwo and allow them the first time a studio tool is called (OAuth 2.1 with PKCE).

Server card at https://playertwo.plus/.well-known/mcp.json. The same things over plain HTTP: the agent
API (`GET https://playertwo.plus/api/v1/agent/guide`, `POST https://playertwo.plus/api/v1/agent/games`), with its
OpenAPI 3.1 spec at https://playertwo.plus/openapi.json. Details: [docs/agents-and-mcp.md](./docs/agents-and-mcp.md).

## Links

- PlayerTwo: https://playertwo.plus
- Docs: https://playertwo.plus/docs (the SDK: https://playertwo.plus/docs/sdk, hosting: https://playertwo.plus/docs/hosting)
- For language models: https://playertwo.plus/llms.txt, and this repository's [`llms.txt`](./llms.txt)
- Everything a game gets, on one page: https://playertwo.plus/developers
- Contact: hello@playertwo.plus

## Issues

Issues and pull requests about the SDK, its types, the starter, the examples and these docs are welcome. Questions
about your account, payments or a game on PlayerTwo: https://playertwo.plus/help.

## License

MIT, see [LICENSE](./LICENSE).
