// src/server/routes/admin.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb, runTransaction } from '../db/connection';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { formatWatchRow } from './watches';
import { formatOrderRecord } from './orders';
import { recomputeWatchRating } from './reviews';
import { EMAIL_REGEX, isValidPassword, formatUserResponse } from './auth';
import { saveBase64WatchImage } from '../services/uploads';

export const adminRouter = Router();

// Protect ALL admin routes with token authentication and admin RBAC check
adminRouter.use(authenticateToken);
adminRouter.use(requireAdmin);

// =============================================================================
// 1. Watch Catalog & Inventory Management
// =============================================================================

// GET /api/admin/watches
adminRouter.get('/watches', (req: Request, res: Response): void => {
  const db = getDb();
  const { page: qPage, limit: qLimit, search, brand, lowStock } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  if (String(lowStock) === 'true' || lowStock === '1') {
    conditions.push('stockCount <= 3');
  }

  if (brand && typeof brand === 'string') {
    conditions.push('LOWER(brand) = LOWER(?)');
    params.push(brand);
  }

  if (search && typeof search === 'string' && search.trim().length > 0) {
    const s = `%${search.trim().toLowerCase()}%`;
    conditions.push('(LOWER(brand) LIKE ? OR LOWER(modelName) LIKE ? OR LOWER(referenceNumber) LIKE ?)');
    params.push(s, s, s);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const page = Math.max(1, parseInt(String(qPage || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(String(qLimit || '20'), 10) || 20));
  const offset = (page - 1) * limit;

  const countRow: any = db.prepare(`SELECT COUNT(*) as cnt FROM watches ${whereClause}`).get(...params);
  const total = countRow ? Number(countRow.cnt) : 0;

  const rows: any[] = db
    .prepare(`SELECT * FROM watches ${whereClause} ORDER BY createdAt DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const watches = rows.map(formatWatchRow);

  res.status(200).json({
    items: watches,
    watches,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// POST /api/admin/watches
adminRouter.post('/watches', (req: Request, res: Response): void => {
  const body = req.body || {};

  const {
    brand,
    modelName,
    model,
    referenceNumber,
    category = 'DAILY',
    gender = 'UNISEX',
    movement = 'AUTOMATIC',
    caliber = 'Standard',
    powerReserve = '42 hours',
    caseMaterial = 'Stainless Steel',
    caseDiameter: rawDia,
    caseDiameterMm,
    caseThickness: rawThick = 11.5,
    lugWidth: rawLug = 20,
    lugToLug,
    waterResistanceATM: rawWR = 5,
    waterResistanceMeters: rawWRMeters,
    dialColor = 'Black',
    crystalType = 'SAPPHIRE',
    caseback = 'Solid',
    bezelType = 'Fixed',
    strapMaterial = 'LEATHER',
    strapColor = 'Black',
    claspType = 'Buckle',
    functions = [],
    warrantyYears = 2,
    countryOfOrigin = 'Switzerland',
    priceTMT: rawPrice,
    originalPriceTMT,
    stockCount: rawStock,
    stock,
    isFeatured = false,
    descriptionEn = '',
    descriptionTk = '',
    descriptionRu = '',
    thumbnailUrl = '',
    imageUrls = [],
  } = body;

  const resolvedModel = modelName || model;
  const resolvedRef = referenceNumber || `REF-${Date.now()}`;
  const caseDiameter = Number(rawDia ?? caseDiameterMm);
  const caseThickness = Number(rawThick);
  const lugWidth = Number(rawLug);
  const waterResistanceATM = Number(rawWR);
  const waterResistanceMeters = Number(rawWRMeters ?? waterResistanceATM * 10);
  const priceTMT = Number(rawPrice);
  const stockCount = Number(rawStock ?? stock ?? 0);

  // Validation
  const validMovements = ['AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR'];
  if (!validMovements.includes(String(movement).toUpperCase())) {
    res.status(400).json({
      error: 'ValidationError',
      message: `Invalid movement type '${movement}'. Must be one of: ${validMovements.join(', ')}`,
    });
    return;
  }

  if (isNaN(caseDiameter) || caseDiameter <= 0 || caseDiameter > 100) {
    res.status(400).json({
      error: 'ValidationError',
      message: `Case diameter must be between 1 and 100 mm. Received: ${caseDiameter}`,
    });
    return;
  }

  if (isNaN(caseThickness) || caseThickness <= 0) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Case thickness must be a positive number',
    });
    return;
  }

  if (isNaN(waterResistanceATM) || waterResistanceATM < 0) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Water resistance ATM must be >= 0',
    });
    return;
  }

  if (isNaN(priceTMT) || priceTMT < 0 || priceTMT > 100000000) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Price in TMT must be between 0 and 100,000,000 TMT',
    });
    return;
  }

  if (isNaN(stockCount) || stockCount < 0) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Stock count must be >= 0',
    });
    return;
  }

  if (!brand || !resolvedModel) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Brand and modelName are required',
    });
    return;
  }

  const db = getDb();
  const id = crypto.randomUUID();

  try {
    db.prepare(`
      INSERT INTO watches (
        id, brand, modelName, referenceNumber, category, gender, movement, caliber,
        powerReserve, caseMaterial, caseDiameter, caseThickness, lugWidth, lugToLug,
        waterResistanceATM, waterResistanceMeters, dialColor, crystalType, caseback,
        bezelType, strapMaterial, strapColor, claspType, functions, warrantyYears,
        countryOfOrigin, priceTMT, originalPriceTMT, stockCount, isFeatured,
        descriptionEn, descriptionTk, descriptionRu, thumbnailUrl, imageUrls
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?
      )
    `).run(
      id,
      brand,
      resolvedModel,
      resolvedRef,
      category.toUpperCase(),
      gender.toUpperCase(),
      movement.toUpperCase(),
      caliber,
      powerReserve,
      caseMaterial,
      caseDiameter,
      caseThickness,
      lugWidth,
      lugToLug ? Number(lugToLug) : null,
      waterResistanceATM,
      waterResistanceMeters,
      dialColor,
      crystalType.toUpperCase(),
      caseback,
      bezelType,
      strapMaterial.toUpperCase(),
      strapColor,
      claspType,
      JSON.stringify(Array.isArray(functions) ? functions : []),
      Number(warrantyYears) || 2,
      countryOfOrigin,
      priceTMT,
      originalPriceTMT ? Number(originalPriceTMT) : null,
      stockCount,
      isFeatured ? 1 : 0,
      descriptionEn,
      descriptionTk,
      descriptionRu,
      thumbnailUrl || (Array.isArray(imageUrls) && imageUrls[0]) || '',
      JSON.stringify(Array.isArray(imageUrls) && imageUrls.length > 0 ? imageUrls : [thumbnailUrl])
    );

    const created = db.prepare('SELECT * FROM watches WHERE id = ?').get(id);
    res.status(201).json(formatWatchRow(created));
  } catch (err: any) {
    if (String(err?.message || '').includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: 'Conflict', message: 'A watch with this referenceNumber already exists' });
    } else {
      res.status(400).json({ error: 'DatabaseError', message: err.message });
    }
  }
});

// PUT /api/admin/watches/:id
adminRouter.put('/watches/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const existing: any = db
    .prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?')
    .get(id, id);

  if (!existing) {
    res.status(404).json({ error: 'NotFound', message: `Watch '${id}' not found` });
    return;
  }

  const b = req.body || {};

  const brand = b.brand ?? existing.brand;
  const modelName = b.modelName ?? b.model ?? existing.modelName;
  const referenceNumber = b.referenceNumber ?? existing.referenceNumber;
  const category = (b.category ?? existing.category).toUpperCase();
  const gender = (b.gender ?? existing.gender).toUpperCase();
  const movement = (b.movement ?? existing.movement).toUpperCase();
  const caliber = b.caliber ?? existing.caliber;
  const powerReserve = b.powerReserve ?? existing.powerReserve;
  const caseMaterial = b.caseMaterial ?? existing.caseMaterial;
  const caseDiameter = b.caseDiameter !== undefined ? Number(b.caseDiameter) : existing.caseDiameter;
  const caseThickness = b.caseThickness !== undefined ? Number(b.caseThickness) : existing.caseThickness;
  const lugWidth = b.lugWidth !== undefined ? Number(b.lugWidth) : existing.lugWidth;
  const lugToLug = b.lugToLug !== undefined ? Number(b.lugToLug) : existing.lugToLug;
  const waterResistanceATM =
    b.waterResistanceATM !== undefined ? Number(b.waterResistanceATM) : existing.waterResistanceATM;
  const waterResistanceMeters =
    b.waterResistanceMeters !== undefined ? Number(b.waterResistanceMeters) : existing.waterResistanceMeters;
  const dialColor = b.dialColor ?? existing.dialColor;
  const crystalType = (b.crystalType ?? existing.crystalType).toUpperCase();
  const caseback = b.caseback ?? existing.caseback;
  const bezelType = b.bezelType ?? existing.bezelType;
  const strapMaterial = (b.strapMaterial ?? existing.strapMaterial).toUpperCase();
  const strapColor = b.strapColor ?? existing.strapColor;
  const claspType = b.claspType ?? existing.claspType;
  const functions = b.functions ? JSON.stringify(b.functions) : existing.functions;
  const warrantyYears = b.warrantyYears !== undefined ? Number(b.warrantyYears) : existing.warrantyYears;
  const countryOfOrigin = b.countryOfOrigin ?? existing.countryOfOrigin;
  const priceTMT = b.priceTMT !== undefined ? Number(b.priceTMT) : existing.priceTMT;
  const originalPriceTMT =
    b.originalPriceTMT !== undefined ? Number(b.originalPriceTMT) : existing.originalPriceTMT;
  const stockCount =
    b.stockCount !== undefined
      ? Number(b.stockCount)
      : b.stock !== undefined
        ? Number(b.stock)
        : existing.stockCount;
  const isFeatured = b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : existing.isFeatured;
  const descriptionEn = b.descriptionEn ?? existing.descriptionEn;
  const descriptionTk = b.descriptionTk ?? existing.descriptionTk;
  const descriptionRu = b.descriptionRu ?? existing.descriptionRu;
  const thumbnailUrl = b.thumbnailUrl ?? existing.thumbnailUrl;
  const imageUrls = b.imageUrls ? JSON.stringify(b.imageUrls) : existing.imageUrls;

  db.prepare(`
    UPDATE watches SET
      brand = ?, modelName = ?, referenceNumber = ?, category = ?, gender = ?, movement = ?,
      caliber = ?, powerReserve = ?, caseMaterial = ?, caseDiameter = ?, caseThickness = ?,
      lugWidth = ?, lugToLug = ?, waterResistanceATM = ?, waterResistanceMeters = ?,
      dialColor = ?, crystalType = ?, caseback = ?, bezelType = ?, strapMaterial = ?,
      strapColor = ?, claspType = ?, functions = ?, warrantyYears = ?, countryOfOrigin = ?,
      priceTMT = ?, originalPriceTMT = ?, stockCount = ?, isFeatured = ?,
      descriptionEn = ?, descriptionTk = ?, descriptionRu = ?, thumbnailUrl = ?, imageUrls = ?,
      updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    brand,
    modelName,
    referenceNumber,
    category,
    gender,
    movement,
    caliber,
    powerReserve,
    caseMaterial,
    caseDiameter,
    caseThickness,
    lugWidth,
    lugToLug,
    waterResistanceATM,
    waterResistanceMeters,
    dialColor,
    crystalType,
    caseback,
    bezelType,
    strapMaterial,
    strapColor,
    claspType,
    functions,
    warrantyYears,
    countryOfOrigin,
    priceTMT,
    originalPriceTMT,
    stockCount,
    isFeatured,
    descriptionEn,
    descriptionTk,
    descriptionRu,
    thumbnailUrl,
    imageUrls,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM watches WHERE id = ?').get(existing.id);
  res.status(200).json(formatWatchRow(updated));
});

// PATCH /api/admin/watches/:id/inventory
adminRouter.patch('/watches/:id/inventory', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const { stock, stockCount, priceTMT } = req.body || {};
  const db = getDb();

  const existing: any = db.prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?').get(id, id);
  if (!existing) {
    res.status(404).json({ error: 'NotFound', message: 'Watch not found' });
    return;
  }

  const updatedStock = stockCount !== undefined ? Number(stockCount) : stock !== undefined ? Number(stock) : existing.stockCount;
  const updatedPrice = priceTMT !== undefined ? Number(priceTMT) : existing.priceTMT;

  db.prepare(`
    UPDATE watches SET
      stockCount = ?,
      priceTMT = ?,
      updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(updatedStock, updatedPrice, existing.id);

  res.status(200).json({
    id: existing.id,
    stock: updatedStock,
    stockCount: updatedStock,
    priceTMT: updatedPrice,
    updatedAt: new Date().toISOString(),
  });
});

// DELETE /api/admin/watches/:id
adminRouter.delete('/watches/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const existing: any = db.prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?').get(id, id);
  if (!existing) {
    res.status(404).json({ error: 'NotFound', message: 'Watch not found' });
    return;
  }

  db.prepare('DELETE FROM watches WHERE id = ?').run(existing.id);

  res.status(200).json({
    message: 'Watch successfully deleted',
    id: existing.id,
  });
});

// =============================================================================
// 2. Admin Order Management
// =============================================================================

// GET /api/admin/orders
adminRouter.get('/orders', (req: Request, res: Response): void => {
  const db = getDb();
  const { status, search, page: qPage, limit: qLimit } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  if (status && typeof status === 'string') {
    conditions.push('UPPER(status) = UPPER(?)');
    params.push(status);
  }

  if (search && typeof search === 'string' && search.trim().length > 0) {
    const s = `%${search.trim().toLowerCase()}%`;
    conditions.push('(LOWER(orderNumber) LIKE ? OR LOWER(customerName) LIKE ? OR LOWER(customerPhone) LIKE ? OR LOWER(customerEmail) LIKE ?)');
    params.push(s, s, s, s);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const page = Math.max(1, parseInt(String(qPage || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(String(qLimit || '20'), 10) || 20));
  const offset = (page - 1) * limit;

  const countRow: any = db.prepare(`SELECT COUNT(*) as cnt FROM orders ${whereClause}`).get(...params);
  const total = countRow ? Number(countRow.cnt) : 0;

  const orderRows: any[] = db
    .prepare(`SELECT * FROM orders ${whereClause} ORDER BY createdAt DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const orders = orderRows.map((o) => {
    const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(o.id);
    return formatOrderRecord(o, items);
  });

  res.status(200).json({
    items: orders,
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/admin/orders/:id
adminRouter.get('/orders/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const orderRow: any = db.prepare('SELECT * FROM orders WHERE id = ? OR orderNumber = ?').get(id, id);
  if (!orderRow) {
    res.status(404).json({ error: 'NotFound', message: 'Order not found' });
    return;
  }

  const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
  res.status(200).json(formatOrderRecord(orderRow, items));
});

// PATCH /api/admin/orders/:id and PATCH /api/admin/orders/:id/status
const updateOrderStatusHandler = (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const { status, trackingNumber, notes } = req.body || {};

  const validStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  if (status && !validStatuses.includes(String(status).toUpperCase())) {
    res.status(400).json({
      error: 'ValidationError',
      message: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}`,
    });
    return;
  }

  const db = getDb();
  const orderRow: any = db.prepare('SELECT * FROM orders WHERE id = ? OR orderNumber = ?').get(id, id);
  if (!orderRow) {
    res.status(404).json({ error: 'NotFound', message: 'Order not found' });
    return;
  }

  const newStatus = status ? String(status).toUpperCase() : orderRow.status;
  const previousStatus = orderRow.status;

  // Execute status update with atomic restock if cancelled
  runTransaction(() => {
    if (newStatus === 'CANCELLED' && previousStatus !== 'CANCELLED') {
      // Order cancelled: restore inventory for all line items
      const items: any[] = db.prepare('SELECT watchId, quantity FROM order_items WHERE orderId = ?').all(orderRow.id);
      for (const item of items) {
        db.prepare('UPDATE watches SET stockCount = stockCount + ? WHERE id = ?').run(
          Number(item.quantity) || 1,
          item.watchId
        );
      }
    }

    const updatedNotes = notes !== undefined ? notes : orderRow.notes;

    db.prepare(`
      UPDATE orders SET
        status = ?,
        notes = ?,
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(newStatus, updatedNotes, orderRow.id);
  }, db);

  const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
  const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);

  res.status(200).json({
    ...formatOrderRecord(updatedOrder, items),
    previousStatus,
    currentStatus: newStatus,
    inventoryRestored: newStatus === 'CANCELLED' && previousStatus !== 'CANCELLED',
    trackingNumber: trackingNumber || null,
  });
};

adminRouter.patch('/orders/:id/status', updateOrderStatusHandler);
adminRouter.patch('/orders/:id', updateOrderStatusHandler);

// =============================================================================
// 3. Admin Review Moderation
// =============================================================================

// GET /api/admin/reviews
adminRouter.get('/reviews', (req: Request, res: Response): void => {
  const db = getDb();
  const { watchId, rating, page: qPage, limit: qLimit } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  if (watchId && typeof watchId === 'string') {
    conditions.push('(r.watchId = ? OR r.watchId IN (SELECT id FROM watches WHERE referenceNumber = ?))');
    params.push(watchId, watchId);
  }

  if (rating !== undefined && rating !== '') {
    conditions.push('r.rating = ?');
    params.push(Number(rating));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const page = Math.max(1, parseInt(String(qPage || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(String(qLimit || '20'), 10) || 20));
  const offset = (page - 1) * limit;

  const countRow: any = db.prepare(`SELECT COUNT(*) as cnt FROM reviews r ${whereClause}`).get(...params);
  const total = countRow ? Number(countRow.cnt) : 0;

  const rows: any[] = db
    .prepare(`
      SELECT r.*, w.modelName, w.brand, u.email as userEmail
      FROM reviews r
      JOIN watches w ON w.id = r.watchId
      LEFT JOIN users u ON u.id = r.userId
      ${whereClause}
      ORDER BY r.createdAt DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset);

  const reviews = rows.map((r) => ({
    id: r.id,
    watchId: r.watchId,
    watchModel: r.modelName,
    userId: r.userId,
    userName: r.userName,
    userEmail: r.userEmail || '',
    rating: Number(r.rating) || 5,
    comment: r.comment,
    title: r.comment?.includes(': ') ? r.comment.split(': ')[0] : '',
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  res.status(200).json({
    items: reviews,
    reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// DELETE /api/admin/reviews/:id
adminRouter.delete('/reviews/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const review: any = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!review) {
    res.status(404).json({ error: 'NotFound', message: 'Review not found' });
    return;
  }

  const result = runTransaction(() => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    const updatedRating = recomputeWatchRating(review.watchId, db);

    return {
      message: 'Review deleted and watch rating recomputed',
      reviewId: id,
      watchId: review.watchId,
      newAverageRating: updatedRating.averageRating,
      newReviewCount: updatedRating.reviewCount,
    };
  }, db);

  res.status(200).json(result);
});

// =============================================================================
// 4. Admin Sales & Store Analytics
// =============================================================================

const getAnalyticsHandler = (_req: Request, res: Response): void => {
  const db = getDb();

  // 1. Total revenue in TMT from non-cancelled orders
  const revRow: any = db
    .prepare("SELECT COALESCE(SUM(totalTMT), 0) as totalRevenue FROM orders WHERE status != 'CANCELLED'")
    .get();
  const totalRevenueTMT = Math.round(Number(revRow?.totalRevenue || 0) * 100) / 100;

  // 2. Total orders count
  const countRow: any = db.prepare('SELECT COUNT(id) as totalOrders FROM orders').get();
  const totalOrders = Number(countRow?.totalOrders || 0);

  // 3. Average order value in TMT
  const validOrdersCountRow: any = db
    .prepare("SELECT COUNT(id) as cnt FROM orders WHERE status != 'CANCELLED'")
    .get();
  const validOrdersCount = Number(validOrdersCountRow?.cnt || 0);
  const averageOrderValueTMT =
    validOrdersCount > 0 ? Math.round((totalRevenueTMT / validOrdersCount) * 100) / 100 : 0;

  // 4. Status breakdown
  const statusRows: any[] = db
    .prepare('SELECT status, COUNT(id) as cnt FROM orders GROUP BY status')
    .all();

  const statusBreakdown: Record<string, number> = {
    PENDING: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  for (const sr of statusRows) {
    const rawSt = String(sr.status).toUpperCase();
    const lowSt = String(sr.status).toLowerCase();
    const c = Number(sr.cnt) || 0;
    statusBreakdown[rawSt] = c;
    statusBreakdown[lowSt] = c;
  }

  // 5. Low-stock inventory alerts (stockCount <= 3)
  const lowStockRows: any[] = db
    .prepare('SELECT * FROM watches WHERE stockCount <= 3 ORDER BY stockCount ASC')
    .all();

  const lowStockAlerts = lowStockRows.map(formatWatchRow);

  // 6. Top-selling watches ranked by units sold from non-cancelled orders
  const topRows: any[] = db
    .prepare(`
      SELECT
        w.id as watchId,
        w.brand,
        w.modelName,
        w.referenceNumber,
        w.thumbnailUrl,
        COALESCE(SUM(oi.quantity), 0) as unitsSold,
        COALESCE(SUM(oi.subtotalTMT), 0) as revenueTMT
      FROM order_items oi
      JOIN orders o ON o.id = oi.orderId
      JOIN watches w ON w.id = oi.watchId
      WHERE o.status != 'CANCELLED'
      GROUP BY w.id, w.brand, w.modelName, w.referenceNumber
      ORDER BY unitsSold DESC, revenueTMT DESC
      LIMIT 5
    `)
    .all();

  const topSellers = topRows.map((tr) => ({
    watchId: tr.watchId,
    id: tr.watchId,
    brand: tr.brand,
    modelName: tr.modelName,
    referenceNumber: tr.referenceNumber,
    thumbnailUrl: tr.thumbnailUrl,
    unitsSold: Number(tr.unitsSold) || 0,
    revenueTMT: Number(tr.revenueTMT) || 0,
  }));

  res.status(200).json({
    totalRevenueTMT,
    totalRevenueTmt: totalRevenueTMT,
    totalOrders,
    totalOrdersCount: totalOrders,
    averageOrderValueTMT,
    averageOrderValueTmt: averageOrderValueTMT,
    currency: 'TMT',
    statusBreakdown,
    ordersByStatus: statusBreakdown,
    lowStockAlerts,
    lowStockCount: lowStockAlerts.length,
    topSellers,
    topSellingWatches: topSellers,
  });
};

adminRouter.get('/analytics', getAnalyticsHandler);
adminRouter.get('/analytics/summary', getAnalyticsHandler);

// =============================================================================
// 5. Admin Staff & User Management
// =============================================================================

// GET /api/admin/users
adminRouter.get('/users', (req: Request, res: Response): void => {
  const db = getDb();
  const { role, search } = req.query;

  const conditions: string[] = ['1=1'];
  const params: any[] = [];

  if (role && typeof role === 'string' && role.trim()) {
    conditions.push('UPPER(role) = UPPER(?)');
    params.push(role.trim());
  }

  if (search && typeof search === 'string' && search.trim()) {
    const s = `%${search.trim().toLowerCase()}%`;
    conditions.push('(LOWER(email) LIKE ? OR LOWER(fullName) LIKE ? OR LOWER(COALESCE(phone, \'\')) LIKE ?)');
    params.push(s, s, s);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const rows: any[] = db
    .prepare(`SELECT * FROM users ${whereClause} ORDER BY CASE WHEN UPPER(role) = 'ADMIN' THEN 0 ELSE 1 END, createdAt DESC`)
    .all(...params);

  const users = rows.map(formatUserResponse);
  res.status(200).json({
    items: users,
    users,
    total: users.length,
  });
});

// POST /api/admin/users
adminRouter.post('/users', (req: Request, res: Response): void => {
  const { email, password, fullName, name, phone, role = 'ADMIN' } = req.body || {};

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const resolvedName = (typeof fullName === 'string' ? fullName : typeof name === 'string' ? name : '').trim();
  const normalizedRole = String(role || 'ADMIN').toUpperCase() === 'CUSTOMER' ? 'CUSTOMER' : 'ADMIN';

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'A valid email address is required',
    });
    return;
  }

  if (!isValidPassword(password)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numeric characters',
    });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(cleanEmail);
  if (existing) {
    res.status(409).json({
      error: 'Conflict',
      message: 'An account with this email already exists',
    });
    return;
  }

  const userId = crypto.randomUUID();
  const passwordHash = bcrypt.hashSync(password, 10);
  const cleanPhone = typeof phone === 'string' && phone.trim() ? phone.trim() : null;

  db.prepare(`
    INSERT INTO users (id, email, passwordHash, fullName, phone, role)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    cleanEmail,
    passwordHash,
    resolvedName || cleanEmail.split('@')[0],
    cleanPhone,
    normalizedRole
  );

  const createdRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.status(201).json(formatUserResponse(createdRow));
});

// PATCH /api/admin/users/:id/role
adminRouter.patch('/users/:id/role', (req: Request, res: Response): void => {
  const targetId = String(req.params.id || '');
  const { role } = req.body || {};
  const nextRole = String(role || '').toUpperCase();

  if (nextRole !== 'ADMIN' && nextRole !== 'CUSTOMER') {
    res.status(400).json({
      error: 'ValidationError',
      message: "Role must be either 'ADMIN' or 'CUSTOMER'",
    });
    return;
  }

  const db = getDb();
  const targetUser: any = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!targetUser) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  if (req.user?.id === targetUser.id && nextRole !== 'ADMIN') {
    res.status(400).json({
      error: 'SelfDemotionForbidden',
      message: 'You cannot remove your own administrative privileges',
    });
    return;
  }

  if (String(targetUser.role).toUpperCase() === 'ADMIN' && nextRole !== 'ADMIN') {
    const adminCountRow: any = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE UPPER(role) = 'ADMIN'")
      .get();
    if (Number(adminCountRow?.cnt || 0) <= 1) {
      res.status(400).json({
        error: 'LastAdminProtected',
        message: 'Cannot demote the last remaining administrator account',
      });
      return;
    }
  }

  db.prepare('UPDATE users SET role = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(
    nextRole,
    targetUser.id
  );

  const updatedRow = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUser.id);
  res.status(200).json(formatUserResponse(updatedRow));
});

// PATCH /api/admin/users/:id/password
adminRouter.patch('/users/:id/password', (req: Request, res: Response): void => {
  const targetId = String(req.params.id || '');
  const { password, newPassword } = req.body || {};
  const resolvedPassword = newPassword ?? password;

  if (!isValidPassword(resolvedPassword)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numeric characters',
    });
    return;
  }

  const db = getDb();
  const targetUser: any = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
  if (!targetUser) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  const passwordHash = bcrypt.hashSync(resolvedPassword, 10);
  db.prepare('UPDATE users SET passwordHash = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(
    passwordHash,
    targetUser.id
  );

  res.status(200).json({ message: 'User password reset successfully', id: targetUser.id });
});

// DELETE /api/admin/users/:id
adminRouter.delete('/users/:id', (req: Request, res: Response): void => {
  const targetId = String(req.params.id || '');
  const db = getDb();

  const targetUser: any = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!targetUser) {
    res.status(404).json({ error: 'NotFound', message: 'User not found' });
    return;
  }

  if (req.user?.id === targetUser.id) {
    res.status(400).json({
      error: 'SelfDeletionForbidden',
      message: 'You cannot delete your own active administrator account',
    });
    return;
  }

  if (String(targetUser.role).toUpperCase() === 'ADMIN') {
    const adminCountRow: any = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE UPPER(role) = 'ADMIN'")
      .get();
    if (Number(adminCountRow?.cnt || 0) <= 1) {
      res.status(400).json({
        error: 'LastAdminProtected',
        message: 'Cannot delete the last remaining administrator account',
      });
      return;
    }
  }

  runTransaction(() => {
    const reviewedWatches: any[] = db
      .prepare('SELECT DISTINCT watchId FROM reviews WHERE userId = ?')
      .all(targetUser.id);

    db.prepare('DELETE FROM users WHERE id = ?').run(targetUser.id);

    for (const rw of reviewedWatches) {
      recomputeWatchRating(rw.watchId, db);
    }
  }, db);

  res.status(200).json({
    message: 'User account deleted successfully',
    id: targetUser.id,
  });
});

// =============================================================================
// 6. Direct Watch Image Upload
// =============================================================================

// POST /api/admin/uploads
adminRouter.post('/uploads', (req: Request, res: Response): void => {
  try {
    const payload = req.body?.dataBase64 || req.body?.image || req.body?.data;
    const saved = saveBase64WatchImage(payload);
    res.status(201).json(saved);
  } catch (err: any) {
    const status = err.status || 400;
    res.status(status).json({
      error: err.code || 'UploadError',
      message: err.message || 'Failed to upload watch image',
    });
  }
});
