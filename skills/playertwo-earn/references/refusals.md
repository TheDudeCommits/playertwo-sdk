# What the store refuses, and what to do

| Code | From | It means | Do |
| --- | --- | --- | --- |
| `no-store` | buy, pay, open | No PlayerTwo here to sell. In the iPhone app only `open` says it | Hide the shop; in the app, list the products yourself and use `buy` |
| `guest` | every call | No account | `p2.signUp({ why })` |
| `no-game` | buy, pay, charge | A paid game they don't own, outside a free period | "Buy the game to keep playing". `p2.store.access()` says where they stand |
| `unknown-product` | buy | No such key on sale | Compare with `list_products` |
| `owned` | buy | They have it | Read `owned()` and show it as theirs |
| `pack-owned` | buy | They have every piece | Hide the pack |
| `owns-piece` | buy | A pack for players with none of it; `owned` says which they have | Sell the pieces |
| `bought-before` | buy | A first-purchase offer, and they have bought before | Show it only while `eligible` |
| `not-yet` | buy | Before its start; `from` says when | Show the day |
| `unknown-charge`, `expired`, `withdrawn` | pay | The charge isn't there, is over 30 minutes old, or you cancelled it | Make a new one |
| `busy` (409) | buy, pay, open | A card is open already | Ignore the press |
| `busy` (429) | every call | Too many calls | Wait a moment |
| `timeout`, `offline` | buy, pay | No answer | Read `owned()` before offering again |
| `not-in-store` | charge | The game isn't in the store | Release it, or test as a tester |
| `price-cap` | charge, product | Over $20 in the studio's first 60 days; `until` says when it lifts | Lower it |
| `bad-name`, `bad-price`, `bad-picture`, `bad-date` | your server or agent | A field is wrong | The answer says which |
| `not-enough`, `not-consumable` | use | Too few left (`count`), or not a consumable | Show the count |

`{ ok: false, reason: "cancelled" }` isn't a refusal. The player said not now.

Limits: 240 reads a minute, 60 receipts a minute, 60 charges a minute for a player and 1,200 for a game.
Source: [refusals](https://playertwo.plus/docs/sdk#store-errors), [limits](https://playertwo.plus/docs/sdk#store-limits).
