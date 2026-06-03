# Importing & exporting

## IMDb CSV import

Export **ratings** and **watchlist** CSVs from your IMDb account, then either:

- drop them in `./exported` (or `./data`) and run `npm run import`, or
- use **Settings → Import** in the app (drag-and-drop or file picker).

Files are classified automatically by their column headers, so it doesn't matter which
slot you use. Imports upsert — re-running is safe and preserves existing TMDB enrichment.

## Full catalog (Excel)

- **Export:** Settings → Export → *Export full catalog* downloads a multi-sheet `.xlsx`
  (`Titles`, `Ratings`, `Watchlist`).
- **Import:** drop that workbook into **Settings → Import → Import full catalog** to
  restore everything, including enrichment.

## Other export formats

Settings → Export also offers:

- **JSON** — full normalized dump.
- **ratings.csv / watchlist.csv** — round-trippable with the importer.
- **Letterboxd CSV** — ready for Letterboxd's import (ratings mapped to a 0.5–5 scale).

## Backups

Settings → Backups snapshots the database to `data/backups/`. Restoring swaps the live
database (a safety snapshot is taken first) and requires a server restart.
