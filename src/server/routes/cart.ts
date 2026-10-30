// src/server/routes/cart.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db/connection';
import { optionalAuth } from '../middleware/auth';
import { calculateCartTotals } from '../../shared/constants';

export const cartRouter = Router();

cartRouter.use(optionalAuth);

/**
 * Resolves or creates an active cart for the authenticated user or guest session.
 */
export function getOrCreateCart(req: Request): { cartId: string; userId?: string; guestSessionId?: string } {
  const db = getDb();
  const userId = req.user?.id;

  if (userId) {
    const existing: any = db.prepare('SELECT id FROM carts WHERE userId = ?').get(userId);
    if (existing) {
      return { cartId: existing.id, userId };
    }
    const cartId = crypto.randomUUID();
    db.prepare('INSERT INTO carts (id, userId) VALUES (?, ?)').run(cartId, userId);
    return { cartId, userId };
  }

  // Guest Session identification
  const headerSession =
    req.headers['x-cart-session-id'] ||
    req.headers['x-guest-session-id'] ||
    req.headers['x-guest-id'] ||
    req.body?.sessionId ||
    req.query?.sessionId;

  const guestSessionId = typeof headerSession === 'string' && headerSession.trim().length > 0
    ? headerSession.trim()
    : 'guest_' + (req.ip || 'local').replace(/[^a-zA-Z0-9]/g, '_');

  const existingGuest: any = db.prepare('SELECT id FROM carts WHERE guestSessionId = ?').get(guestSessionId);
  if (existingGuest) {
    return { cartId: existingGuest.id, guestSessionId };
  }

  const cartId = crypto.randomUUID();
  db.prepare('INSERT INTO carts (id, guestSessionId) VALUES (?, ?)').run(cartId, guestSessionId);
  return { cartId, guestSessionId };
}

/**
 * Builds the complete populated cart object with calculated TMT totals.
 */
export function getCartPayload(cartId: string) {
  const db = getDb();

  const rows: any[] = db
    .prepare(`
      SELECT
        ci.id as itemId,
        ci.cartId,
        ci.watchId,
        ci.quantity,
        ci.createdAt,
        w.brand,
        w.modelName,
        w.referenceNumber,
        w.priceTMT,
        w.stockCount,
        w.thumbnailUrl,
        w.imageUrls
      FROM cart_items ci
      JOIN watches w ON w.id = ci.watchId
      WHERE ci.cartId = ?
      ORDER BY ci.createdAt ASC
    `)
    .all(cartId);

  const items = rows.map((r) => {
    const unitPriceTMT = Number(r.priceTMT) || 0;
    const quantity = Math.max(1, Number(r.quantity) || 1);
    const itemTotalTMT = Math.round(unitPriceTMT * quantity * 100) / 100;
    const stockCount = Number(r.stockCount) || 0;

    return {
      id: r.itemId,
      cartId: r.cartId,
      watchId: r.watchId,
      quantity,
      brand: r.brand,
      modelName: r.modelName,
      model: r.modelName,
      referenceNumber: r.referenceNumber,
      sku: r.referenceNumber,
      unitPriceTMT,
      priceTMT: unitPriceTMT,
      itemTotalTMT,
      availableStock: stockCount,
      stockCount,
      thumbnailUrl: r.thumbnailUrl,
      mainImage: r.thumbnailUrl,
      isStockAvailable: stockCount >= quantity,
    };
  });

  const totals = calculateCartTotals(
    items.map((i) => ({ priceTMT: i.unitPriceTMT, quantity: i.quantity }))
  );

  return {
    id: cartId,
    items,
    itemCount: totals.itemCount,
    subtotalTMT: totals.subtotalTMT,
    shippingFeeTMT: totals.shippingFeeTMT,
    totalTMT: totals.grandTotalTMT,
    grandTotalTMT: totals.grandTotalTMT,
    freeShippingEligible: totals.freeShippingEligible,
    currency: 'TMT',
  };
}

// -----------------------------------------------------------------------------
// GET /api/cart
// -----------------------------------------------------------------------------
cartRouter.get('/', (req: Request, res: Response): void => {
  const { cartId } = getOrCreateCart(req);
  const cart = getCartPayload(cartId);
  res.status(200).json(cart);
});

