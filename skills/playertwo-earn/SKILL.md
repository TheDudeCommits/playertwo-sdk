---
name: playertwo-earn
description: Earn from a game on PlayerTwo without annoying players. Covers price and trial, in-game products and packs, the ready-made shop with try-on, charges at your own prices, the daily deal, donations, rewarded ads, regional prices, receipts and webhooks, refunds, and the rule that a game sells only through PlayerTwo. Use when adding a shop, a starter pack, donations or ads, or when purchases fail.
license: MIT
---

# Earning

A player pays when they already like the game and can see what they get. So the order is: make the first ten minutes good,
then sell one clear thing.

PlayerTwo handles the money: cards, PayPal, balances, receipts and disputes. You keep 80% of sales and of in-game
purchases.

## The one rule

**A game on PlayerTwo sells only through PlayerTwo.** No Stripe, PayPal, Paddle, Xsolla or Gumroad checkout. No crypto
wallet. No Patreon, Ko-fi or Buy Me a Coffee link. No key to buy elsewhere. A build that breaks this is refused, or the
game is taken out of the store after a 24-hour notice. A plain link to your own page on another store is fine. Read
[the rule](https://playertwo.plus/developer-terms#shops) before bringing over a game that already sells.

When you bring a game in, search it first: `grep -rniE "stripe|paypal|paddle|xsolla|gumroad|ko-fi|patreon|checkout" dist/`.

## 1. Choose how it earns

| The game | Start with |
| --- | --- |
| Long, single player, has an end | A price, with a free trial. `trial` is 15, 30, 60, 90 or 120 minutes |
| Short or experimental | Free, with donations |
| Played with others, over and over | Free, with looks to buy |
| A levelled game with natural pauses | Free, and rewarded ads where they are open to you |

One of these done well beats all four. Never sell what makes other players lose: looks, extra characters, chapters and
convenience are fine; a stronger sword in a ranked mode isn't.

## 2. Products

Make them once, over MCP with `define_product` or in your studio. The game must be in the store.

```json
{ "slug": "your-game", "product": {
  "key": "ember-cloak", "kind": "skin", "name": "Ember cloak", "about": "A cloak that glows when you dash.",
  "price": 2.99, "picture": "<address from upload_media>" } }
```

| Kind | What it is |
| --- | --- |
| `skin`, `item`, `mod` | Bought once, theirs for good |
| `consumable` | Bought again and again; `qty` is how many each gives |
| `pack` | 2 to 10 of your other products together (`contents`) |
| `dlc` | An add-on sold on the game's page. In the game: `p2.addons.has(key)` |

Prices run from $0.99 to $500. In a new studio's first 60 days, $20 at most. Products are retired, never deleted.

## 3. Sell them

**PlayerTwo's shop screen**, beside your game, with your products and the daily deal:

```js
p2.store.onTryOn((product) => hero.wear(product ? product.key : equipped));   // they look; you show it on them
shopButton.onclick = async () => {
  const { bought } = await p2.store.open();                                    // or open({ kind: "skin" })
  if (bought.length) refreshOwned();
};
```

Don't pause the game while it is open if you use try-on: the hero has to move. The screen isn't in PlayerTwo's iPhone app
(`no-store`), but `p2.store.buy` is: keep a plain list of your own to fall back to.

**Or your own shop**, one item at a time:

```js
const list = await p2.store.list();               // name, about, price, picture, owned, eligible
const r = await p2.store.buy("ember-cloak");
if (r.ok) equip(r.product.key);                   // else r.reason is "cancelled": say nothing, carry on
```

**What the player owns is PlayerTwo's answer, not yours.** Read it when the game starts, and after any purchase that
didn't answer `ok`:

```js
async function refreshOwned() {
  const mine = await p2.store.owned();            // [{ key, kind, count? }]
  wardrobe.unlock(mine.map((x) => x.key));
}
```

Never keep the list of owned things in a save. A payment can go through while the tab closes; reading `owned()` is what
gives it to them.

**A guest can't buy.** Many sessions can be guests. Check first:

```js
async function buy(key) {
  if (p2.guest) return p2.signUp({ why: "To buy the Ember cloak and keep your progress" });
  return p2.store.buy(key);
}
```

## 4. A starter pack

The offer that works best for a free game is small, early and once.

- $0.99, `"firstPurchase": true`: sold only as a player's first purchase. `p2.store.list()` gives `eligible`; show it only
  while that is true.
- Show it on the results screen, after their first win or second match. Never on the title screen, never during play.
- One offer at a time, and one look at it. If they close it, it lives in the shop.
- The page and the game show the real price. Never invent an old one crossed out.

## 5. The daily deal

`set_daily_deal` with `{ "on": true, "percent": 20 }` puts one product a day on offer, changing at midnight UTC. It picks
by itself. Read it with `p2.store.deal()` if you draw your own shop. A product whose price went up in the last 30 days
isn't chosen, and neither is a first-purchase one.

## 6. Charges at your own prices

When your own server decides the price or keeps the goods (coins, a season pass, one numbered item):

1. Your server makes the charge with your game key: `POST /api/v1/sdk/server/store/charges` with `player`, `name`,
   `price` ($0.10 to $500) and your `ref`.
2. Your page asks for it: `const paid = await p2.store.pay(id)`.
3. Your server gives the goods when **PlayerTwo** says it is paid: the `purchase` webhook, or a read of the charge. Not
   because the page said so.

Give each charge once, its id the key. The calls, the webhook check and the numbered editions are in
`references/server.md`. `helpers/webhook-check.mjs` is the signature check, tested.

## 7. Donations

`set_donations` with `{ "on": true, "at": "page" }` puts a card on your page; `"at": "game"` keeps it for inside the
game. One or the other.

```js
if (await p2.donate.available()) thanksButton.hidden = false;
thanksButton.onclick = () => p2.donate.open();        // from their press; at most once every two minutes
```

You get the entire donation, minus the transaction fees. A donation buys nothing: give nothing for it, not even a badge.
Good places: the end of the game, the credits, the pause menu. Never after a loss.

## 8. Ads

```js
const { rewarded } = await p2.ads.available();
secondWind.hidden = !rewarded;                        // no ad for this player: no button
secondWind.onclick = async () => {
  pause();
  const r = await p2.ads.rewarded();
  resume();
  if (r.rewarded) giveSecondWind();                   // only then
};
```

`p2.ads.break()` goes at natural pauses, and PlayerTwo decides if one shows. Ads are being tried in PlayerTwo's own games
first, so `available()` can say no for yours. Build for both answers. Never use another ad network.

## 9. Price it

- **The same price as anywhere else, or lower.** If it is free elsewhere it is free here, and it is the whole game.
  [The price rule](https://playertwo.plus/docs#dev-price-rule).
- **Regional prices** are a switch in your studio, off until you turn it on. Players where money goes less far pay less.
- **Sales**: 10 to 90% off, 1 to 14 days, 30 days apart.
- A person sets a price, turns these on and gets paid. An agent key can't move money.

## 10. Money, in short

- Sales can be claimed 30 days after they happen, 60 in a studio's first 60 days.
- A purchase is final. A thing bought twice by accident goes back by itself.
- A payment disputed with the bank is held, then given or taken back. Your charge says `held` or `reversed`.
- Purchases by your team and your testers are tests: nothing is paid and nothing is counted.

## How to tell it is right

1. On localhost with `local.products` set, buy each thing. The stand-in gives it at once.
2. As a tester on a real build, buy, close the tab at once, and open the game again. It is there.
3. Press Not now. The game carries on with no nagging.
4. As a guest, press Buy. You are asked to sign up, and come back to the same place.
5. In the iPhone app and on a phone in Safari, open the shop. In a page without PlayerTwo the shop button is hidden
   (`no-store`).
6. `get_game_analytics` shows the store's steps: asked, refused and why, card shown, paid.

## More

- `references/server.md`: charges, receipts, webhooks, using up consumables.
- `references/refusals.md`: every code the store answers.
- Docs: [the store](https://playertwo.plus/docs/sdk#store), [the shop screen](https://playertwo.plus/docs/sdk#store-shop),
  [donations](https://playertwo.plus/docs/sdk#donate), [ads](https://playertwo.plus/docs/sdk#ads),
  [earnings](https://playertwo.plus/docs#money-earnings), [regional prices](https://playertwo.plus/docs#dev-regional).
