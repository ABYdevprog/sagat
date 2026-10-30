// src/server/routes/wishlist.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db/connection';
import { authenticateToken } from '../middleware/auth';
import { formatWatchRow } from './watches';

export const wishlistRouter = Router();

// All wishlist routes require customer authentication
wishlistRouter.use(authenticateToken);

// -----------------------------------------------------------------------------
// GET /api/wishlist
// -----------------------------------------------------------------------------
wishlistRouter.get('/', (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const db = getDb();
  const rows: any[] = db
    .prepare(`
      SELECT
        w.*,
        wi.id as wishlistEntryId,
        wi.watchId as itemWatchId,
        wi.createdAt as addedAt
      FROM wishlist_items wi
      JOIN watches w ON w.id = wi.watchId
      WHERE wi.userId = ?
      ORDER BY wi.createdAt DESC
    `)
    .all(userId);

  const items = rows.map((r) => {
    const watch = formatWatchRow(r);
    return {
      ...watch,
      watchId: r.itemWatchId || watch.id,
      id: watch.id,
      wishlistEntryId: r.wishlistEntryId,
      addedAt: r.addedAt,
    };
  });

  res.status(200).json({
    items,
    count: items.length,
  });
});

// -----------------------------------------------------------------------------
// POST /api/wishlist and POST /api/wishlist/:watchId
// -----------------------------------------------------------------------------
const addWishlistHandler = (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const watchId = req.body?.watchId || req.params?.watchId;
  if (!watchId || typeof watchId !== 'string') {
    res.status(400).json({ error: 'ValidationError', message: 'watchId is required' });
    return;
  }

  const db = getDb();
  const watch = db.prepare('SELECT id FROM watches WHERE id = ? OR referenceNumber = ?').get(watchId, watchId) as any;
  if (!watch) {
    res.status(404).json({ error: 'NotFound', message: `Watch '${watchId}' not found` });
    return;
  }

  const actualWatchId = watch.id;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO wishlist_items (id, userId, watchId, createdAt)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(userId, watchId) DO NOTHING
  `).run(id, userId, actualWatchId);

  res.status(201).json({
    message: 'Watch added to wishlist',
    watchId: actualWatchId,
    inWishlist: true,
  });
};

// -----------------------------------------------------------------------------
// POST /api/wishlist/sync (must be declared before /:watchId)
// -----------------------------------------------------------------------------
wishlistRouter.post('/sync', (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const { watchIds } = req.body || {};
  if (!Array.isArray(watchIds)) {
    res.status(400).json({ error: 'ValidationError', message: 'watchIds must be an array' });
    return;
  }

  const db = getDb();
  let synced = 0;
  const insertStmt = db.prepare(`
    INSERT INTO wishlist_items (id, userId, watchId, createdAt)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(userId, watchId) DO NOTHING
  `);

  for (const wId of watchIds) {
    if (typeof wId === 'string') {
      const watch = db.prepare('SELECT id FROM watches WHERE id = ? OR referenceNumber = ?').get(wId, wId) as any;
      if (watch) {
        insertStmt.run(crypto.randomUUID(), userId, watch.id);
        synced++;
      }
    }
  }

  res.status(200).json({
    syncedCount: synced,
    items: watchIds,
  });
});

wishlistRouter.post('/', addWishlistHandler);
wishlistRouter.post('/:watchId', addWishlistHandler);

// -----------------------------------------------------------------------------
// DELETE /api/wishlist/:watchId
// -----------------------------------------------------------------------------
wishlistRouter.delete('/:watchId', (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const watchId = String(req.params.watchId || '');
  const db = getDb();

  db.prepare(`
    DELETE FROM wishlist_items
    WHERE userId = ? AND (watchId = ? OR watchId IN (SELECT id FROM watches WHERE referenceNumber = ?))
  `).run(userId, watchId, watchId);

  res.status(200).json({
    message: 'Watch removed from wishlist',
    watchId,
    inWishlist: false,
  });
});
