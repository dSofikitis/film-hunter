import express from 'express';
import db from '../db.js';
import { tmdb, HAS_TMDB, IMAGE_BASE } from '../tmdb.js';

const router = express.Router();

const WATCH_REGION = (process.env.WATCH_REGION || 'US').toUpperCase();

const getTmdbId = db.prepare('SELECT tmdb_id, type FROM titles WHERE imdb_id = ?');

function resolveTmdb(req, res) {
  if (!HAS_TMDB) {
    res.json({ enabled: false });
    return null;
  }
  const row = getTmdbId.get(req.params.imdbId);
  if (!row) {
    res.status(404).json({ enabled: true, error: 'Unknown title' });
    return null;
  }
  if (row.tmdb_id == null) {
    res.json({ enabled: true, error: 'Title not linked to TMDB' });
    return null;
  }
  return row;
}

function mapProvider(p) {
  return {
    provider_id: p.provider_id,
    name: p.provider_name,
    logo_path: p.logo_path || null,
    logo_url: p.logo_path ? `${IMAGE_BASE}/w92${p.logo_path}` : null,
  };
}

router.get('/:imdbId/providers', async (req, res) => {
  const row = resolveTmdb(req, res);
  if (!row) return;

  try {
    const { data } = await tmdb.get(`/movie/${row.tmdb_id}/watch/providers`);
    const region = data.results?.[WATCH_REGION] || null;

    if (!region) {
      return res.json({ enabled: true, region: WATCH_REGION, link: null, flatrate: [], rent: [], buy: [] });
    }

    res.json({
      enabled: true,
      region: WATCH_REGION,
      link: region.link || null,
      flatrate: (region.flatrate || []).map(mapProvider),
      rent: (region.rent || []).map(mapProvider),
      buy: (region.buy || []).map(mapProvider),
    });
  } catch (err) {
    res.status(502).json({ enabled: true, error: 'Could not load providers' });
  }
});

router.get('/:imdbId/videos', async (req, res) => {
  const row = resolveTmdb(req, res);
  if (!row) return;

  try {
    const { data } = await tmdb.get(`/movie/${row.tmdb_id}/videos`);
    const videos = data.results || [];

    const youtube = videos.filter((v) => v.site === 'YouTube' && v.key);
    const best =
      youtube.find((v) => v.type === 'Trailer' && v.official) ||
      youtube.find((v) => v.type === 'Trailer') ||
      youtube.find((v) => v.official) ||
      youtube[0] ||
      null;

    if (!best) return res.json({ enabled: true, trailer: null });

    res.json({
      enabled: true,
      trailer: { key: best.key, name: best.name || 'Trailer', site: 'YouTube' },
    });
  } catch (err) {
    res.status(502).json({ enabled: true, error: 'Could not load videos' });
  }
});

export default router;
