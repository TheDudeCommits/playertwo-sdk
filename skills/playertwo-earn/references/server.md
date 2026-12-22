# Selling with your own server

Make a game key in your studio (it starts `p2g_`, and is shown once). It stays on your server. Never put it in the game:
a build with a key in it is refused.

Everything below is under `https://playertwo.plus/api/v1/sdk/server` with `Authorization: Bearer <game key>`. The
player's id is `p2.player.id`, the same one your server sees everywhere.

## Who is asking

Never take a player id from your page on trust. Send `await p2.identity()` to your server and check it:

```
POST /identity   { "token": "<from p2.identity()>" }
-> { "valid": true, "player": { "id": "...", "handle": "...", "name": "..." }, "live": true, "exp": ... }
```

## Charges

```
POST /store/charges
{ "player": "<id>", "name": "5,000 coins", "about": "For the locker room shop.", "price": 4.99, "ref": "order-8812" }
-> 201 { "charge": { "id": "...", "state": "open", "expires": ... } }

GET  /store/charges/<id>                 the charge: open, paid, cancelled, expired, held or reversed
GET  /store/charges?player=<id>          all they have paid for, newest first, each with your ref
POST /store/charges/<id>/cancel          take back an open one
```

A charge is open for 30 minutes and is paid once. `ref` is yours, up to 200 characters: put in it all you need to give the
goods, and your server can ask PlayerTwo what a player has instead of keeping its own list.

**Numbered editions.** Give the charges of one edition refs that start the same, such as `s1:ember:`. A paid charge has a
`number` within its exact ref, and `GET /store/sold?ref=s1:*` counts them all. On the page: `p2.store.sold(["s1:*"])`.

## Products, from your server

```
GET  /store?player=<id>                  what they own, consumables with their count
POST /store/use       { "player": "<id>", "key": "dunk-boost", "n": 1 }      409 not-enough says the count
POST /store/receipt   { "receipt": "<from p2.store.buy() or pay()>" }        { "valid": true, ... }
POST /grants          { "player": "<id>", "product": "golden-skin" }         a gift from you
```

Use consumables up here, never by a count your page keeps. A receipt is good for an hour.

## Webhooks

Add one in your studio: a public https address. The events that matter here are `purchase` and `refund`, then `sale` and
`donation`.

```js
import { fromPlayerTwo } from "./webhook-check.mjs";

const done = new Set();                              // in your database, really
export async function handle(raw, headers) {         // raw: the body as text, before JSON.parse
  if (!fromPlayerTwo(raw, headers["x-p2-signature"], process.env.P2_WEBHOOK_SECRET)) return 401;
  if (done.has(headers["x-p2-delivery"])) return 200;           // the same one again
  const e = JSON.parse(raw);
  if (e.event === "purchase" && e.charge) await give(e.player, e.charge.ref, e.payment);   // once for each payment
  if (e.event === "refund") await takeBack(e);
  done.add(headers["x-p2-delivery"]);
  return 200;                                        // within ten seconds
}
```

- `test: true` is a purchase by your team or a tester: give the goods, count no money.
- Not answered with a 2xx, it comes again after 1 minute, 5 minutes, 30 minutes, 2 hours and 6 hours.
- Twenty failures running turn the webhook off, and you are told.
- If your server was down, read each open charge you still have. Don't wait for webhooks to come again.

Docs: [the calls](https://playertwo.plus/docs/sdk#store-server), [staying right](https://playertwo.plus/docs/sdk#store-right),
[receipts](https://playertwo.plus/docs/sdk#store-receipts), [webhooks](https://playertwo.plus/docs/webhooks#signature).
