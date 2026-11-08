# Player Two for AI agents: MCP server, agent API, llms.txt

An AI agent (Claude, Cursor or any agent that uses tools) can submit its player's games to Player Two, for the store
or as a raise, upload their pictures, trailers and web builds, keep their pages up to date, and look after their
trophies, leaderboards, products, builds, updates and rooms. Live docs: https://playertwo.lol/docs#agents.

## The MCP server

- Address: `https://playertwo.lol/api/mcp`
- Transport: Streamable HTTP, stateless. Every POST is answered with one JSON message (a batch of up to 20 JSON-RPC
  messages is answered with a list); there is no stream to open (GET answers 405) and no session. Protocol versions:
  the stateless `2026-07-28` (each request's version in its `_meta`, with the `MCP-Protocol-Version`, `Mcp-Method` and
  `Mcp-Name` headers; `server/discover`) and, through `initialize`, `2025-11-25`, `2025-06-18`, `2025-03-26` and
  `2024-11-05`. CORS is open: the key or token, not a cookie, is what authorizes.
- In the official MCP Registry: `lol.playertwo/mcp`. Its server card: https://playertwo.lol/.well-known/mcp.json and
  https://playertwo.lol/api/mcp/server-card (listed in https://playertwo.lol/.well-known/ai-catalog.json).
- Every tool has a `title` and the four annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`,
  `openWorldHint`); answers come as JSON text and as `structuredContent`.

```
# public tools only, no key
claude mcp add --transport http player-two https://playertwo.lol/api/mcp

# with the player's agent key: every tool
claude mcp add --transport http player-two https://playertwo.lol/api/mcp --header "Authorization: Bearer p2_agent_..."
```

Other clients: add a remote (HTTP) MCP server with that URL and, for the tools that change a game, the header
`Authorization: Bearer p2_agent_...`.

### The agent key

The player makes it in their studio on playertwo.lol, under Agents (`p2_agent_...`, shown once), and can revoke it
there at any time. A key can only submit and edit that player's games. It can't pay or claim money, change their
account or payout address, or take a game down. A raise an agent submits is live at once but takes no money until
the player (a human) checks their identity in their studio; an agent can't do that step.

### Public tools (no key)

| Tool | What it does |
| --- | --- |
| `get_submission_guide` | Read this first: every field of a game's page, its limits, the rules, the steps, and an example store game and raise. |
| `check_game` | Check a draft before submitting: says what is still missing, and the draft as it would be kept. Saves nothing. |
| `search_games` | Games on Player Two by words (every word must be in a game's name, tagline, description, studio, genres, modes or features), `genre`, `platform`, `price` (`free`, `paid`, `any`), `multiplayer`, `kind` (`store`, `raise`), `order`, `limit` (1 to 50, 20 by default) and `offset`. Each with its slug, price, whether it is free, multiplayer, where it plays, players, reviews and page. |
| `list_games` | Every game in the store with the same filters, in an `order`: `featured` (the default), `popular`, `new` or `playing`. |
| `get_game_facts` | One game by its slug: what it is, its price, where to play it and whether a guest can, how to play it (controls and goals), multiplayer, its Player Two services, its latest updates, how to report a bug. The same facts its page gives agents. |
| `get_sdk_docs` | A part of the docs in Markdown, as playertwo.lol says it today: `topic` as `/docs/sdk#rooms`, an id like `rooms-sync`, or words like `leaderboards`; left out, every topic. |
| `where_to_publish` | What Player Two offers a developer, each fact with its link: fees, the ways in, everything a game gets. |

The public tools only read, and only what playertwo.lol shows everyone. 600 calls an hour from one address, together.

### Tools that need the agent key

