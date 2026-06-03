import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import db, { DB_DIR, DB_PATH } from './db.js';

export const BACKUP_DIR = path.join(DB_DIR, 'backups');

export const MAX_BACKUPS = 15;

fs.mkdirSync(BACKUP_DIR, { recursive: true });

const BACKUP_RE = /^[A-Za-z0-9._-]+\.db$/;

function stamp() {
  return new Date().toISOString().replace(/[:T]/g, '').replace(/\..+$/, '').replace(/-/g, '').replace(/(\d{8})(\d{6})/, '$1-$2');
}

export function resolveBackup(name) {
  if (typeof name !== 'string' || !BACKUP_RE.test(name)) {
    throw new Error('Invalid backup name');
  }
  const abs = path.join(BACKUP_DIR, name);
  if (path.dirname(abs) !== BACKUP_DIR) throw new Error('Invalid backup name');
  return abs;
}

function sqlQuote(p) {
  return `'${String(p).replace(/'/g, "''")}'`;
}

export function createBackup({ prefix = 'backup-' } = {}) {
  const name = `${prefix}${stamp()}.db`;
  const dest = resolveBackup(name);

  db.exec(`VACUUM INTO ${sqlQuote(dest)}`);
  pruneBackups();
  return describe(name);
}

function describe(name) {
  const abs = resolveBackup(name);
  const st = fs.statSync(abs);
  return {
    name,
    size: st.size,
    mtime: st.mtime.toISOString(),
    titles: countTitles(abs),
  };
}

function countTitles(abs) {
  let conn;
  try {
    conn = new DatabaseSync(abs, { readOnly: true });
    return conn.prepare('SELECT COUNT(*) AS c FROM titles').get().c;
  } catch {
    return null;
  } finally {
    try { conn?.close(); } catch {}
  }
}

export function listBackups() {
  let names;
  try {
    names = fs.readdirSync(BACKUP_DIR).filter((n) => BACKUP_RE.test(n));
  } catch {
    return [];
  }
  return names
    .map((name) => {
      try {
        return describe(name);
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.mtime.localeCompare(a.mtime));
}

export function pruneBackups() {
  const all = listBackups();
  for (const old of all.slice(MAX_BACKUPS)) {
    try {
      fs.rmSync(resolveBackup(old.name), { force: true });
    } catch {

    }
  }
}

export function restoreBackup(name) {
  const src = resolveBackup(name);
  if (!fs.existsSync(src)) throw new Error('Backup not found');

  const safety = createBackup({ prefix: 'pre-restore-' });

  const tmp = `${DB_PATH}.restore-tmp`;
  fs.copyFileSync(src, tmp);
  fs.renameSync(tmp, DB_PATH);

  for (const ext of ['-wal', '-shm']) {
    try { fs.rmSync(`${DB_PATH}${ext}`, { force: true }); } catch {}
  }

  return { restored: name, safety, restartRequired: true };
}
