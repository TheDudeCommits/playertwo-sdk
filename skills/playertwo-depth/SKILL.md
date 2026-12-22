---
name: playertwo-depth
description: Makes minute ten of a game better than minute one. Covers choices that matter, finding habits that always win, difficulty and economy measured with simulated players, pacing and goals worth coming back for. Use when a game is fun once, when one move or build always wins, when difficulty is guesswork, or when players stop after a round.
license: MIT
---

# Depth

A game has depth when a better player does different things, not the same thing faster. You can test that with simulated
players before you ask real ones.

## 1. Write the choice down

For your main loop, fill in: "When I see ___, I can ___ or ___. The first is better if ___, the second if ___." If you
can't, there is no choice yet, and more content won't add one.

Good choices share three traits. Both options are right sometimes. The player can see enough to tell which. The result comes
soon enough to learn from.

Ways to make one out of what you have:
- **Give each strong thing a price in the same currency:** time, place, or safety. A heavy blow that takes longer. A
  shortcut that is loud.
- **Let one thing answer another in a ring**, so nothing is best against everything.
- **Balance by traits, not by health.** Making a weak character tougher makes fights longer. Changing its reach or its
  speed makes it different.

## 2. Hunt for the habit that always wins

Write players with one habit each and let them play every opponent, a few hundred seeded rounds a pairing. When we did
this in a sword game, a bot that made one same low cut, again and again, won 88% of its duels against our lowest level and
still 66% against the top one. No amount of watching good matches would have shown that.

[helpers/simulate.mjs](helpers/simulate.mjs) runs the table, names the holes and says how sure it is:

```js
import { habits, streams } from "./helpers/simulate.mjs";
const { table, broken } = habits({
  players: { "always low": lowOnly, "always block": blockOnly, "reads at 200 ms": reader },
  rivals: { novice, soldier, veteran },
  rounds: 288,
  limit: 0.34,                                  // no single habit beats the veteran more than one time in three
  play: (player, rival, seed) => runMatch(player, rival, streams(seed)),   // 1 won, 0 lost, 0.5 drawn
});
console.table(table);
```

Four players are enough to start: one presses the same thing, one mashes everything, one only defends, one reads the
opponent with a human delay (200 to 300 ms). What you want to see:

- No single habit beats the hard opponent more than about a third of the time.
- The reader beats every habit. If reading doesn't pay, there is nothing to learn.
- Each level of opponent beats the one below clearly.

## 3. How many rounds prove something

Most balance arguments are noise. The true rate behind a result, 95 times in 100:

| Rounds | Known to within |
| --- | --- |
| 16 | 24 points |
| 96 | 10 points |
| 288 | 6 points |
| 1,000 | 3 points |

Sixteen duels once told us our top level was no better than the one below. A hundred said it won 65 of them. In another
game a change that looked like +30% on 12 seeds was +10% on 48. So:

- Decide the number of rounds before you look.
- Compare two versions on the same seeds.
- Give each system its own random stream. If loot and aim share one, an extra coin changes every shot after it, and you
  compare two different matches.

```
node simulate.mjs --margin 53 96     # 55.2%, truly between 45.3% and 64.8%: can't tell
```

## 4. Look at time, not only results

Instrument the match before you fix it. We were sure our fighters stood idle because they lacked stamina. That was 0.3% of
the idle time: being hit was 51% and missing was 40%. The fix was elsewhere.

Log, for each second: what the player was doing, what they could have done, the distance to danger. Then ask:
- What share of time is the player deciding, acting, waiting? Waiting over 20% needs a reason.
- How long between moments of real danger? In a fight, 5 to 15 s. In an adventure, 60 to 90.
- Does it rise and fall? Three waves of the same height feel flat. After a peak, give ten seconds of quiet.

## 5. Difficulty

- **Set it by outcome.** Say who should win how often: a new player wins the first fight 9 times in 10; a middling one
  clears the third level on the second try. Then tune until simulated players of that skill do.
- **Model people, not machines.** Give each simulated player a reaction time, a rate of mistakes and a limited view.
  For a chase in one of our games we ran four modelled riders over eight seeds, so we could say "a casual rider is caught
  after 1:21, an expert after 5:25" and choose those numbers.
- **Harder means smarter or fewer second chances.** More health is only longer.
- **If the game helps a struggling player, tell them it can**, and let them turn it off.

## 6. Economy

Write a table: what comes in a minute, what each thing costs, how many minutes that is, and what it changes in play.
- The first meaningful buy within three minutes, the next within ten.
- Each buy opens an option. A buy that is only "+5%" can't be felt.
- Simulate twenty hours with a hoarder and a spender. If either ends with everything or nothing, fix the prices.
- Never sell the way out of a boredom you made.

## 7. Reasons to come back

Best is a goal the player set, close and visible: "three more for the bronze blade". After that, a score to beat that
belongs to someone they know.

```js
await p2.scores.submit("daily", score);
const near = await p2.scores.list("daily", { around: "me", limit: 5 });   // the five around the player
await p2.trophies.unlock("untouched");                                    // a trophy for a skill, not for time spent
await p2.stats.add("parries", 1);
```

https://playertwo.plus/docs/sdk#call-scores and https://playertwo.plus/docs/sdk#call-trophies

Trophies teach depth when they name a way to play the player hasn't tried: "win without the heavy blow". A trophy for "play
100 rounds" teaches nothing.

## 8. Then real people

Simulated players find holes. They can't tell you it is dull. Watch five people play for fifteen minutes and note when
each first does something new on purpose. If nobody does after minute five, go back to step 1.

## Before you call it done

- [ ] The choice sentence, filled in, true at minute one and at minute ten.
- [ ] The habit table: no hole, on at least 288 seeds a pairing.
- [ ] Difficulty stated as outcomes and met by modelled players.
- [ ] Two very different ways to win, both seen in real play.