// -----------------------------------------------------------------------------
// POST /api/cart and POST /api/cart/items
// -----------------------------------------------------------------------------
const addItemHandler = (req: Request, res: Response): void => {
  const { cartId } = getOrCreateCart(req);
  const { watchId, quantity: rawQty } = req.body || {};

  if (!watchId || typeof watchId !== 'string') {
    res.status(400).json({ error: 'ValidationError', message: 'watchId is required' });
    return;
  }

  const quantity = Number(rawQty);
  if (isNaN(quantity) || quantity <= 0 || !Number.isInteger(quantity)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Quantity must be a positive integer',
    });
    return;
  }

  const db = getDb();
  const watch: any = db
    .prepare('SELECT id, brand, modelName, stockCount, priceTMT FROM watches WHERE id = ? OR referenceNumber = ?')
    .get(watchId, watchId);

  if (!watch) {
    res.status(404).json({ error: 'NotFound', message: `Watch '${watchId}' not found` });
    return;
  }

  const availableStock = Number(watch.stockCount) || 0;
  if (availableStock <= 0) {
    res.status(400).json({
      error: 'InsufficientStock',
      message: `Watch '${watch.modelName}' is currently out of stock`,
    });
    return;
  }

  // Check existing quantity in cart
  const existingItem: any = db
    .prepare('SELECT id, quantity FROM cart_items WHERE cartId = ? AND watchId = ?')
    .get(cartId, watch.id);

  const currentCartQty = existingItem ? Number(existingItem.quantity) : 0;
  const newTotalQty = currentCartQty + quantity;

  if (newTotalQty > availableStock) {
    res.status(400).json({
      error: 'InsufficientStock',
      message: `Cannot add ${quantity} units; only ${availableStock} units in stock (${currentCartQty} already in cart)`,
      availableStock,
      requested: quantity,
    });
    return;
  }

  if (existingItem) {
    db.prepare('UPDATE cart_items SET quantity = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(
      newTotalQty,
      existingItem.id
    );
  } else {
    db.prepare(`
      INSERT INTO cart_items (id, cartId, watchId, quantity)
      VALUES (?, ?, ?, ?)
    `).run(crypto.randomUUID(), cartId, watch.id, quantity);
  }

  const cart = getCartPayload(cartId);
  res.status(200).json(cart);
};

cartRouter.post('/', addItemHandler);
cartRouter.post('/items', addItemHandler);

// -----------------------------------------------------------------------------
// PUT /api/cart/:targetId and PATCH /api/cart/items/:targetId
// -----------------------------------------------------------------------------
const updateItemHandler = (req: Request, res: Response): void => {
  const { cartId } = getOrCreateCart(req);
  const targetId = String(req.params.itemId || req.params.watchId || '');
  const { quantity: rawQty } = req.body || {};

  const quantity = Number(rawQty);
  if (isNaN(quantity) || !Number.isInteger(quantity)) {
    res.status(400).json({
      error: 'ValidationError',
      message: 'Quantity must be an integer',
    });
    return;
  }

  const db = getDb();
  const item: any = db
    .prepare(`
      SELECT ci.*, w.stockCount, w.modelName
      FROM cart_items ci
      JOIN watches w ON w.id = ci.watchId
      WHERE ci.cartId = ? AND (ci.id = ? OR ci.watchId = ? OR ci.watchId IN (SELECT id FROM watches WHERE referenceNumber = ?))
    `)
    .get(cartId, targetId, targetId, targetId);

  if (!item) {
    res.status(404).json({ error: 'NotFound', message: 'Item not found in cart' });
    return;
  }

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(item.id);
  } else {
    const availableStock = Number(item.stockCount) || 0;
    if (quantity > availableStock) {
      res.status(400).json({
        error: 'InsufficientStock',
        message: `Cannot set quantity to ${quantity}; only ${availableStock} units in stock`,
        availableStock,
        requested: quantity,
      });
      return;
    }
    db.prepare('UPDATE cart_items SET quantity = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(
      quantity,
      item.id
    );
  }

  const cart = getCartPayload(cartId);
  res.status(200).json(cart);
};

cartRouter.put('/:watchId', updateItemHandler);
cartRouter.patch('/items/:itemId', updateItemHandler);
cartRouter.patch('/:watchId', updateItemHandler);

// -----------------------------------------------------------------------------
// DELETE /api/cart/:targetId and DELETE /api/cart/items/:itemId
// -----------------------------------------------------------------------------
const deleteItemHandler = (req: Request, res: Response): void => {
  const { cartId } = getOrCreateCart(req);
  const targetId = String(req.params.itemId || req.params.watchId || '');
  const db = getDb();

  db.prepare(`
    DELETE FROM cart_items
    WHERE cartId = ? AND (id = ? OR watchId = ? OR watchId IN (SELECT id FROM watches WHERE referenceNumber = ?))
  `).run(cartId, targetId, targetId, targetId);

  const cart = getCartPayload(cartId);
  res.status(200).json(cart);
};

cartRouter.delete('/items/:itemId', deleteItemHandler);
cartRouter.delete('/:watchId', deleteItemHandler);

// -----------------------------------------------------------------------------
// DELETE /api/cart (Clear Cart)
// -----------------------------------------------------------------------------
cartRouter.delete('/', (req: Request, res: Response): void => {
  const { cartId } = getOrCreateCart(req);
  const db = getDb();

  db.prepare('DELETE FROM cart_items WHERE cartId = ?').run(cartId);

  const cart = getCartPayload(cartId);
  res.status(200).json(cart);
});
