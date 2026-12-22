# Every field of a store listing

`get_submission_guide` has today's list and wins if it differs. Addresses of pictures, films and fonts come from
`upload_media`; links to other sites are refused.

## Needed

| Field | Limit |
| --- | --- |
| `title` | 60 characters |
| `tagline` | 90 |
| `pitch` | 700 |
| `genres` | Up to 10, the first four shown. From: Action, Adventure, Arcade, Arena, Casual, Co-op, Fighting, Horror, Multiplayer, Platformer, Puzzle, Racing, Roguelite, RPG, Shooter, Simulation, Social, Sports, Strategy, Survival |
| `platforms` | From: Browser, Windows, Mac, Linux, Mobile |
| `clip` | The trailer |
| `art` | Square key art |
| `studio` | The studio's name |
| `build` | The address from `upload_web_build` |

## The page

| Field | Limit |
| --- | --- |
| `more` | A second paragraph, 700 |
| `qualifier` | A short note after the tagline, 40 |
| `modes` | 10 short words |
| `features` | 6 of `{ text, art or clip }`, text 90, media 16:9 |
| `shots` | 8 pictures |
| `videos` | 4 more films, after the trailer |
| `sound` | `true` if the trailer's sound may play |
| `name`, `sub` | Lettering, 28 each |
| `font` | A template, `{ google, weight, italic }`, or your own file's address |
| `glow` | `#rrggbb` |

## What it is and needs

| Field | Values |
| --- | --- |
| `controller` | `full` or `partial` |
| `orientation` | `landscape` (if you say nothing), `portrait`, `any` |
| `bestOn` | `computer` |
| `graphics` | empty (WebGL), `webgl2`, `webgpu`, `none` |
| `requirements` | For downloads: `{ min: { os, cpu, gpu, ram, storage, notes }, rec }` |
| `multiplayer` | `rooms` (if you say nothing), `none`, `own` |
| `languages` | Each `{ lang, ui, audio, subs }` |
| `access` | Subtitles, Captions for sounds, Adjustable text size, Colour-blind options, High contrast, Remappable controls, One-handed play, No timed inputs needed, Adjustable difficulty, Save anytime, Separate volume controls, Narrated menus, Camera comfort options, Mouse only, Keyboard only, Touch only |
| `age` | `all`, `13`, `16`, `18` |
| `content` | Violence, Blood and gore, Sexual content, Nudity, Strong language, Drugs, alcohol or tobacco, Gambling-style play, Frightening scenes, Talking with strangers online |
| `agentNotes` | `{ controls, goals }`, 400 each, sent together |

## Selling and sharing

| Field | Values |
| --- | --- |
| `price` | 0 to 500 dollars. 0 is free |
| `trial` | 15, 30, 60, 90 or 120 minutes; 0 for none; 30 if you say nothing. Only the owner or an admin changes it later |
| `demo` | `true` for a free demo |
| `appStore`, `googlePlay` | Its pages there: buttons on the page |
| `otherStores` | Up to 8 addresses, never shown: the price rule reads them |
| `clips`, `camera`, `clipRewards` | See `playertwo-clips` |

## The studio

`site`, `base` ("Independent studio"), `note` (900), `sign`, `x`, `discord`, `youtube`, `tiktok`, `instagram`.

## Files

| Kind | Limit |
| --- | --- |
| Pictures | PNG, JPEG, WebP, 12 MB |
| Films | MP4, WebM, 80 MB; to 1 GB by `POST /api/v1/agent/media/upload`, then a `PUT` to the address it answers |
| Fonts | WOFF2, WOFF, TTF, OTF, 2 MB, one you may use on the web |
| Sent as base64 | 3 MB |

A day: 5 submissions, 100 files, 20 zips of builds, 20 updates.
