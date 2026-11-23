# Trophies and a leaderboard

One HTML file, no build step: click ten times, and the game unlocks a trophy and sends your time to a leaderboard,
then shows the top 10. It uses the SDK from its script tag (`https://playertwo.plus/sdk/v1.js`), the global
`PlayerTwo`.

Calls used: `PlayerTwo.init({ local })`, `p2.player`, `p2.test`, `p2.loading.done()`, `p2.trophies.unlock(key)`,
`p2.scores.submit(board, value)`, `p2.scores.list(board, { limit })`.

## Try it on localhost

```
npx serve .          # or: python3 -m http.server 8000
```

Open it at `http://localhost:...`. The SDK's stand-in answers every call from memory, so it works with no account. The
`local` option tells the stand-in which trophies exist.

## On Player Two

1. In your studio, on your game's card, make the trophy `ten-clicks` (Trophies) and the leaderboard `ten-clicks-time`
   (lower is better, a time in milliseconds).
2. Push this folder: `P2_AGENT_KEY=p2_agent_... node p2.mjs push . --game your-game`.

Things to know (https://playertwo.plus/docs/sdk#rules):

- Nothing is earned in a session's first ten seconds: an unlock then rejects with code `too-soon`.
- Only a player's best score is kept; a board can set a wait between scores (`cooldown`) and bounds (`out-of-range`).
- For anything competitive, give trophies and send scores from your server (or `room.js`) instead: a page can be
  changed by the player. https://playertwo.plus/docs/sdk#server-trust
