# A multiplayer room with server code

Dots on a field, one per player: arrow keys move yours, Space waves. Two files, no build step:

- `index.html`: joins a room with `p2.rooms.join({ mode, size })`, sends its dot with `room.sync(me, { fields: ["x", "y"] })`,
  draws everyone else's with `sync.bind` and `sync.step()`, sends `room.send("wave")`, and listens with
  `room.on("message:waved")`, `room.on("state")` and `room.on("close")`.
- `room.js`: the room's server half, run by Player Two for each room. It checks every move in `onSync` (too fast is
  dropped, outside the field is pulled back in), lets a player wave once a second (`onMessage`, `room.send`), and keeps
  the head count in the shared state (`room.state.set("online", n)`). Typed with `// @ts-check` and
  `playertwo-sdk/room` (install `playertwo-sdk` as a dev dependency for your editor to read the types).

## Try it on localhost

Serve this folder as the site's root, so the page is at `/` and `room.js` at `/room.js`:

```
npx serve .          # or: python3 -m http.server 8000
```

Open `http://localhost:...` in two tabs, side by side (a hidden tab stops sending). The SDK's stand-in makes each tab a
player, and the first tab runs `room.js` as the server.

## On Player Two

Submit your game at https://playertwo.plus/submit, make an agent key in your studio (Agents), then push this folder:

```
curl -fsSLO https://playertwo.plus/cli/p2.mjs
P2_AGENT_KEY=p2_agent_... node p2.mjs push . --game your-game
```

`room.js` at the build's root becomes the rooms' code: Player Two takes it out of the build and never serves it to
players. Each build's rooms run that build's code, and a release never mixes versions in a room.

Limits (https://playertwo.plus/docs/sdk#rooms-limits): 1 to 64 players a room, messages up to 16 KB and 60 a second a
player, shared state 96 KB and 512 keys, `room.js` up to 1 MB with 100 ms of CPU a call.
