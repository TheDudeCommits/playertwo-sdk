# Outside data, with keys that stay secret

Both are made with the REST API and your agent key. Your API's key goes in `secret`, once. It is never shown again, not in
the studio, not in an answer. Put `{{secret}}` where it belongs.

Set them up from a terminal, with the secret read from the environment, never typed into a chat:

```
curl -X PUT https://playertwo.plus/api/v1/agent/games/your-game/feeds/scores \
  -H "Authorization: Bearer $P2_AGENT_KEY" -H "content-type: application/json" \
  -d "$(jq -n --arg s "$SCORES_API_KEY" '{ url: "https://api.example.com/scores", headers: { authorization: "Bearer {{secret}}" }, secret: $s, every: 180, items: "data" }')"
```

## A feed: the same for everyone

| Field | Meaning |
| --- | --- |
| `url`, `headers`, `secret` | What to fetch, and how |
| `every` | Seconds between fetches, 60 to 3,600 |
| `items` | Where the list is in the answer (`"data"`). Left out, the whole body is served |
| `signed` | Each item comes with a signature your room code can check |

```js
const { at, items } = await p2.feeds.get("scores");     // with `items` set: [{ item, sig }]
const { status, body } = await p2.feeds.get("weather"); // without it: the answer as it came
```

Up to 3 a game, 256 KB and 200 items each. To bring them into a room: every page sends `{ item, sig }`, and `room.js` checks
each with `checkFeedItem(key, item, sig)` from `playertwo-sdk/room` before using it once.

## A call: one player's own question

```
PUT /api/v1/agent/games/your-game/calls/hint
{ "method": "POST",
  "url": "https://api.example.com/v1/hints?lang={{input.lang}}",
  "headers": { "authorization": "Bearer {{secret}}" }, "secret": "<your key>",
  "body": { "level": "{{input.level}}", "user": "{{player}}" },
  "inputs": { "level": { "type": "number", "min": 1, "max": 50, "integer": true },
              "lang": { "type": "string", "min": 2, "max": 5 } },
  "timeout": 15, "perMinute": 5, "perDay": 100, "cap": 2000 }
```

```js
try {
  const { status, body } = await p2.calls.run("hint", { level: 3, lang: "en" });
  show(status === 200 ? body.hint : OUR_OWN_HINT);
} catch (e) {
  show(e.code === "too-many" ? `Try again in ${e.retryAfter} s` : OUR_OWN_HINT);
}
```

- **Work out the worst day**: `cap` times what one call costs. That is what you could pay. Start low; raise it later.
- Take only what you need as inputs, each with its bounds. Never a whole prompt or an address from the page: a player can
  send anything.
- Always have an answer of your own for when it fails. The game must not stop for it.
- Signed-in players only. A guest is refused with `guest`.
- `signed: true` lets `room.js` check that an answer is real before it counts for anything.

Docs: [feeds](https://playertwo.plus/docs/sdk#feeds-setup), [calls with a secret](https://playertwo.plus/docs/sdk#secret-calls-setup),
[their log](https://playertwo.plus/docs/sdk#secret-calls-log).
