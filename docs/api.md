# API reference

All endpoints are local JSON under `/api` (served on `PORT`, default `3001`).
`imdb_id` looks like `tt1234567`.

## Library

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/status` | Counts + TMDB auth mode |
| GET | `/api/titles` | All titles with rating/watchlist flags |
| GET | `/api/titles/:imdbId` | One title |
| GET | `/api/titles/meta/facets` | Distinct types / genres / decades |
| GET | `/api/ratings` | Rated titles |
| PUT | `/api/ratings` | Rate `{ imdb_id \| tmdb_id, rating }` (removes from watchlist) |
| DELETE | `/api/ratings/:imdbId` | Clear a rating |
| GET | `/api/watchlist` | Watchlist titles |
| PUT | `/api/watchlist` | Add `{ imdb_id \| tmdb_id }` |
| DELETE | `/api/watchlist/:imdbId` | Remove from watchlist |
| GET | `/api/poster/:imdbId` | Cached poster image |
| GET | `/api/library/search?q=` | Full-text search |
| GET/PUT | `/api/library/meta/:imdbId` | Notes + favorite |
| GET | `/api/library/tags` | Distinct tags |
| POST/DELETE | `/api/library/tags/:imdbId[/:tag]` | Add / remove a tag |

## Discovery (requires TMDB)

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/new`, `/api/upcoming` | Now-playing / upcoming feeds |
| GET | `/api/tmdb/recommendations` | "For You" recommendations |
| GET | `/api/tmdb/search?q=` | Search TMDB |
| GET | `/api/titles/:imdbId/providers` | Streaming providers |
| GET | `/api/titles/:imdbId/videos` | Trailer |

## Stats

`GET /api/stats/{summary,genres,decades,directors,controversial,timeline,years/:year}`

## Data & admin

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/import/{ratings,watchlist,catalog}` | Upload CSV / xlsx (raw body) |
| GET | `/api/export/catalog` | Multi-sheet xlsx |
| GET | `/api/export/{json,ratings.csv,watchlist.csv,letterboxd.csv}` | Other formats |
| GET/POST | `/api/backups` | List / create backups |
| POST | `/api/backups/:name/restore` | Restore (needs restart) |
| GET | `/api/health` | Library health report |
| GET/POST | `/api/enrich/{status,run}` | Re-enrichment task |
