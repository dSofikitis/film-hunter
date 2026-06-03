import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import db from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const SOURCE_DIRS = ['exported', 'data'];

function normalizeType(raw) {
  if (!raw) return null;
  const words = raw.trim().split(/\s+/);
  return words
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

function toInt(v) {
  if (v == null || v === '') return null;
  const n = parseInt(String(v).replace(/[^0-9-]/g, ''), 10);
  return Number.isNaN(n) ? null : n;
}

function toFloat(v) {
  if (v == null || v === '') return null;
  const n = parseFloat(v);
  return Number.isNaN(n) ? null : n;
}

function blankToNull(v) {
  if (v == null) return null;
  const t = String(v).trim();
  return t === '' ? null : t;
}

const upsertTitle = db.prepare(`
  INSERT INTO titles
    (imdb_id, title, original_title, year, type, genre, runtime, directors, imdb_rating, num_votes, release_date)
  VALUES
    (:imdb_id, :title, :original_title, :year, :type, :genre, :runtime, :directors, :imdb_rating, :num_votes, :release_date)
  ON CONFLICT(imdb_id) DO UPDATE SET
    title          = excluded.title,
    original_title = excluded.original_title,
    year           = excluded.year,
    type           = excluded.type,
    genre          = excluded.genre,
    runtime        = excluded.runtime,
    directors      = excluded.directors,
    imdb_rating    = excluded.imdb_rating,
    num_votes      = excluded.num_votes,
    release_date   = excluded.release_date
`);

const upsertRating = db.prepare(`
  INSERT INTO ratings (imdb_id, user_rating, rated_at)
  VALUES (:imdb_id, :user_rating, :rated_at)
  ON CONFLICT(imdb_id) DO UPDATE SET
    user_rating = excluded.user_rating,
    rated_at    = excluded.rated_at
`);

const upsertWatch = db.prepare(`
  INSERT INTO watchlist (imdb_id, added_at)
  VALUES (:imdb_id, :added_at)
  ON CONFLICT(imdb_id) DO UPDATE SET
    added_at = excluded.added_at
`);

function isWatchlistFile(columns) {
  return columns.includes('Created') || columns.includes('Position');
}

function importTitleRow(row) {
  const imdb_id = blankToNull(row['Const']);
  if (!imdb_id) return false;
  upsertTitle.run({
    imdb_id,
    title: blankToNull(row['Title']) ?? imdb_id,
    original_title: blankToNull(row['Original Title']),
    year: toInt(row['Year']),
    type: normalizeType(row['Title Type']),
    genre: blankToNull(row['Genres']),
    runtime: toInt(row['Runtime (mins)']),
    directors: blankToNull(row['Directors']),
    imdb_rating: toFloat(row['IMDb Rating']),
    num_votes: toInt(row['Num Votes']),
    release_date: blankToNull(row['Release Date']),
  });
  return true;
}

function importRecords(records) {
  const counts = { titles: 0, ratings: 0, watchlist: 0 };
  if (records.length === 0) return { ...counts, kind: 'empty' };

  const columns = Object.keys(records[0]);
  const watchlistFile = isWatchlistFile(columns);

  db.exec('BEGIN');
  try {
    for (const row of records) {
      const imdb_id = blankToNull(row['Const']);
      if (!imdb_id) continue;

      if (importTitleRow(row)) counts.titles++;

      if (watchlistFile) {
        upsertWatch.run({
          imdb_id,
          added_at: blankToNull(row['Created']) ?? blankToNull(row['Modified']),
        });
        counts.watchlist++;
      } else {
        const userRating = toInt(row['Your Rating']);
        if (userRating != null && userRating >= 1 && userRating <= 10) {
          upsertRating.run({
            imdb_id,
            user_rating: userRating,
            rated_at: blankToNull(row['Date Rated']),
          });
          counts.ratings++;
        }
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { ...counts, kind: watchlistFile ? 'watchlist' : 'ratings' };
}

export function importCsvText(text) {
  const records = parse(text, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
    trim: true,
  });
  return importRecords(records);
}

function importFile(filePath) {
  return importCsvText(fs.readFileSync(filePath, 'utf8'));
}

export function findCsvFiles() {
  const found = [];
  for (const dir of SOURCE_DIRS) {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs)) {
      if (name.toLowerCase().endsWith('.csv')) found.push(path.join(abs, name));
    }
  }
  return found;
}

export function importAll({ log = () => {} } = {}) {
  const files = findCsvFiles();
  const total = { titles: 0, ratings: 0, watchlist: 0, files: 0 };
  for (const file of files) {
    const c = importFile(file);
    total.files++;
    total.titles += c.titles;
    total.ratings += c.ratings;
    total.watchlist += c.watchlist;
    log(`  ${path.basename(file)} -> ${c.kind}: ${c.titles} titles, ${c.ratings} ratings, ${c.watchlist} watchlist`);
  }
  return total;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const files = findCsvFiles();
  if (files.length === 0) {
    console.error('No CSV files found in /exported or /data. Drop your IMDb exports there first.');
    process.exit(1);
  }
  console.log(`Importing ${files.length} CSV file(s)...`);
  const total = importAll({ log: (m) => console.log(m) });
  console.log(
    `Done. ${total.titles} title rows, ${total.ratings} ratings, ${total.watchlist} watchlist entries across ${total.files} file(s).`
  );
}
