import db from './db.js';

let registered = false;

function closeDb() {
  try {
    db.close();
  } catch {

  }
}

export function registerCleanup() {
  if (registered) return;
  registered = true;

  process.on('exit', closeDb);

  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(sig, () => {
      closeDb();
      process.exit(0);
    });
  }

  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err);
    closeDb();
    process.exit(1);
  });
}
