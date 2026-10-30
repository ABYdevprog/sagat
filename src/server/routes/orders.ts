// src/server/routes/orders.ts
import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { getDb, runTransaction } from '../db/connection';
import { optionalAuth, authenticateToken } from '../middleware/auth';
import { calculateCartTotals, generateOrderReference } from '../../shared/constants';
import { getOrCreateCart } from './cart';
import { notifyNewOrder } from '../services/notifications';

export const ordersRouter = Router();

ordersRouter.use(optionalAuth);

/**
 * Normalizes an order row and its items into a complete order DTO.
 */
export function formatOrderRecord(orderRow: any, items: any[] = []): any {
  if (!orderRow) return null;

  return {
    id: orderRow.id,
    orderNumber: orderRow.orderNumber,
    orderReference: orderRow.orderNumber,
    userId: orderRow.userId,
    status: orderRow.status,
    customerName: orderRow.customerName,
    customerEmail: orderRow.customerEmail,
    customerPhone: orderRow.customerPhone,
    customer: {
      fullName: orderRow.customerName,
      email: orderRow.customerEmail,
      phone: orderRow.customerPhone,
    },
    shippingAddress: {
      fullName: orderRow.customerName,
      phone: orderRow.customerPhone,
      city: orderRow.shippingCity,
      addressLine: orderRow.shippingAddressLine1,
      addressLine1: orderRow.shippingAddressLine1,
      addressLine2: orderRow.shippingAddressLine2 || '',
      postalCode: orderRow.shippingPostalCode,
    },
    items: items.map((i) => ({
      id: i.id,
      orderId: i.orderId,
      watchId: i.watchId,
      brand: i.brand,
      model: i.model,
      modelName: i.model,
      unitPriceTMT: Number(i.unitPriceTMT) || 0,
      priceTMT: Number(i.unitPriceTMT) || 0,
      quantity: Number(i.quantity) || 1,
      subtotalTMT: Number(i.subtotalTMT) || 0,
      totalPriceTMT: Number(i.subtotalTMT) || 0,
      mainImage: i.mainImage || '',
      thumbnailUrl: i.mainImage || '',
    })),
    itemCount: items.reduce((acc, i) => acc + (Number(i.quantity) || 1), 0),
    subtotalTMT: Number(orderRow.subtotalTMT) || 0,
    shippingFeeTMT: Number(orderRow.shippingFeeTMT) || 0,
    totalTMT: Number(orderRow.totalTMT) || 0,
    totalAmountTMT: Number(orderRow.totalTMT) || 0,
    currency: orderRow.currency || 'TMT',
    paymentMethod: orderRow.paymentMethod || 'CASH_ON_DELIVERY',
    paymentStatus: orderRow.paymentStatus || 'Pending',
    notes: orderRow.notes || null,
    createdAt: orderRow.createdAt,
    updatedAt: orderRow.updatedAt,
  };
}

/**
 * Shared order creation logic used by both POST /api/orders and POST /api/checkout.
 */
