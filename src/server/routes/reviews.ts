// src/server/routes/reviews.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { getDb, runTransaction } from '../db/connection';
import { authenticateToken } from '../middleware/auth';

export const reviewsRouter = Router();

/**
 * Recomputes average rating (rounded to 1 decimal place) and review count for a watch.
 */
export function recomputeWatchRating(watchId: string, db: any) {
  const aggregate: any = db
    .prepare('SELECT COUNT(id) as count, AVG(rating) as avgRating FROM reviews WHERE watchId = ?')
    .get(watchId);

  const count = aggregate ? Number(aggregate.count) || 0 : 0;
  const rawAvg = aggregate && aggregate.avgRating !== null ? Number(aggregate.avgRating) : 0;
  const averageRating = count > 0 ? Math.round(rawAvg * 10) / 10 : 0.0;

  db.prepare(`
    UPDATE watches
    SET averageRating = ?,
        reviewCount = ?,
        updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(averageRating, count, watchId);

  return { averageRating, reviewCount: count };
}

// -----------------------------------------------------------------------------
// POST /api/reviews
// -----------------------------------------------------------------------------
reviewsRouter.post('/', authenticateToken, (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const { watchId, rating: rawRating, title, comment } = req.body || {};

  if (!watchId || typeof watchId !== 'string') {
    res.status(400).json({ error: 'ValidationError', message: 'watchId is required' });
    return;
  }

  const rating = Number(rawRating);
  if (isNaN(rating) || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Rating must be an integer between 1 and 5',
    });
    return;
  }

  const db = getDb();
  const watch: any = db
    .prepare('SELECT id, modelName FROM watches WHERE id = ? OR referenceNumber = ?')
    .get(watchId, watchId);

  if (!watch) {
    res.status(404).json({ error: 'NotFound', message: `Watch '${watchId}' not found` });
    return;
  }

  const targetWatchId = watch.id;

  // Check duplicate review
  const existingReview = db
    .prepare('SELECT id FROM reviews WHERE userId = ? AND watchId = ?')
    .get(userId, targetWatchId);

  if (existingReview) {
    res.status(409).json({
      error: 'Conflict',
      message: 'You have already submitted a review for this watch',
    });
    return;
  }

  const reviewId = crypto.randomUUID();
  const userName = req.user?.fullName || req.user?.name || req.user?.email?.split('@')[0] || 'Customer';
  const fullComment = [title, comment].filter(Boolean).join(': ') || 'Customer review';

  const result = runTransaction(() => {
    db.prepare(`
      INSERT INTO reviews (id, watchId, userId, userName, rating, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(reviewId, targetWatchId, userId, userName, rating, fullComment);

    const updatedRating = recomputeWatchRating(targetWatchId, db);

    return {
      id: reviewId,
      watchId: targetWatchId,
      userId,
      userName,
      rating,
      comment: fullComment,
      title: title || '',
      createdAt: new Date().toISOString(),
      watchUpdatedRating: updatedRating,
    };
  }, db);

  res.status(201).json(result);
});

// -----------------------------------------------------------------------------
// GET /api/reviews and GET /api/reviews/watch/:watchId
// -----------------------------------------------------------------------------
const getReviewsHandler = (req: Request, res: Response): void => {
  const rawWatchId = req.query.watchId || req.params.watchId;
  const watchId = typeof rawWatchId === 'string' ? rawWatchId.trim() : '';
  const db = getDb();

  let rows: any[] = [];
  if (watchId) {
    rows = db
      .prepare(`
        SELECT r.*, w.modelName, w.brand
        FROM reviews r
        JOIN watches w ON w.id = r.watchId
        WHERE r.watchId = ? OR r.watchId IN (SELECT id FROM watches WHERE referenceNumber = ?)
        ORDER BY r.createdAt DESC
      `)
      .all(watchId, watchId);
  } else {
    rows = db
      .prepare(`
        SELECT r.*, w.modelName, w.brand
        FROM reviews r
        JOIN watches w ON w.id = r.watchId
        ORDER BY r.createdAt DESC
        LIMIT 50
      `)
      .all();
  }

  const items = rows.map((r) => ({
    id: r.id,
    watchId: r.watchId,
    userId: r.userId,
    userName: r.userName,
    rating: Number(r.rating) || 5,
    comment: r.comment,
    title: r.comment?.includes(': ') ? r.comment.split(': ')[0] : '',
    brand: r.brand,
    modelName: r.modelName,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  res.status(200).json({
    items,
    reviews: items,
    count: items.length,
    total: items.length,
  });
};

reviewsRouter.get('/', getReviewsHandler);
reviewsRouter.get('/watch/:watchId', getReviewsHandler);
