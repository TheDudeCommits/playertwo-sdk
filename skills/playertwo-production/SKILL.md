---
name: playertwo-production
description: Runs a game build with one or several agents so it ends in a good game. Covers writing the bar first, keeping the person's words as a list, splitting work into streams that don't collide, frozen builds to compare with, honest reports and knowing when to stop polishing. Use when planning a game, starting several agents, picking up someone's project, or when rounds of work don't make it better.
license: MIT
---

# Production

Agents are quick at making things and quick at making the wrong ones. The work of the lead is to keep one picture of what
good is, and to compare every round with it.

## 1. The bar, before anything is built

One page, in the project, written on the first day:

- **The sentence:** "You are ___, you ___, and it feels ___."
- **Three references,** and what to take from each: "the weight of the hits from this one, the calm sky from that one".
- **Ten checks, answered yes or no,** by someone who hasn't seen the code. "A stranger moves within ten seconds." "Nobody's
  feet slide." "60 frames a second on the laptop we have."
- **What it isn't.** Three things you will not build.

If you can't show a yes or no for a line, rewrite it. "Looks great" isn't a check.

## 2. The person's words are the list

Keep one file. Every request goes in as it was said, word for word, with the date, before anyone interprets it. Next to it:
what was done, where to see it, and one of *open, built, seen by them, accepted*.

- "Built" is not "accepted". Only the person moves a line to accepted.
- When a request comes back, the first answer missed. Reopen its line and read the words again before you touch the code.
- Read the words again when you finish, not your summary of them. "Smoother" and "faster" are different requests.
- Approval of one thing shown alone isn't approval of all of them together. Show the sum.
- Change what was asked. Offer the rest as a list, don't slip it in.

## 3. The first playable

Build the smallest whole game first: start, one fight or puzzle, an end, again. Grey boxes, real timing, real sound for the
one main action. Playing that tells you more than any number of finished parts.

Order: control, then the main action, then one enemy or problem, then the loop, then look and sound, then more. Going
back for feel under finished art costs the most.

**Freeze that build.** Give it an address of its own and never change it. Every later version is compared with it, side by
side, same moment. One of our games was several releases on when that comparison showed its first build was better in
almost every way. Each addition had been approved alone, on its own pictures, and never beside the first. On PlayerTwo a build is kept 30 days after another takes its place, and the last 20 always, so keep the
first one yourself as well: https://playertwo.plus/docs/hosting#limits

## 4. Streams that don't collide

- **Split by files, not by topics.** Each stream has a list of files that only it may change. If two need one file, the
  lead changes it first, in one commit both start from.
- **Three at once is plenty.** We ran seven on one machine: its load went to 35, and the usage limit was gone in under
  an hour.
- **A working copy each,** from the same named commit. Never two agents in one folder.
- **Small commits, after every step that works.** An agent that stops halfway leaves something you can use.
- **Merge early, one at a time,** and play after each. The longer streams stay apart, the harder they are to join.
- Give out numbers in advance: versions, ports, save formats, message numbers. Two streams will both pick "the next one".

The brief for a stream, five parts:

1. What the player will notice when it is done.
2. The files it owns, and the ones it must not touch.
3. What was tried already and why it failed.
4. How to check it, with the command, and the check seen failing first.
5. When to stop and report.

## 5. A report is a claim

Read it like one. Take the named commit, not "the branch". Build it, play the path, look at the picture yourself. Ask for
three things in every report: what was done, what was seen, what was not checked. The third is the useful one.

Numbers open the gate; the eye decides. A build that fails its numbers isn't shown. A build that passes them may still be
worse. See `playertwo-verify`.

## 6. Rounds

A round: play, write down the three worst things, fix those three, compare with the last round and with the frozen first
build. Then keep or put back.

- **Three things, not thirty.** The worst ones, as a player meets them in order: the first minute counts more than the last
  level.
- **Everything new has a switch,** so any one piece can go back without the others. Take the switch out once it is
  accepted.
- **Two rounds with no visible change** mean the cause is somewhere else. Stop adjusting and measure.
- Judge by playing. Scores given to stills rose in one of our games while it got worse in the hand.
- Fresh eyes: a reviewer who is given the game and the bar, not your explanation.

## 7. When to stop

Stop polishing when any of these is true:

- The ten checks are yes and the person has accepted the list.
- The last two rounds were changes only the team can see.
- The next fix risks more than it gives, and it is release week.

Then release and learn from players. In your studio you see how far visits got, how long they stayed and which device had
trouble: https://playertwo.plus/docs/sdk#analytics. A real first minute, watched, is worth more than another round.

## 8. Before release

- One person or agent holds the release. Nobody else pushes that day.
- Put the build out to testers first, play it from its real address, then make it live. Know how to go back, and try it
  once: https://playertwo.plus/docs/hosting#push
- Old saves open in the new build. Keep one from each version for this.
- Players in a match when you release finish it on their own version.
- Write down what changed, for players, in their words.

## 9. Leave it so someone else can go on

One file at the top of the project: how to run it, how to check it, how to release, where things are, what is open, what
was tried and dropped, and why. Write it as you go. The next one to read it is often you, with nothing remembered.

Note the numbers you tuned beside the reason: "0.07 s: at 0.1 strings felt sticky". Without the reason, someone will tidy it.

## Before you call it done

- [ ] The bar answered by someone who didn't build it.
- [ ] Every line of the person's list has a state, and none says "accepted" unless they said so.
- [ ] The build beats the frozen first one, seen side by side.
- [ ] A new agent can run, check and release from the notes alone.
