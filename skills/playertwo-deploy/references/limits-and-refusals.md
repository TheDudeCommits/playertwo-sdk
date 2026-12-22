# Limits and refusals

## Sizes

| What | Limit |
| --- | --- |
| A pushed build | 5 GB, 20,000 files, 512 MB a file |
| A zip from an agent (`upload_web_build`) | 100 MB; unpacked 300 MB and 3,000 files |
| A build from GitHub | 250 MB; unpacked 300 MB and 3,000 files |
| A game that is one `.html` file | 10 MB |
| `room.js` | 1 MB, or a `room/` folder of 10 MB |
| Offline copies | Games up to 2 GB |
| A desktop build | 20 GB, 200,000 files, 30 pushes a day |
| Over 50 MB | Players on phones are told the size before they press Play |

Aim lower than the limits. Under 15 MB before the first playable moment is a good goal on a phone.

## What a push can answer

| Code | It means | Do |
| --- | --- | --- |
| `keys-found` (409) | A secret key in the build. `findings` has the file, the line and the start of the key | Take it out, replace it at its service, push again |
| `keys-checking` (409) | Still being read | Ask again shortly |
| `missing` (409) | Files that never arrived | Run the push again |
| `finished` (409) | Another ask finished it meanwhile | Look at `list_builds` |
| `mismatch` (422) | A file changed while it was being sent | Stop the bundler's watch mode, push again |
| `bad-version` (422) | The version's name | Letters, digits, dots, dashes, plus signs, spaces; starts with a letter or digit |
| 202 with `x-p2-wait` | Being put together | Ask again after that many seconds |
| `reviewing: true` | The automatic check has it | Wait; `get_review` says how it stands |
| 404 | No game by that slug in the key's studio | `my_studio` lists yours |

"The folder has no index.html" comes from the tool before anything is sent: it is the wrong folder.

## The build can't be played

PlayerTwo opens every game once an hour. Three failures running (a 404, a 410 or a server error) take it out of the store's
lists until it answers again, and you are told. A new build is checked within minutes. Look at the entry page first.

## Three calls, without the tool

Your own script can push with your agent key:

1. `POST /api/v1/agent/games/<slug>/web` with `{ entry, files: [{ path, size, sha256, type }], version, note, testers }`.
   It answers `{ build, upload: [{ sha256, method, url, headers }] }`.
2. Send each file in `upload` to its `url`, as it says. The addresses work for 6 hours.
3. `POST /api/v1/agent/games/<slug>/web/<build>/done`.

Docs: [the three calls](https://playertwo.plus/docs/hosting#push-calls), [limits](https://playertwo.plus/docs/hosting#limits).
