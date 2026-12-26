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
bun install
bun run dev
```

Docs are served at `/docs` and the OpenAPI spec at `/swagger`.

## Deploying

The API can be deployed to Cloudflare Workers (`wrangler deploy`) or Vercel.

## License

MIT. See [LICENSE](LICENSE); the original copyright notice must be kept.
