# Haku · Music Assistant

A Haku extension for your own [Music Assistant](https://www.music-assistant.io): what plays next, your library, speaker groups and what you listened to.

![The widgets](docs/widgets-dark.png)

- **Up next** (2×1 to 4×1, 2×2, 2×3 to 3×8, 4×2 to 4×8, and 6×3 to 8×8): the songs to come. Tap one to play it, or × to remove it.
- **Library** (2×2 to 2×8, 4×2 to 4×8): one shelf per widget: recents, playlists, albums, radio, recently added or suggestions for you. Tapping plays now, plays next or adds to the queue, as you choose.
- **Speakers** (2×2 to 2×8, 4×2 to 4×8): which speakers play together, and how loud.
- **Play here** (2×1 to 4×1, 2×2, 4×2 to 4×6): moves the music from another room to this one.
- **Listening** (2×2, 4×2, 4×4 to 4×6): the last seven days: hours, a bar per day and your top artists.
- **Music**: a full page with the song, its controls, the queue and your speakers.

![The Music page](docs/music-page-dark.png)

Your speakers also work with Haku's own media widgets, and a display can show its cover page when a speaker starts playing.

Other full pages can show how long you listened this week.

## Set it up

You need Music Assistant 2.11 or newer, and Haku 0.3.0 or newer.

1. In Music Assistant, open **Settings → Users** and add a user for Haku with the ordinary role, not an administrator. If you limit which speakers or music that user may use, Haku has the same limits.
2. Sign in as that user, open **Settings → Profile → Security** and choose **Create new token**.
3. In Studio, install the extension from `satorusaka/haku-music-assistant`, add the integration, and enter Music Assistant's address (port 8095 unless you changed it) and the token.

If Music Assistant runs as a Home Assistant app, open its port 8095 in the app's network settings first.

The extension sends the token only to that address. Never commit one to this repository.

Things to know:

- The token lasts a year. When it runs out, Haku says so: make a new one the same way.
- Anyone at the display can tap the controls. Up next has a **Remove button** setting to hide the ×.
- If Haku also reads the same speakers from Home Assistant, each shows up twice. Pick one of the two for your widgets.
- Speakers can only play together when Music Assistant can sync them. The others are not offered.
- The hours in **Listening** are the number of plays times the usual length of your songs, because Music Assistant counts plays and not minutes. It starts empty and fills as you play.
- **For you** shows what your music services suggest. Without suggestions it picks albums from your library.

### Apple Music and YouTube Music

Both work through Music Assistant and need a paid subscription there. Neither company supports this officially, so a service can stop until Music Assistant catches up.

| | Apple Music | YouTube Music |
| --- | --- | --- |
| Subscription | Apple Music | YouTube Music Premium or YouTube Premium, not Premium Lite |
| Sign in again | After 180 days | When its cookie expires, which can happen at any time |
| Also needs | | The PO Token app beside Music Assistant |
| Quality | AAC 256 kbps | AAC 256 kbps |
| Radio stations | Yes | No |

If one stops playing while the rest of Haku works, sign in to it again in Music Assistant. The token for Haku stays the same. Music Assistant's own pages have the steps for [Apple Music](https://www.music-assistant.io/music-providers/apple-music/) and [YouTube Music](https://www.music-assistant.io/music-providers/youtube-music/).

## Develop

Needs Node 24. `npm install` brings [haku-sdk](https://github.com/satorusaka/Haku/blob/main/docs/sdk/getting-started.md), which has everything else.

| Command | What |
| --- | --- |
| `npm run preview` | The widgets with made-up data, at http://127.0.0.1:5181, following your edits |
| `npm run dev -- --settings settings.json` | The module in Haku's sandbox against your own Music Assistant. Git ignores `settings.json`: `{ "address": "http://192.168.1.20:8095", "token": "…" }` |
| `npm run build` | Rebuilds `release/` and `haku-extension.json` |
| `npm test` | The module in Haku's sandbox against a made-up Music Assistant |
| `npm run verify` | Checks the release matches the source, Haku accepts it and every widget fits. Needs Chrome or Chromium |

| Path | What |
| --- | --- |
| `haku.config.ts` | The extension: its version, widgets, settings and what the module may reach |
| `src/module.ts` | The module Haku runs in its sandbox. It uses `house.ts` (the live connection), `speakers.ts`, `queue.ts`, `rooms.ts` (groups and other rooms), `shelves.ts` (the library), `figures.ts` (listening) and `page.ts` |
| `src/capabilities.ts` | What the module reports to the widgets |
| `src/up-next.ts`, `src/library.ts`, `src/speaker-widgets.ts`, `src/listening.ts`, `src/music-page.ts` | The widgets; `src/parts.ts` holds what they share |
| `src/complications.ts` | The small readings for full pages |
| `release/`, `haku-extension.json` | What Haku installs. Generated: run `npm run build` |

Tested with Music Assistant 2.11.2.

## Release

Bump `version` in `haku.config.ts` (and a widget's own version if it changed), run `npm run build`, `npm test` and `npm run verify`, commit, then publish a GitHub Release whose tag is `v<version>`.

The icon is Music Assistant's logo from [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons) (Apache License 2.0), resized. It belongs to its owner, who has no part in this extension.