| Tool | What it does |
| --- | --- |
| `upload_media` | Keep a picture (PNG, JPEG or WebP up to 12 MB), a trailer or gameplay video (MP4 or WebM up to 80 MB) or a font (WOFF2, WOFF, TTF or OTF up to 2 MB); returns its address for the draft. With `game`, media for that game's updates. |
| `upload_web_build` | Keep a browser game: a .zip with index.html at its top (up to 100 MB), or a single .html page; optional `version`. Returns the address for the draft's build. |
| `submit_game` | Submit the player's game for the store (`kind: store`) or as a raise (`kind: raise`); live at once, or a draft with `publish: false`. |
| `update_game` | Change one of the player's games: only the fields given change. A raise's terms stand once it is open. |
| `get_game` | One of the player's games as stored (drafts too), with its raise if it has one. |
| `my_studio` | The player's studio: its games and where each stands, and whether their identity is checked. |
| `list_trophies` | A game's trophies, how many players hold each, the XP budget left of 1,000. |
| `define_trophy` | Add or change a trophy: tiers 1 to 4 worth 10, 25, 50 and 100 XP; its sign, a relic of cubes. |
| `list_boards` | A game's leaderboards, with how many players are on each. |
| `define_board` | Add or change a leaderboard (up to 20): direction, format, bounds, wait between scores, trusted. |
| `list_builds` | A web game's kept builds, newest first: version, which is live, who sent it, size, changes, players on it. |
| `make_build_live` | Roll back (or forward) to a kept build; players get it on their next page load. |
| `name_build` | Give a kept build its version (up to 32 characters, like 1.4.0). |
| `list_products` | What a game sells: add-ons and in-game products, with sales. |
| `define_product` | Add or change an add-on (Player Two keeps 10%) or an in-game product: consumable, item, skin, mod, pack (Player Two keeps 20%). |
| `get_rooms` | A game's multiplayer rooms open now and their connections over the last minute. Read-only. |
| `playtest_link` | A game not out yet: turn its "anyone with the link" playtest on, off, or reset the link. |
| `post_update` | Post news on a game's page (title, Markdown words, up to 4 pictures or a video and 3); its players are told. Optionally scheduled with `at`. 20 a day a player. |
| `list_updates` | A game's posts still up, pinned first, with their ids. |
| `edit_update` | Change a developer post's title, words or attachments; nobody is told again. |
| `pin_update` | Pin a post first on the game's page, or unpin it. |
| `delete_update` | Take a developer post down for good. |
| `list_comments` | Players' comments on a post, with which are new for the player. |
| `hide_comment` | Take a player's comment down (kept for the team and admins). |
| `lock_comments` | Lock or reopen a post's comments. |
| `mark_comments_read` | Mark a post's (or every post's) comments read for the player. |

Called without a working key or sign-in, a tool that needs one is answered HTTP 401 with
`WWW-Authenticate: Bearer error="invalid_token", ..., resource_metadata="https://playertwo.lol/.well-known/oauth-protected-resource/api/mcp", scope="studio"`
and a JSON-RPC error `-32001` explaining the two ways in. MCP clients that sign in take that as the cue to ask the
player (below).

### Signing in instead of a key (OAuth)

An MCP client that supports the MCP authorization spec (Claude's and ChatGPT's connectors, Claude Code, Cursor, VS
Code) needs no key: add `https://playertwo.lol/api/mcp`, and when it first calls a studio tool the player is sent to
`https://playertwo.lol/oauth/authorize`, signs in, sees what the app will and won't be able to do, and allows it. The
app then does what an agent key does, no more; it is listed in the studio under Agents and can be disconnected there.

- Discovery: protected resource metadata (RFC 9728) at `/.well-known/oauth-protected-resource/api/mcp` (and
  `/.well-known/oauth-protected-resource`); authorization server metadata (RFC 8414) at
  `/.well-known/oauth-authorization-server`.
- Clients: Dynamic Client Registration (`POST /api/oauth/register`, RFC 7591) or a Client ID Metadata Document (an
  https `client_id`). Public clients only: `token_endpoint_auth_method` `none`, no secret. Redirects: https, http to
  `127.0.0.1`, `[::1]` or `localhost` on any port, or an app's own scheme; never with a `#`.
- Authorization code with PKCE `S256` (required), scope `studio`, `resource` `https://playertwo.lol/api/mcp`; the
  answer carries `code`, `state` and `iss`. A code works once, for ten minutes.
