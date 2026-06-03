# Configuration

All configuration is via environment variables in `.env` (copy from `.env.example`).

| Variable | Default | Purpose |
| --- | --- | --- |
| `TMDB_API_KEY` | — | TMDB v3 API key (sent as `?api_key=`) |
| `TMDB_READ_TOKEN` | — | TMDB v4 read access token (sent as `Authorization: Bearer`). Takes precedence if set |
| `WATCH_REGION` | `US` | ISO-3166-1 country code for "where to watch" providers |
| `PORT` | `3001` | Port the API server listens on |

## TMDB authentication

Either credential works — set **one**. The v4 read token is preferred if both are
present. Without any TMDB credential the app still runs from CSV metadata, but posters,
overviews, recommendations, search, providers, and trailers are disabled.

## Notes

- The database lives at `data/movies.db` (gitignored, created on first boot).
- Posters are cached under `data/artworks/` (gitignored).
- Backups are written to `data/backups/`.