export function handleOrderCheckout(req: Request, res: Response): void {
  const db = getDb();
  const { shippingAddress, customer, paymentMethod, notes, items: rawItems } = req.body || {};

  if (!shippingAddress || typeof shippingAddress !== 'object') {
    res.status(400).json({
      error: 'ValidationError',
      message: 'A valid shipping address object is required',
    });
    return;
  }

  // Resolve target items
  let targetItems: { watchId: string; quantity: number }[] = [];
  let shouldClearCartId: string | null = null;

  if (Array.isArray(rawItems) && rawItems.length > 0) {
    targetItems = rawItems
      .filter((i: any) => i && typeof i.watchId === 'string' && Number(i.quantity) > 0)
      .map((i: any) => ({ watchId: i.watchId, quantity: Math.floor(Number(i.quantity)) }));
  } else {
    // Read from current cart
    const { cartId } = getOrCreateCart(req);
    shouldClearCartId = cartId;
    const cartItemRows: any[] = db
      .prepare('SELECT watchId, quantity FROM cart_items WHERE cartId = ?')
      .all(cartId);

    targetItems = cartItemRows.map((r) => ({
      watchId: r.watchId,
      quantity: Number(r.quantity) || 1,
    }));
  }

  if (targetItems.length === 0) {
    res.status(400).json({
      error: 'BadRequest',
      message: 'Cannot checkout with an empty cart or empty items array',
    });
    return;
  }

  try {
    const result = runTransaction(() => {
      // 1. Validate stock and decrement atomically for all items
      const preparedWatches: { watch: any; quantity: number }[] = [];

      for (const item of targetItems) {
        const watchRow: any = db
          .prepare('SELECT * FROM watches WHERE id = ? OR referenceNumber = ?')
          .get(item.watchId, item.watchId);

        if (!watchRow) {
          const err: any = new Error(`Watch with id '${item.watchId}' not found`);
          err.status = 404;
          throw err;
        }

        const qty = item.quantity;
        // Atomic decrement query: checks stockCount >= qty
        const updateResult = db
          .prepare('UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?')
          .run(qty, watchRow.id, qty);

        if (updateResult.changes === 0) {
          const err: any = new Error(
            `Insufficient stock for watch '${watchRow.modelName}'. Requested ${qty}, available ${watchRow.stockCount}.`
          );
          err.status = 409;
          err.code = 'INSUFFICIENT_STOCK';
          err.watchId = watchRow.id;
          throw err;
        }

        preparedWatches.push({ watch: watchRow, quantity: qty });
      }

      // 2. Compute financial totals in TMT
      const totals = calculateCartTotals(
        preparedWatches.map((pw) => ({
          priceTMT: Number(pw.watch.priceTMT) || 0,
          quantity: pw.quantity,
        }))
      );

      // 3. Generate unique order reference SAGAT-XXXXXX
      let orderReference = generateOrderReference();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = db.prepare('SELECT id FROM orders WHERE orderNumber = ?').get(orderReference);
        if (!collision) break;
        orderReference = generateOrderReference();
      }

      const orderId = crypto.randomUUID();
      const userId = req.user?.id || null;

      const customerName =
        shippingAddress.fullName ||
        customer?.fullName ||
        req.user?.fullName ||
        req.user?.name ||
        'Customer';

      const customerEmail =
        customer?.email ||
        req.user?.email ||
        'guest@sagat.tm';

      const customerPhone =
        shippingAddress.phone ||
        customer?.phone ||
        req.user?.phone ||
        '+99365000000';

      const addressLine1 =
        shippingAddress.addressLine ||
        shippingAddress.addressLine1 ||
        'Ashgabat';

      const addressLine2 = shippingAddress.addressLine2 || null;
      const city = shippingAddress.city || 'Ashgabat';
      const postalCode = shippingAddress.postalCode || '744000';
      const finalPaymentMethod = paymentMethod || 'CASH_ON_DELIVERY';

      // 4. Insert into orders table
      db.prepare(`
        INSERT INTO orders (
          id, orderNumber, userId, status, customerName, customerEmail, customerPhone,
          shippingAddressLine1, shippingAddressLine2, shippingCity, shippingPostalCode,
          subtotalTMT, shippingFeeTMT, totalTMT, currency, paymentMethod, paymentStatus, notes
        ) VALUES (
          ?, ?, ?, 'PENDING', ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, 'TMT', ?, 'Pending', ?
        )
      `).run(
        orderId,
        orderReference,
        userId,
        customerName,
        customerEmail,
        customerPhone,
        addressLine1,
        addressLine2,
        city,
        postalCode,
        totals.subtotalTMT,
        totals.shippingFeeTMT,
        totals.grandTotalTMT,
        finalPaymentMethod,
        notes || null
      );

      // 5. Insert order line items
      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (
          id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT, mainImage
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `);

      for (const pw of preparedWatches) {
        const itemSubtotal = Math.round((Number(pw.watch.priceTMT) || 0) * pw.quantity * 100) / 100;
        insertOrderItem.run(
          crypto.randomUUID(),
          orderId,
          pw.watch.id,
          pw.watch.brand,
          pw.watch.modelName,
          pw.watch.priceTMT,
          pw.quantity,
          itemSubtotal,
          pw.watch.thumbnailUrl || ''
        );
      }

      // 6. Clear cart if checked out from active cart
      if (shouldClearCartId) {
        db.prepare('DELETE FROM cart_items WHERE cartId = ?').run(shouldClearCartId);
      }

      const orderRow: any = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const itemsRows: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderId);

      return formatOrderRecord(orderRow, itemsRows);
    }, db);

    void notifyNewOrder(result);

    res.status(201).json(result);
  } catch (err: any) {
    const status = err.status || 500;
    res.status(status).json({
      error: err.code || 'OrderPlacementFailed',
      message: err.message || 'Failed to place order',
      watchId: err.watchId,
    });
  }
}

// -----------------------------------------------------------------------------
// POST /api/orders and POST /api/orders/checkout
// -----------------------------------------------------------------------------
ordersRouter.post('/', handleOrderCheckout);
ordersRouter.post('/checkout', handleOrderCheckout);

// -----------------------------------------------------------------------------
// GET /api/orders/my-orders
// -----------------------------------------------------------------------------
ordersRouter.get('/my-orders', authenticateToken, (req: Request, res: Response): void => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }

  const db = getDb();
  const orderRows: any[] = db
    .prepare('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC')
    .all(userId);

  const orders = orderRows.map((o) => {
    const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(o.id);
    return formatOrderRecord(o, items);
  });

  res.status(200).json(orders);
});

// -----------------------------------------------------------------------------
// GET /api/orders/track
// -----------------------------------------------------------------------------
ordersRouter.get('/track', (req: Request, res: Response): void => {
  const { orderNumber, phone } = req.query;

  if (!orderNumber || typeof orderNumber !== 'string') {
    res.status(400).json({ error: 'ValidationError', message: 'orderNumber query parameter is required' });
    return;
  }

  const db = getDb();
  const orderRow: any = db
    .prepare('SELECT * FROM orders WHERE orderNumber = ? OR id = ?')
    .get(orderNumber.trim(), orderNumber.trim());

  if (!orderRow) {
    res.status(404).json({ error: 'NotFound', message: `Order '${orderNumber}' not found` });
    return;
  }

  if (phone && typeof phone === 'string' && orderRow.customerPhone) {
    const cleanP1 = phone.replace(/\D/g, '');
    const cleanP2 = orderRow.customerPhone.replace(/\D/g, '');
    if (cleanP1 && cleanP2 && !cleanP2.includes(cleanP1) && !cleanP1.includes(cleanP2)) {
      res.status(404).json({ error: 'NotFound', message: 'Order and contact details do not match' });
      return;
    }
  }

  const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
  res.status(200).json(formatOrderRecord(orderRow, items));
});

// -----------------------------------------------------------------------------
// PATCH /api/orders/:id/cancel
// -----------------------------------------------------------------------------
ordersRouter.patch('/:id/cancel', authenticateToken, (req: Request, res: Response): void => {
  const userId = req.user?.id;
  const id = String(req.params.id || '');
  const db = getDb();

  const orderRow: any = db
    .prepare('SELECT * FROM orders WHERE id = ? OR orderNumber = ?')
    .get(id, id);

  if (!orderRow) {
    res.status(404).json({ error: 'NotFound', message: 'Order not found' });
    return;
  }

  // Non-admins can only cancel their own orders
  if (req.user?.role !== 'ADMIN' && orderRow.userId !== userId) {
    res.status(403).json({ error: 'Forbidden', message: 'Not authorized to modify this order' });
    return;
  }

  // Can only cancel from PENDING or PROCESSING
  const currentStatus = orderRow.status?.toUpperCase();
  if (currentStatus === 'SHIPPED' || currentStatus === 'DELIVERED') {
    res.status(400).json({
      error: 'InvalidTransition',
      message: `Cannot cancel an order that is already ${currentStatus}`,
    });
    return;
  }

  if (currentStatus === 'CANCELLED') {
    const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
    res.status(200).json(formatOrderRecord(orderRow, items));
    return;
  }

  // Cancel order and atomically restore stock
  runTransaction(() => {
    db.prepare("UPDATE orders SET status = 'CANCELLED', updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(orderRow.id);

    const items: any[] = db.prepare('SELECT watchId, quantity FROM order_items WHERE orderId = ?').all(orderRow.id);
    for (const item of items) {
      db.prepare('UPDATE watches SET stockCount = stockCount + ? WHERE id = ?').run(item.quantity, item.watchId);
    }
  }, db);

  const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
  const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
  res.status(200).json(formatOrderRecord(updatedOrder, items));
});

// -----------------------------------------------------------------------------
// GET /api/orders/:id
// -----------------------------------------------------------------------------
ordersRouter.get('/:id', (req: Request, res: Response): void => {
  const id = String(req.params.id || '');
  const db = getDb();

  const orderRow: any = db
    .prepare('SELECT * FROM orders WHERE id = ? OR orderNumber = ?')
    .get(id, id);

  if (!orderRow) {
    res.status(404).json({ error: 'NotFound', message: 'Order not found' });
    return;
  }

  // Check customer access if authenticated
  if (req.user && req.user.role !== 'ADMIN' && orderRow.userId && orderRow.userId !== req.user.id) {
    res.status(403).json({ error: 'Forbidden', message: 'Access denied to this order' });
    return;
  }

  const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
  res.status(200).json(formatOrderRecord(orderRow, items));
});
