import express from 'express';
import db from '../db.js';
import { search } from '../fts.js';

db.exec(`
  CREATE TABLE IF NOT EXISTS title_meta (
    imdb_id  TEXT PRIMARY KEY,
    notes    TEXT,
    favorite INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tags (
    imdb_id TEXT,
    tag     TEXT,
    UNIQUE(imdb_id, tag)
  );

  CREATE INDEX IF NOT EXISTS idx_tags_tag ON tags(tag);
`);

const router = express.Router();

const getMetaStmt = db.prepare('SELECT notes, favorite FROM title_meta WHERE imdb_id = ?');
const upsertMetaStmt = db.prepare(`
  INSERT INTO title_meta (imdb_id, notes, favorite)
  VALUES (:imdb_id, :notes, :favorite)
  ON CONFLICT(imdb_id) DO UPDATE SET
    notes    = COALESCE(:notes, title_meta.notes),
    favorite = COALESCE(:favorite, title_meta.favorite)
`);
const listTagsStmt = db.prepare('SELECT tag FROM tags WHERE imdb_id = ? ORDER BY tag COLLATE NOCASE');
const addTagStmt = db.prepare(`
  INSERT INTO tags (imdb_id, tag) VALUES (:imdb_id, :tag)
  ON CONFLICT(imdb_id, tag) DO NOTHING
`);
const removeTagStmt = db.prepare('DELETE FROM tags WHERE imdb_id = ? AND tag = ?');
const distinctTagsStmt = db.prepare(
  'SELECT tag, COUNT(*) AS c FROM tags GROUP BY tag ORDER BY c DESC, tag COLLATE NOCASE'
);

function normTag(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 40);
}

router.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const limit = Number(req.query.limit) || 20;
  try {
    res.json({ query: q.trim(), results: search(q, limit) });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/tags', (_req, res) => {
  res.json({ tags: distinctTagsStmt.all() });
});

router.get('/meta/:imdbId', (req, res) => {
  const { imdbId } = req.params;
  const meta = getMetaStmt.get(imdbId);
  const tags = listTagsStmt.all(imdbId).map((r) => r.tag);
  res.json({
    notes: meta?.notes ?? '',
    favorite: meta ? meta.favorite === 1 : false,
    tags,
  });
});

router.put('/meta/:imdbId', (req, res) => {
  const { imdbId } = req.params;
  const body = req.body || {};

  const hasNotes = Object.prototype.hasOwnProperty.call(body, 'notes');
  const hasFavorite = Object.prototype.hasOwnProperty.call(body, 'favorite');
  if (!hasNotes && !hasFavorite) {
    return res.status(400).json({ error: 'Provide notes and/or favorite' });
  }

  const notes = hasNotes ? (body.notes == null ? '' : String(body.notes)) : null;
  const favorite = hasFavorite ? (body.favorite ? 1 : 0) : null;

  try {
    upsertMetaStmt.run({ imdb_id: imdbId, notes, favorite });
    const meta = getMetaStmt.get(imdbId);
    res.json({
      notes: meta?.notes ?? '',
      favorite: meta ? meta.favorite === 1 : false,
    });
  } catch (err) {
    res.status(500).json({ error: 'Could not save metadata' });
  }
});

router.post('/tags/:imdbId', (req, res) => {
  const { imdbId } = req.params;
  const tag = normTag(req.body?.tag);
  if (!tag) return res.status(400).json({ error: 'Tag is required' });

  try {
    addTagStmt.run({ imdb_id: imdbId, tag });
    res.json({ tags: listTagsStmt.all(imdbId).map((r) => r.tag) });
  } catch (err) {
    res.status(500).json({ error: 'Could not add tag' });
  }
});

router.delete('/tags/:imdbId/:tag', (req, res) => {
  const { imdbId, tag } = req.params;
  try {
    removeTagStmt.run(imdbId, tag);
    res.json({ tags: listTagsStmt.all(imdbId).map((r) => r.tag) });
  } catch (err) {
    res.status(500).json({ error: 'Could not remove tag' });
  }
});

export default router;
