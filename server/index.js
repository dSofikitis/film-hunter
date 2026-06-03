import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

import db from './db.js';
import { registerCleanup } from './cleanup.js';
import { importAll, findCsvFiles } from './importer.js';
import { startDiscoverSync } from './sync.js';
import { HAS_TMDB, TMDB_AUTH_MODE } from './tmdb.js';

import titlesRouter from './routes/titles.js';
import ratingsRouter from './routes/ratings.js';
import watchlistRouter from './routes/watchlist.js';
import postersRouter from './routes/posters.js';
import discoverRouter from './routes/discover.js';
import dataRouter from './routes/data.js';
import statsRouter from './routes/stats.js';
import recommendRouter from './routes/recommend.js';
import tmdbSearchRouter from './routes/tmdbsearch.js';
import titleExtrasRouter from './routes/titleextras.js';
import libraryRouter from './routes/library.js';
import adminRouter from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const PORT = process.env.PORT || 3001;

registerCleanup();

const titleCount = db.prepare('SELECT COUNT(*) AS c FROM titles').get().c;
if (titleCount === 0 && findCsvFiles().length > 0) {
  console.log('Empty library detected — importing CSVs from /exported (and /data)...');
  try {
    const total = importAll({ log: (m) => console.log(m) });
    console.log(`Imported ${total.titles} title rows, ${total.ratings} ratings, ${total.watchlist} watchlist.`);
  } catch (err) {
    console.error('Auto-import failed (continuing to boot):', err.message);
  }
}

startDiscoverSync({ log: (m) => console.log(m) });

const app = express();
app.use(express.json());

app.use('/api/titles', titlesRouter);
app.use('/api/ratings', ratingsRouter);
app.use('/api/watchlist', watchlistRouter);
app.use('/api/poster', postersRouter);
app.use('/api', discoverRouter);
app.use('/api', dataRouter);
app.use('/api/stats', statsRouter);
app.use('/api', recommendRouter);
app.use('/api', tmdbSearchRouter);
app.use('/api/titles', titleExtrasRouter);
app.use('/api/library', libraryRouter);
app.use('/api', adminRouter);

app.get('/api/status', (_req, res) => {
  res.json({
    titles: db.prepare('SELECT COUNT(*) c FROM titles').get().c,
    ratings: db.prepare('SELECT COUNT(*) c FROM ratings').get().c,
    watchlist: db.prepare('SELECT COUNT(*) c FROM watchlist').get().c,
    enriched: db.prepare('SELECT COUNT(*) c FROM titles WHERE tmdb_id IS NOT NULL').get().c,
    tmdb: HAS_TMDB,
    tmdbAuth: TMDB_AUTH_MODE,
  });
});

const clientDist = path.join(ROOT, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Film Hunter server listening on http://localhost:${PORT}`);
  if (!HAS_TMDB) {
    console.log('No TMDB_API_KEY set: posters, overviews, and New/Upcoming are disabled.');
    console.log('Add a key to .env and run `npm run enrich` to backfill posters + metadata.');
  }
});
