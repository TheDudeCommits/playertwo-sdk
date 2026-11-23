# In-game purchases

Sell inside your game through Player Two's payments. Your shop, its look and your buying flow are yours; Player Two's
own card takes the player's yes, the money comes from their Player Two balance (USDC on Base), and you get 80%.
Live docs: https://playertwo.plus/docs/sdk#purchases.

## Two ways to sell

| | Charges | Products |
| --- | --- | --- |
| Who sets what and how much | Your server, each time, by your own rules | You, ahead, in your studio or through your agent |
| Your game asks with | `p2.store.pay(id)` | `p2.store.buy(key)` |
| Who keeps what the player has | Your game (Player Two keeps the payment) | Player Two (`p2.store.owned()`; your server uses up consumables) |
| Price | $0.10 to $500, to the cent | $0.99 to $500 |
| What it can be | Anything: coins, a bundle, a season pass | A consumable, item, skin, mod or pack |
| You need | A server of your own, with your game key | Nothing more: it works from the game alone |
| Player Two keeps | 20% | 20% |

Both use the same card, balance, receipts, webhook and test mode, and a game can use both.

## Products

```js
const sold = await p2.store.list();      // [{ key, kind, name, about, price, qty?, contents?, owned, count? }]
const mine = await p2.store.owned();     // [{ key, kind, count?, test? }]
const r = await p2.store.buy("blaze-ball");
if (r.ok) equip(r.product.key);          // r.receipt: signed, for your server
else if (r.reason === "cancelled") {}    // they said not now
```

Kinds: `consumable` (bought again and again, 1 to 1,000 a purchase; Player Two keeps the count and your server uses
them up), `item`, `skin`, `mod` (the player's for good, bought once), `pack` (2 to 10 of the game's other in-game
products). An add-on (`dlc`) is sold on the game's page instead, split as its sales are. Up to 100 products a game,
add-ons and in-game together. Make them in your studio or through your agent (`define_product`, or
`POST /api/v1/agent/games/<slug>/products`). Your game names a product by its key, never a price.

## Charges

```bash
# your server makes it, with your game key
curl -X POST https://playertwo.plus/api/v1/sdk/server/store/charges \
  -H "Authorization: Bearer p2g_..." -H "content-type: application/json" \
  -d '{ "player": "<the player id for your game>", "name": "5,000 coins", "price": 4.99, "ref": "order-8812" }'
# 201 { charge: { id, name, about, price, ref, player: { id }, state: "open", ... } }
```

```js
// your game asks the player to pay it
const paid = await p2.store.pay(chargeId);
if (paid.ok) myServer.post("/shop/paid", { receipt: paid.receipt });   // or let the webhook tell it
else if (paid.reason === "cancelled") closeShop();
```

A charge is open 30 minutes, then expired; paid at most once (`pay` on a paid charge answers its receipt again);
withdrawn with `POST /api/v1/sdk/server/store/charges/<id>/cancel`. Its `ref` (up to 200 characters) comes back with
its receipt and webhook. `GET /api/v1/sdk/server/store/charges?player=<id>` lists what a player has paid for.

## Player Two's step

When the game calls `buy` or `pay`, its frame steps aside and Player Two's card shows the game, the item, its price
and the player's balance. The player holds to buy (a tap never buys) or presses Not now. While it is open the game
gets no input but keeps running, so sell between rounds or in a menu. One card at a time (`busy`); the promise waits
up to 20 minutes (`timeout`).

## Staying right

Player Two's record is the truth, not the answer your game gets. Read `p2.store.owned()` (or
`GET /api/v1/sdk/server/store?player=<id>`) when the game starts and after any answer that isn't ok. Give a charge's
goods once, keyed by the charge id, on your server's own word: the purchase webhook, a charge read as paid, or a
receipt checked. Use up consumables with `POST /api/v1/sdk/server/store/use`.

## Receipts and the webhook

Every purchase gives the game a receipt: a JWT typed `p2-buy`, signed RS256 with Player Two's keys at
https://playertwo.plus/.well-known/p2-keys.json, good for an hour. Claims: `iss`, `aud` (your game's slug), `typ`,
`sub` (the player's id for your game), `kind`, `key`, `n`, `count`, `ref`, `pay`, `test`, `sid`, `iat`, `exp`. Check it
yourself or with `POST /api/v1/sdk/server/store/receipt`. Your studio's webhooks get a `purchase` event for every
purchase, test ones too (https://playertwo.plus/docs/webhooks).

## Testing

You, your team and your testers buy and pay for nothing: the card says it is a test and the receipt and webhook say
`test: true`. On localhost the stand-in takes `local: { products: [{ key, kind, name, price, qty }] }` and buys at
once, as a test; `p2.store.pay(id)` pays any id at once.

## Where it works

In Player Two's player on the web, for a player who has the game (`no-game` otherwise; a free trial isn't having it).
Not for guests (`guest`), and not yet in the Player Two app on a computer (`no-store`). In-game purchases aren't
refunded; a payment that lands on something the player already has goes straight back to their balance.

## Refusals

`no-store`, `busy`, `guest`, `no-game`, `unknown-product`, `owned`, `unknown-charge`, `expired`, `withdrawn`, `paid`,
`not-in-store`, `bad-name`, `bad-price`, `unknown-player`, `bad-state`, `not-enough`, `not-consumable`, `timeout`,
`offline`. What each means: https://playertwo.plus/docs/sdk#store-errors

## The money

You get 80% of every in-game purchase, products and charges alike, less your backers' share if your game raised with a
share of its sales; Player Two keeps 20%. A $4.99 charge: $0.998 to Player Two, $3.992 to you. It is paid out with the
game's sales: claim it in your studio. See [fees.md](./fees.md).

## Limits

| What | Limit |
| --- | --- |
| Reading (list, owned, a charge) | 240 a minute per session |
| Receipts | 60 a minute per session |
| Test buys | 60 a minute per session |
| Charges made | 60 a minute for one player, 1,200 a minute for the game |
| A player's charges read | 240 a minute for one player, 100 a page |
| Consumables used | 600 a minute for one player |
| A game key | 1,200 requests a minute |
| Products | 100 a game; $0.99 to $500 |
| Charges | $0.10 to $500; open 30 minutes; paid once |