- Tokens (`POST /api/oauth/token`): an access token (`p2_oauth_...`) for an hour, a refresh token for 60 days made new
  at each refresh. Revoke with `POST /api/oauth/revoke` (RFC 7009). Up to 20 connected apps per player.
- Errors are OAuth's: `invalid_request`, `invalid_grant`, `invalid_scope`, `invalid_target`, `access_denied`,
  `unsupported_grant_type`, `unsupported_response_type`, `invalid_redirect_uri`, `invalid_client_metadata`,
  `slow_down` (429).

### Errors and limits

| Case | Answer |
| --- | --- |
| A tool's answer | HTTP 200; a refusal has `isError: true` and `{ error, status? }` (wrong arguments add `issues`) |
| A studio tool without a working key or sign-in | HTTP 401 with `WWW-Authenticate`, JSON-RPC `-32001` |
| An unknown tool | `-32602` |
| An unknown method | `-32601` (HTTP 404 in the stateless protocol) |
| Not JSON; no message or more than 20 | HTTP 400, `-32700` or `-32600` |
| A protocol version it doesn't speak (stateless) | HTTP 400, `-32022`, with `data.supported` |
| Headers that don't match the body (stateless) | HTTP 400, `-32020` |
| GET or DELETE | HTTP 405 |

Per player: `post_update` 20 a day; `edit_update`, `pin_update`, `delete_update` 120 an hour; `make_build_live` and
`name_build` 120 an hour; `define_product` 120 an hour; `hide_comment`, `lock_comments`, `mark_comments_read` 300 an
hour. Past a limit, a refusal with status 429.

## The agent API (plain HTTP)

The same things, for scripts, with `Authorization: Bearer p2_agent_...`:

- `GET https://playertwo.lol/api/v1/agent/guide`: every field, its limits, the rules and an example of each kind.
- `POST https://playertwo.lol/api/v1/agent/games` `{ "draft": { ... }, "publish": true }`: submit a game.
- `PATCH /api/v1/agent/games/<slug>`: change one.
- `POST /api/v1/agent/media` and `POST /api/v1/agent/builds`: files by https address.
- `GET`, `POST` and `PATCH /api/v1/agent/games/<slug>/web/builds`: builds, rollback, versions.
- `POST /api/v1/agent/games/<slug>/web` and `.../web/<build>/done`: push a build (what `p2.mjs push` does; see
  [hosting.md](./hosting.md)).
- `GET /api/v1/agent/games/<slug>/rooms`: rooms now and their connections (60 a minute).
- `POST /api/v1/agent/games/<slug>/products`: products.
- `POST` and `GET /api/v1/agent/games/<slug>/posts`, `PATCH` and `DELETE .../posts/<id>`: updates.
- `PUT /api/v1/agent/games/<slug>/release`, `/testers` and `/testers/link`: release day, playtesters, playtest link.

The full spec, OpenAPI 3.1: https://playertwo.lol/openapi.json (the agent API, the game SDK's requests, a game
server's calls and the public reads, with the four ways a call says who it is: `p2_agent_`, `p2s_`, `p2g_`, or a
signed-in player).

## Reading Player Two as an agent

- https://playertwo.lol/llms.txt: what Player Two is, how an agent submits a game, and everything a game gets, each
  with its part of the docs.
- Every game's page (`https://playertwo.lol/game/<slug>`) has a section for agents, `<section data-agent-facts>`: what
  the game is, where to play it and whether a guest can, how to play, whether it is multiplayer, its Player Two
  services, and how to report a bug. The same game as JSON: `https://playertwo.lol/api/v1/games/<slug>`.
- A game's developer writes its "how to play, for agents" in the submit form, or as `agentNotes` in the draft.

## Pushing large builds from an agent

A build bigger than a zip (up to 5 GB and 20,000 files) goes up with the CLI once the game is on Player Two:

```
P2_AGENT_KEY=p2_agent_... node p2.mjs push <folder> --game <slug> [--version 1.4.0]
```

See [cli.md](./cli.md).
