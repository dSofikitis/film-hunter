import ExcelJS from 'exceljs';
import db from './db.js';

const TITLE_COLUMNS = [
  { header: 'IMDb ID', key: 'imdb_id', width: 12 },
  { header: 'Title', key: 'title', width: 36 },
  { header: 'Original Title', key: 'original_title', width: 30 },
  { header: 'Year', key: 'year', width: 8 },
  { header: 'Type', key: 'type', width: 14 },
  { header: 'Genre', key: 'genre', width: 28 },
  { header: 'Runtime (min)', key: 'runtime', width: 12 },
  { header: 'Overview', key: 'overview', width: 60 },
  { header: 'Directors', key: 'directors', width: 26 },
  { header: 'IMDb Rating', key: 'imdb_rating', width: 11 },
  { header: 'Num Votes', key: 'num_votes', width: 11 },
  { header: 'Release Date', key: 'release_date', width: 13 },
  { header: 'TMDB ID', key: 'tmdb_id', width: 10 },
  { header: 'TMDB Rating', key: 'tmdb_rating', width: 11 },
  { header: 'Poster Path', key: 'poster_path', width: 24 },
];

const RATING_COLUMNS = [
  { header: 'IMDb ID', key: 'imdb_id', width: 12 },
  { header: 'Title', key: 'title', width: 36 },
  { header: 'Year', key: 'year', width: 8 },
  { header: 'Your Rating', key: 'user_rating', width: 11 },
  { header: 'Rated At', key: 'rated_at', width: 13 },
];

const WATCH_COLUMNS = [
  { header: 'IMDb ID', key: 'imdb_id', width: 12 },
  { header: 'Title', key: 'title', width: 36 },
  { header: 'Year', key: 'year', width: 8 },
  { header: 'Added At', key: 'added_at', width: 13 },
];

function styleSheet(ws) {
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
}

export async function buildCatalogBuffer() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Film Hunter';
  wb.created = new Date();

  const titles = wb.addWorksheet('Titles');
  titles.columns = TITLE_COLUMNS;
  titles.addRows(
    db
      .prepare(
        `SELECT imdb_id, title, original_title, year, type, genre, runtime, overview,
                directors, imdb_rating, num_votes, release_date, tmdb_id, tmdb_rating, poster_path
         FROM titles ORDER BY title COLLATE NOCASE`
      )
      .all()
  );

  const ratings = wb.addWorksheet('Ratings');
  ratings.columns = RATING_COLUMNS;
  ratings.addRows(
    db
      .prepare(
        `SELECT r.imdb_id, t.title, t.year, r.user_rating, r.rated_at
         FROM ratings r JOIN titles t ON t.imdb_id = r.imdb_id
         ORDER BY r.rated_at DESC`
      )
      .all()
  );

  const watch = wb.addWorksheet('Watchlist');
  watch.columns = WATCH_COLUMNS;
  watch.addRows(
    db
      .prepare(
        `SELECT w.imdb_id, t.title, t.year, w.added_at
         FROM watchlist w JOIN titles t ON t.imdb_id = w.imdb_id
         ORDER BY w.added_at DESC`
      )
      .all()
  );

  [titles, ratings, watch].forEach(styleSheet);
  return wb.xlsx.writeBuffer();
}

function cellVal(v) {
  if (v == null) return null;
  if (typeof v === 'object') {
    if ('text' in v) return v.text;
    if ('result' in v) return v.result;
    if ('hyperlink' in v) return v.text ?? v.hyperlink;
    return String(v);
  }
  return v;
}

const toInt = (v) => {
  if (v == null || v === '') return null;
  const n = parseInt(String(v).replace(/[^0-9-]/g, ''), 10);
  return Number.isNaN(n) ? null : n;
};
const toFloat = (v) => {
  if (v == null || v === '') return null;
  const n = parseFloat(v);
  return Number.isNaN(n) ? null : n;
};
const toStr = (v) => {
  if (v == null) return null;
  const t = String(v).trim();
  return t === '' ? null : t;
};

