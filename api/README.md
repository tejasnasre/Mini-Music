# Mini Music API

The backend API for the Mini Music app. It serves songs, albums, artists, playlists, and lyrics.

## Running Locally

### Using Docker

```sh
bun run docker:up
```

This runs `docker compose up --build` and serves the API at `http://localhost:3000`. Press `Ctrl+C` to stop it.

### Manually

> [!NOTE]
> You need `Bun(1.0.29+)` or `Node.js(v20+)`

```sh
bun install --ignore-scripts
bun run dev
```

Docs are served at `/docs` and the OpenAPI spec at `/swagger`.

## Deploying to Cloudflare

The free Workers plan is enough: 100,000 requests a day and 10 ms of CPU time per request. No card or database is needed.

```sh
bun install --ignore-scripts
bun run test
bunx wrangler login     # once, opens the browser
bun run deploy
```

It prints the live URL, like `https://mini-music-api.<your-subdomain>.workers.dev`. Open `/docs` on it to check that it works, then use it as `EXPO_PUBLIC_API_URL` in the [app](../app/README.md).

Run `bun run deploy` again after every change. The Worker's name and settings are in `wrangler.toml`.

| Command | What it does |
| --- | --- |
| `bunx wrangler dev` | Runs the API locally in the Workers runtime |
| `bunx wrangler tail` | Shows live requests and errors |
| `bunx wrangler rollback` | Goes back to the previous deployment |

> [!NOTE]
> Error 1027 means the daily request limit was reached (it resets at midnight UTC). Error 1102 means a request used too much CPU time.

The API can also run on Vercel or with Docker.

## Credits

Based on [jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api) by Sumit Kolhe. It's unofficial and for educational use only; see the [disclaimer](../README.md#disclaimer).

## License

MIT. See [LICENSE](LICENSE); the original copyright notice must be kept.
