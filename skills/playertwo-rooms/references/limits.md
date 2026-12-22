# Limits and refusals

## Limits

| What | Limit |
| --- | --- |
| Players | 1 to 64 a room, 256 in an area of a world |
| Teams | 2 to 16, and `size` must split evenly |
| Messages from a player | 16 KB each, 60 a second, bursts of 120. Inputs: 130 a second of their own |
| Messages from room code | No count. The cost is size: 1 KB at 30 a second is 30 KB a second for each player |
| Shared state | 96 KB and 512 keys a room |
| A dropped seat | Held 20 seconds |
| A room | Closes a minute after its last player, or after 6 hours. A world never does |
| Seats | 30 a minute a session |
| Rooms | 500 open at once a game |
| `room.js` | 1 MB, or a `room/` folder of 10 MB. 250 ms of CPU a call. No network |
| Bots | Come after 3 to 600 seconds |
| `room.save` | 64 KB a player |
| `room.objects` | 1,000 a room, 32 names for values |
| Voice | 24 a room |
| Watching | 64 a room |
| Replays | 30 minutes each, the newest 200 a game |

The fast lane (`{ fast: true }` and movement) goes straight between pages in rooms of 16 or fewer with no room code.
Otherwise it goes through the room. Your code is the same either way.

## Why a seat is refused

| `e.code` | When | What to do |
| --- | --- | --- |
| `no-such-room` | It closed, or never was | Join a normal match |
| `full` | Every seat is taken | Offer to watch, or a normal match |
| `not-open` | A match is under way in it | The same |
| `other-build` | Its room code differs from this page's | `p2.reload()` if a newer build is live |
| `old-build` | This page's build isn't kept any more | `p2.reload()` |
| `no-party` | Asked for a party room with no party | Offer a private code |
| `not-in-party` | It is another party's room | Join a normal match |
| `party-too-big` | More of them than a team has seats | Say so, offer a bigger mode |
| `bad-code`, `bad-room`, `bad-teams`, `bad-ask` | What was asked for isn't right | Fix the call; for a typed code, say it is wrong |
| `too-many-rooms` | 500 rooms are open | Try again shortly |
| `rooms-off`, `rooms-hosted-only`, `rooms-stopped` | Rooms aren't on for this game | Turn them on in the studio; host the build on PlayerTwo |
| `offline` | Not reached | Offer solo play |

Source: [rooms' limits](https://playertwo.plus/docs/sdk#rooms-limits).
