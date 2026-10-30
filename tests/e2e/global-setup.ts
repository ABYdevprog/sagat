import type { Server } from 'node:http';
import { app } from '../../src/server/app';
import { getDb, initSchema } from '../../src/server/db/connection';
import { seedDatabase } from '../../src/server/db/seed';

let server: Server | null = null;

export async function setup() {
  const PORT = 5000;

  try {
    const res = await fetch(`http://localhost:${PORT}/api/health`).catch(() => null);
    if (res && res.ok) {
      return;
    }
  } catch {
    // Not listening yet
  }

  const db = getDb();
  initSchema(db);
  seedDatabase(db);

  await new Promise<void>((resolve, reject) => {
    try {
      server = app.listen(PORT, () => {
        resolve();
      });
      server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          // Port is in use, server already active
          server = null;
          resolve();
        } else {
          reject(err);
        }
      });
    } catch {
      resolve();
    }
  });
}

export async function teardown() {
  if (server) {
    await new Promise<void>((resolve) => {
      server!.close(() => {
        resolve();
      });
    });
    server = null;
  }
}
