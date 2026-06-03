# Troubleshooting

**No posters / overviews, "no TMDB key" in the header**
Add `TMDB_API_KEY` (or `TMDB_READ_TOKEN`) to `.env`, restart, then run `npm run enrich`
(or Settings → Repair library).

**Some titles still have no poster after enriching**
Not everything resolves on TMDB (TV episodes, music videos, etc.). Check Settings →
Health for exact gaps; Repair library only touches titles missing data and is resumable.

**New Releases / Upcoming / For You are empty**
These need a TMDB key. On first boot they may briefly show "Loading…" while the initial
sync runs.

**`node:sqlite` errors on startup**
Use Node.js 24+. The app relies on the built-in SQLite module available there.

**Server changes aren't reflected**
The API server doesn't hot-reload. Restart it (`npm run dev`) after editing `server/`.
The client hot-reloads on its own.

**Restoring a backup didn't take effect**
Restore stages the database and requires a server restart to load it. A safety snapshot
of the previous database is saved first.

**Reset everything**
Stop the app and delete `data/movies.db` (and `data/artworks/`). On next boot the schema
is recreated and CSVs in `./exported` are re-imported.
