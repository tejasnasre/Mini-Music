# Mini Music

A music app for Android and iOS, built with React Native and Expo, with its own small API. It's a learning project.

> [!IMPORTANT]
> This project is for **educational purposes only** and isn't for commercial use. It uses an **unofficial** JioSaavn API and isn't affiliated with JioSaavn. Please read the [disclaimer](#disclaimer) before using it.

## Screenshots

| Home | Search | Player |
| :---: | :---: | :---: |
| <img src="screenshots/home.jpg" width="250" alt="Home screen with languages, recent songs, top artists and trending music" /> | <img src="screenshots/search.jpg" width="250" alt="Search results with tabs for songs, albums, artists and playlists" /> | <img src="screenshots/player.jpg" width="250" alt="Music player showing the cover and playback controls" /> |

| Artist | Playlist | Settings |
| :---: | :---: | :---: |
| <img src="screenshots/artist.jpg" width="250" alt="Artist page with popular songs" /> | <img src="screenshots/playlist.jpg" width="250" alt="Playlist page with its songs" /> | <img src="screenshots/settings.jpg" width="250" alt="Settings for playback and downloads" /> |

## Features

- Charts and new releases in the languages you choose
- Search for songs, albums, artists and playlists
- Lyrics that follow the song
- A queue that can add similar songs when it runs low
- Favorites, your own playlists and recently played songs
- Offline listening

## Project structure

| Folder | What it is |
| --- | --- |
| [`app/`](app) | The mobile app: Expo, Expo Router, Uniwind, HeroUI Native and Zustand |
| [`api/`](api) | The API: Hono and TypeScript, for Cloudflare Workers, Docker or Bun |

## Getting started

You need [Bun](https://bun.sh/), [Node.js](https://nodejs.org/) (LTS), and Android Studio or Xcode to build the app.

### 1. Run the API

```bash
cd api
bun install --ignore-scripts
bun run dev
```

It runs at `http://localhost:3000`, with docs at `/docs`. `--ignore-scripts` skips the API's git hooks, which don't work from inside this repo.

### 2. Run the app

Create `app/.env` with the address of your API:

```bash
# On a phone, use your computer's Wi-Fi address. In the Android emulator, use http://10.0.2.2:3000
EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000
```

Then build and open the app:

```bash
cd app
bun install
bun run android   # or: bun run ios
```

Expo Go doesn't work, because the player and storage use native code. After the first build, `bun start` is enough unless a native package or `app.json` changes. If Android asks to let the app find nearby devices, press **Allow** so it can reach the API on your computer.

### 3. Deploy the API

The API works on Cloudflare's free plan. See the steps in [`api/README.md`](api/README.md#deploying-to-cloudflare).

### 4. Build the APK

The APK is built with Expo (EAS). See the steps in [`app/README.md`](app/README.md#building-the-apk).

## Older version

This [demo video](https://drive.google.com/file/d/10OKeSHLMlXPyfaHLYxBGllhsxfGG7vdy/view?usp=sharing) shows the app before it was rebuilt.

## Credits and inspiration

This project wouldn't exist without these. Thank you!

- **[jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api)** by [Sumit Kolhe](https://github.com/sumitkolhe): the code in `api/` is based on this project. It's used under the MIT License, and the original notice is kept in [`api/LICENSE`](api/LICENSE).
- **[Hayasaka](https://github.com/himanshu8443/hayasaka)** by [himanshu8443](https://github.com/himanshu8443): the web music app that inspired this mobile app.
- **[LRCLIB](https://lrclib.net)**: the free lyrics database the app uses.

## Disclaimer

- **Educational use only.** This project was made to learn how to build a mobile app and an API. It isn't a commercial product, and it isn't meant for commercial use.
- **Not official.** It isn't affiliated with, endorsed by or sponsored by JioSaavn, LRCLIB or any music label or artist. The JioSaavn API used here is unofficial and can stop working at any time.
- **No music is distributed here.** This repository contains no songs, and the API doesn't store or host any. Audio and images load from JioSaavn's servers. Songs saved for offline listening stay on the user's own device.
- **Rights belong to their owners.** All songs, lyrics, cover art, photos, names and trademarks, including those in the screenshots, belong to their respective owners.
- **Your responsibility.** If you use this code, you are responsible for following the law and the terms of the services it connects to. Please support artists by using official music services.

### Copyright and takedown requests

If you own the rights to something here and want it removed, please get in touch and we'll take it down:

- [Open an issue](https://github.com/tejasnasre/mini-music-app/issues/new) (issues are public, so leave out private contact details)
- Send a direct message to [@tejasnasre on X](https://x.com/tejasnasre)

Please say what the content is, where it appears, and that you own the rights or act for the owner.