function sheetToObjects(ws) {
  if (!ws) return [];
  const headers = [];
  ws.getRow(1).eachCell((cell, col) => {
    headers[col] = String(cellVal(cell.value) ?? '').trim();
  });
  const rows = [];
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj = {};
    row.eachCell((cell, col) => {
      const h = headers[col];
      if (h) obj[h] = cellVal(cell.value);
    });
    if (Object.keys(obj).length) rows.push(obj);
  });
  return rows;
}

function findSheet(wb, name) {
  return wb.worksheets.find((ws) => ws.name.trim().toLowerCase() === name.toLowerCase()) || null;
}

const upsertFullTitle = db.prepare(`
  INSERT INTO titles
    (imdb_id, title, original_title, year, type, genre, runtime, overview, directors,
     imdb_rating, num_votes, release_date, tmdb_id, tmdb_rating, poster_path)
  VALUES
    (:imdb_id, :title, :original_title, :year, :type, :genre, :runtime, :overview, :directors,
     :imdb_rating, :num_votes, :release_date, :tmdb_id, :tmdb_rating, :poster_path)
  ON CONFLICT(imdb_id) DO UPDATE SET
    title=excluded.title, original_title=excluded.original_title, year=excluded.year,
    type=excluded.type, genre=excluded.genre, runtime=excluded.runtime,
    overview=COALESCE(excluded.overview, titles.overview), directors=excluded.directors,
    imdb_rating=excluded.imdb_rating, num_votes=excluded.num_votes, release_date=excluded.release_date,
    tmdb_id=COALESCE(excluded.tmdb_id, titles.tmdb_id),
    tmdb_rating=COALESCE(excluded.tmdb_rating, titles.tmdb_rating),
    poster_path=COALESCE(excluded.poster_path, titles.poster_path)
`);

const upsertRating = db.prepare(`
  INSERT INTO ratings (imdb_id, user_rating, rated_at) VALUES (:imdb_id, :user_rating, :rated_at)
  ON CONFLICT(imdb_id) DO UPDATE SET user_rating=excluded.user_rating, rated_at=excluded.rated_at
`);

const upsertWatch = db.prepare(`
  INSERT INTO watchlist (imdb_id, added_at) VALUES (:imdb_id, :added_at)
  ON CONFLICT(imdb_id) DO UPDATE SET added_at=excluded.added_at
`);

const titleExists = db.prepare('SELECT 1 FROM titles WHERE imdb_id = ?');

export async function importCatalogBuffer(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const counts = { titles: 0, ratings: 0, watchlist: 0 };

  db.exec('BEGIN');
  try {

    for (const r of sheetToObjects(findSheet(wb, 'Titles'))) {
      const imdb_id = toStr(r['IMDb ID']);
      if (!imdb_id) continue;
      upsertFullTitle.run({
        imdb_id,
        title: toStr(r['Title']) ?? imdb_id,
        original_title: toStr(r['Original Title']),
        year: toInt(r['Year']),
        type: toStr(r['Type']),
        genre: toStr(r['Genre']),
        runtime: toInt(r['Runtime (min)']),
        overview: toStr(r['Overview']),
        directors: toStr(r['Directors']),
        imdb_rating: toFloat(r['IMDb Rating']),
        num_votes: toInt(r['Num Votes']),
        release_date: toStr(r['Release Date']),
        tmdb_id: toInt(r['TMDB ID']),
        tmdb_rating: toFloat(r['TMDB Rating']),
        poster_path: toStr(r['Poster Path']),
      });
      counts.titles++;
    }

    for (const r of sheetToObjects(findSheet(wb, 'Ratings'))) {
      const imdb_id = toStr(r['IMDb ID']);
      const rating = toInt(r['Your Rating']);

      if (!imdb_id || rating == null || rating < 1 || rating > 10 || !titleExists.get(imdb_id)) continue;
      upsertRating.run({ imdb_id, user_rating: rating, rated_at: toStr(r['Rated At']) });
      counts.ratings++;
    }

    for (const r of sheetToObjects(findSheet(wb, 'Watchlist'))) {
      const imdb_id = toStr(r['IMDb ID']);
      if (!imdb_id || !titleExists.get(imdb_id)) continue;
      upsertWatch.run({ imdb_id, added_at: toStr(r['Added At']) });
      counts.watchlist++;
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return counts;
}
