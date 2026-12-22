# PlayerTwo's agent skills

Guides for coding agents that make browser games and put them on [PlayerTwo](https://playertwo.plus): how to build a game
that feels good, how to use every part of the platform, and how to release it. They are plain Markdown in the
[Agent Skills](https://agentskills.io) format, so Claude Code, Codex, Cursor and others can read them. They work with any
engine; the samples are plain JavaScript and three.js.

## Install

```
npx skills add TheDudeCommits/playertwo-sdk
```

It asks which skills to take and for which agent. All of them is fine: an agent reads only each one's description until it
needs it. Or copy the folders you want into your agent's skills folder (`.claude/skills/` for Claude Code).

Then ask for what you want in your own words: "make a racing game and put it on PlayerTwo", "why do players leave my game
on phones?". `playertwo-start` picks the skills for the job.

To let the agent publish, read numbers and answer players, connect PlayerTwo's MCP server as well, with an agent key from
your studio: see `playertwo-mcp`.

## The skills

### Start here

| Skill | What it covers |
| --- | --- |
| `playertwo-start` | Which skills to load for what you want, in what order, and what done looks like |

### The platform

| Skill | What it covers |
| --- | --- |
| `playertwo-sdk` | Connect a game: starting, arriving late, the stand-in on localhost, guests, errors, a map of every call |
| `playertwo-saves` | Progress that follows the player, clashes between devices, bringing it over from an old site |
| `playertwo-rooms` | Multiplayer with no server: matches, codes, parties, bots, room code, voice, replays |
| `playertwo-progress` | Trophies, stats, leaderboards, "Beat my score", records |
| `playertwo-earn` | Products, the ready-made shop, charges, donations, ads, and the rule that a game sells only here |
| `playertwo-clips` | Share cards, clips of play, a recorder for players, friends who bring friends, notices |
| `playertwo-deploy` | The right folder, the push tool, testers first, the review, going back, GitHub |
| `playertwo-listing` | A store page that sells: key art, trailer, words, price, playtests, release day, changelog |
| `playertwo-mcp` | Everything above from your agent: connecting, the 70 tools, bug reports, reviews, secret keys |
| `playertwo-phone` | Starting, steering, safe areas, sizes, frame rate, memory and sound on real phones |
| `playertwo-engines` | Unity, Godot, Unreal and WebAssembly: export settings, plugins, threads, desktop builds |
| `playertwo-analytics` | Events, funnels, coming back, errors by build, and whether a change really helped |

### The craft

| Skill | What it covers |
| --- | --- |
| `playertwo-game-feel` | Hits, weight, camera and timing: a game that answers the player's hand |
| `playertwo-controls` | Keyboard, mouse, controller and touch, and remapping them |
| `playertwo-front-end` | Title, menus, first run, settings, results and the interface during play |
| `playertwo-depth` | A reason for the next hour: choices, builds, pacing, economy |
| `playertwo-enemies` | Enemies, hordes and bosses that move and fight as designed |
| `playertwo-weapons` | Weapons that look, sound and hit right |
| `playertwo-characters` | 3D people and creatures: rigs, clips, blending, feet on the ground |
| `playertwo-maps` | Levels planned, sized and tested before they are dressed |
| `playertwo-physics` | A world that is as solid as it looks |
| `playertwo-netplay` | Online play that feels fair on a bad line |
| `playertwo-rhythm` | Charts and timing for music games |
| `playertwo-performance` | Smooth frames on an ordinary laptop |
| `playertwo-loading` | From the link to playing, fast |
| `playertwo-stability` | No crashes, no leaks, and proof of it |
| `playertwo-accessibility` | A game more people can play |
| `playertwo-verify` | Proving that it works by playing it as a player does |
| `playertwo-scene-check` | Finding floating, buried and flickering things with a script |
| `playertwo-production` | Running a build with one agent or several, from an idea to a release |

### The look, the sound and the films

| Skill | What it covers |
| --- | --- |
| `playertwo-look` | The whole picture: tone, sky, fog, lens, colour |
| `playertwo-lighting` | Light that shapes a place and shows the player |
| `playertwo-assets` | Making, finding and importing models, textures and sounds that match |
| `playertwo-audio` | Sound from the first press to the final mix |
| `playertwo-capture` | Making a game filmable: clean shots, repeated exactly |
| `playertwo-trailer` | A launch film, from plan to final cut |
| `playertwo-montage` | Play cut to music |
| `playertwo-quality-bar` | Judging your own game honestly before players do |
| `playertwo-style-cel` | Hand-inked, cel-shaded 3D |
| `playertwo-style-pixel` | Pixel art |
| `playertwo-style-ps1` | Late-nineties console 3D |
| `playertwo-style-lowpoly` | Low-poly worlds |
| `playertwo-style-ink` | Ink and paper |
| `playertwo-style-painted` | Brush strokes and painted light |

## What is in one

- `SKILL.md`: the guide. What to do, why, how to tell it is right, and the usual mistakes.
- `references/`: the detail, read when it is needed.
- `helpers/`: small scripts and modules to use as they are. Their first lines say how to run them and their self-test.

Everything here is original work, from PlayerTwo's docs, its SDK and the games made with it. When a skill and
[the docs](https://playertwo.plus/docs) differ, the docs are right.

MIT licensed.
