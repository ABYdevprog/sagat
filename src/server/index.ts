// src/server/index.ts
import { loadEnvFile, isProduction, validateProductionConfig } from './config/env';

// Load .env before importing app/database modules
loadEnvFile();
validateProductionConfig();

import { app } from './app';
import { getDb, initSchema } from './db/connection';
import { seedDatabase, ensureBootstrapAdmin } from './db/seed';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;

// Ensure database schema and configured bootstrap accounts exist
try {
  const db = getDb();
  initSchema(db);

  const shouldSeedDemoData =
    !isProduction() || String(process.env.SEED_DEMO_DATA).toLowerCase() === 'true';

  if (shouldSeedDemoData) {
    const watchCountRow: any = db.prepare('SELECT COUNT(*) as cnt FROM watches').get();
    if (!watchCountRow || Number(watchCountRow.cnt) === 0) {
      console.log('[SERVER] Database is empty. Seeding initial catalog and sample accounts...');
      seedDatabase(db);
    }
  }

  const bootstrap = ensureBootstrapAdmin(db);
  if (bootstrap.created) {
    console.log(`[SERVER] Provisioned primary administrator account: ${bootstrap.email}`);
  }
} catch (err) {
  console.error('[SERVER] Database initialization warning:', err);
}

const server = app.listen(PORT, () => {
  console.log(`[SAGAT] Server running in ${isProduction() ? 'PRODUCTION' : 'DEVELOPMENT'} mode on http://localhost:${PORT}`);
  console.log(`[SAGAT] REST API mounted at http://localhost:${PORT}/api`);
});

export { app, server };
