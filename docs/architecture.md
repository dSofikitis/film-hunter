# Architecture

## Overview

```
client/ (React + Vite + Tailwind)  ──►  /api  ──►  server/ (Express)  ──►  data/movies.db (SQLite)
                                                        │
                                                        └──►  TMDB API (metadata, posters, discovery)
```

- **Server** (`server/`): Express API over a local SQLite database via the built-in
  `node:sqlite` module. In production it also serves the built client.
- **Client** (`client/`): React SPA. In dev, Vite serves it and proxies `/api`.

## Data model

Three core tables: `titles` (one row per film/show), `ratings`, and `watchlist`.
Feature tables are created on demand: `title_meta` (notes/favorite), `tags`, and a
`titles_fts` FTS5 index kept in sync by triggers.

## Key flows

- **Import** (`importer.js`): parses IMDb CSVs, upserts titles/ratings/watchlist.
- **Enrich** (`enricher.js`): resolves each title via TMDB, fills metadata + `poster_path`.
- **Posters** (`cache.js`): fetched from TMDB once, persisted under `data/artworks/`.
- **Discovery** (`sync.js`): now-playing/upcoming fetched into memory, refreshed daily.
- **Recommendations** (`routes/recommend.js`): aggregated from your 8+ rated titles;
  local watchlist/rating status is applied per request so the feed stays in sync.

## Notes

- Uses `node:sqlite` (built into Node 24+) rather than a native driver — no build step.
- A partial unique index on `titles.tmdb_id` keeps one row per film.
