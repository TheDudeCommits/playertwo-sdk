# What Player Two keeps

| What | Player Two keeps | The developer gets |
| --- | --- | --- |
| A sale of a game (or an add-on on its page) | 10% | 90%, less the backers' share if the game raised with a share of its sales |
| An in-game purchase (`p2.store.buy` products and `p2.store.pay` charges) | 20% | 80%, less the backers' share if the game raised with a share of its sales |
| A raise, each stage as it is paid out | 5% | 95% of that stage |

Live docs: https://playertwo.plus/docs#money and https://playertwo.plus/docs/sdk#store-money.

## A sale

Player Two keeps 10% of every sale. For a game that raised money with a share of its sales, its backers share the
percentage the developer set when raising (40% to 85% of every sale, for as long as it sells), split among them by
stake. The developer gets the rest. A $15 sale with a 40% backers' share: $1.50 to Player Two, $6.00 to the backers,
$7.50 to the developer. A raise can give rewards only instead of a share.

## An in-game purchase

Player Two keeps 20%. A $4.99 charge: $0.998 to Player Two, $3.992 to the developer. See [purchases.md](./purchases.md).

## A raise

Raised money is paid to the developer one stage at a time, once that stage is shown to be done (proof, a time for
backers to object, and a vote when they do). Player Two keeps 5% of each stage as it is paid out: a $10,000 raise whose
first stage is worth 30% pays $3,000 for that stage, $150 to Player Two and $2,850 to the developer. Refunds carry no
fee. Docs: https://playertwo.plus/docs#stages

## How money moves

Players pay from their Player Two balance, held in USDC on Base; Player Two pays the network fees. Sales and in-game
purchases build up what a studio is owed; the developer claims it from their studio once it comes to $1 or more, and
it is paid to the studio's payout address (their own Player Two balance unless they change it), as USDC on Base. For
now every payout is reviewed by a Player Two admin before it is sent. No payout goes to a studio until its
developer's identity check is approved, and a studio's payouts are held for 2 days after its payout address changes.
Docs: https://playertwo.plus/docs#money-payouts

## Limits of a game and a raise

| | |
| --- | --- |
| A game's price | Free, or up to $500 |
| A raise's goal | Up to $10,000,000 |
| Backers' share of sales | 40% to 85% (or rewards only, up to 8) |
| How long a raise runs | 3 to 120 days |
| Stages | 1 to 8, adding up to 100% |
