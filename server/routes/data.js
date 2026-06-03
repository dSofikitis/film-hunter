import express from 'express';
import { importCsvText } from '../importer.js';
import { buildCatalogBuffer, importCatalogBuffer } from '../catalog.js';

const router = express.Router();

const rawBody = express.raw({ type: () => true, limit: '25mb' });

function ensureBody(req, res) {
  if (!req.body || !req.body.length) {
    res.status(400).json({ ok: false, error: 'No file received' });
    return false;
  }
  return true;
}

router.post('/import/ratings', rawBody, (req, res) => {
  if (!ensureBody(req, res)) return;
  try {
    res.json({ ok: true, ...importCsvText(req.body.toString('utf8')) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/import/watchlist', rawBody, (req, res) => {
  if (!ensureBody(req, res)) return;
  try {
    res.json({ ok: true, ...importCsvText(req.body.toString('utf8')) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/import/catalog', rawBody, async (req, res) => {
  if (!ensureBody(req, res)) return;
  try {
    res.json({ ok: true, ...(await importCatalogBuffer(req.body)) });
  } catch (err) {
    res.status(400).json({ ok: false, error: `Could not read workbook: ${err.message}` });
  }
});

router.get('/export/catalog', async (_req, res) => {
  try {
    const buf = await buildCatalogBuffer();
    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="film-hunter-catalog-${date}.xlsx"`);
    res.send(Buffer.from(buf));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
