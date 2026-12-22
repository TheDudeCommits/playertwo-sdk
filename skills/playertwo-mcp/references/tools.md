# The tools

`tools/list` on the server has each one's full schema and wins if this page is behind. Every tool takes `slug` unless it
says otherwise.

## No key needed

| Tool | For |
| --- | --- |
| `search_games`, `list_games`, `get_game_facts` | Games in the store, and what one is |
| `get_sdk_docs` | A part of the docs, as Markdown |
| `where_to_publish` | What PlayerTwo offers a developer, each fact with its link |
| `get_submission_guide` | Every field of a listing, limits and rules, today |
| `check_game` | A draft: what is missing. Saves nothing |
| `search_game_ui` | Real game screens (HUDs, menus, inventories, maps, phone controls), found by plain words in `query`, or by `screen`, `look`, `genre`, `view`, `device`, `game`, `clear` |
| `get_game_ui` | One of them by `id`: its picture, and how it is built `as` `spec`, `html` or `parts` |

## The game and its page

| Tool | Arguments beside `slug` |
| --- | --- |
| `my_studio` | none, not even `slug` |
| `upload_media` | An https `url`, or base64 up to 3 MB. Answers an address |
| `upload_web_build` | A zip with `index.html` at its top, or one page |
| `submit_game` | `draft`, `publish`, `release`. No `slug`: it makes one |
| `get_game` | |
| `update_game` | `draft`, with only the fields that change |
| `get_records`, `set_records` | `records` (the whole list, up to 8) or `add` (ids of suggestions) |
| `get_web_settings`, `set_web_settings` | `hosts: { script, connect }`, `serviceWorker`, `transferFrom` |

## Builds and tests

| Tool | Arguments beside `slug` |
| --- | --- |
| `list_builds` | |
| `make_build_live` | `key`, `note` |
| `name_build` | `key`, `version` |
| `get_review`, `send_review_again` | `id` of the refused change, for the second |
| `playtest_link` | `on`, `reset` |
| `test_players` | `count` 1 to 8, `build`, `minutes` 5 to 240, `keep` |

## Progress and selling

| Tool | Arguments beside `slug` |
| --- | --- |
| `list_trophies`, `define_trophy` | `trophy: { key, name, how, tier, hidden, art, sign, stat, target, serverOnly }` |
| `list_boards`, `define_board` | `board: { key, name, order, format, min, max, cooldown, trusted, stats, tags, keep, runs, runsBy }` |
| `list_products`, `define_product` | `product: { key, kind, name, about, price, qty, contents, picture, retired, onSaleFrom, onSaleUntil, noneOwned, firstPurchase, studio }` |
| `get_daily_deal`, `set_daily_deal` | `on`, `percent` 10 to 90 |
| `get_donations`, `set_donations` | `on`, `at`, `amounts` (three), `ask`, `thanks`, `picture`, `color` |

## Numbers

| Tool | Arguments beside `slug` |
| --- | --- |
| `get_game_analytics` | `days` 1, 7, 30, 90 or 365; `who` `players` or `team` |
| `get_game_events` | `days`, `limit`, `name`, `by` (a key of its data) |
| `get_game_funnel` | `steps` (2 to 8), `per` `visit` or `player`, `days` |
| `get_game_milestones`, `get_game_demand` | |
| `get_rooms` | |

## Bugs

| Tool | Arguments beside `slug` |
| --- | --- |
| `get_bug_reports` | `state`: `open`, `fixed`, `dismissed`, `all` |
| `get_bug_report` | `id` |
| `close_bug_report` | `id`, `state`, `note` up to 300 characters |
| `message_bug_reporter`, `get_bug_reporter_messages` | `id`, and `body` up to 1,000 |

## News and players

| Tool | Arguments beside `slug` |
| --- | --- |
| `post_update` | `title`, `body` (Markdown), `media`, `at` to post it later |
| `list_updates`, `edit_update`, `pin_update`, `delete_update` | `id` |
| `log_version` | `version`, `day`, `tag`, `changes: [{ kind, title, detail }]` |
| `list_changelog`, `edit_version`, `delete_version` | `id` |
| `schedule_session`, `list_sessions`, `cancel_session` | `at`, `title`, `minutes`, `mode` |
| `list_comments`, `hide_comment`, `lock_comments`, `mark_comments_read` | The post's `id` |
| `get_game_reviews`, `reply_to_review` | `unanswered`, `stars`, `since`, `page` |
| `get_game_topics`, `get_game_topic`, `answer_topic` | |
| `get_game_comments`, `reply_to_comment` | |
| `edit_answer`, `delete_answer` | Your own answers |

## Limits

5 submissions, 100 files, 20 zips of builds and 20 updates a day. 200 changes an hour to trophies and boards. 600 reads
an hour of numbers. 60 answers an hour and 300 a day for a game.
