import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/server/app';
import { getDb } from '../../src/server/db/connection';
import { seedDatabase } from '../../src/server/db/seed';

describe('Sagat Core REST API Integration Test Suite', () => {
  let adminToken: string;
  let customerToken: string;
  let customerId: string;
  let sampleWatchId: string;
  let sampleWatchStock: number;

  beforeAll(async () => {
    // Ensure test database is seeded
    const db = getDb();
    seedDatabase(db);

    // Login as seeded admin
    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@sagat.tm', password: 'Admin123!' });
    expect(adminLoginRes.status).toBe(200);
    adminToken = adminLoginRes.body.token;

    // Login as seeded customer
    const custLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@sagat.tm', password: 'Customer123!' });
    expect(custLoginRes.status).toBe(200);
    customerToken = custLoginRes.body.token;
    customerId = custLoginRes.body.user.id;

    // Get a sample watch
    const watchesRes = await request(app).get('/api/watches?limit=5');
    expect(watchesRes.status).toBe(200);
    const watches = watchesRes.body.watches || watchesRes.body.items || [];
    expect(watches.length).toBeGreaterThan(0);
    sampleWatchId = watches[0].id;
    sampleWatchStock = watches[0].stockCount;
  });

  // =========================================================================
  // 1. Health Endpoint
  // =========================================================================
  describe('Health Endpoint', () => {
    it('GET /api/health returns ok status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // =========================================================================
  // 2. Authentication & User Management
  // =========================================================================
  describe('Authentication Routes (/api/auth)', () => {
    const freshEmail = `user_integ_${Date.now()}@sagat.tm`;
    const password = 'StrongPassword123!';

    it('POST /api/auth/register registers new user with 201', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: freshEmail,
          password,
          fullName: 'Merdan Amanow',
          phone: '+99365112233',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe(freshEmail.toLowerCase());
      expect(res.body.user.role).toBe('CUSTOMER');
    });

    it('POST /api/auth/register rejects duplicate email with 409', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: freshEmail,
          password,
          fullName: 'Duplicate Merdan',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('Conflict');
    });

    it('POST /api/auth/register rejects weak password with 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: `weak_${Date.now()}@sagat.tm`,
          password: 'weak',
          fullName: 'Weak Pass',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('POST /api/auth/login validates credentials and issues token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: freshEmail, password });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe(freshEmail.toLowerCase());
    });

    it('POST /api/auth/login rejects wrong password with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: freshEmail, password: 'WrongPassword123!' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('GET /api/auth/profile returns user profile without exposing password', async () => {
      const res = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.email).toBe('customer@sagat.tm');
      expect(res.body.password).toBeUndefined();
      expect(res.body.passwordHash).toBeUndefined();
    });

    it('GET /api/auth/profile returns 401 without token', async () => {
      const res = await request(app).get('/api/auth/profile');
      expect(res.status).toBe(401);
    });

    it('PUT /api/auth/profile updates profile and preserves Turkmen characters', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          fullName: 'Gülşirin Myradowa',
          phone: '+99365998877',
          address: 'Magtymguly şaýoly 12',
          city: 'Aşgabat',
        });

      expect(res.status).toBe(200);
      expect(res.body.fullName).toBe('Gülşirin Myradowa');
      expect(res.body.address).toBe('Magtymguly şaýoly 12');
    });
  });

  // =========================================================================
  // 3. Watches Catalog & Filtering
  // =========================================================================
  describe('Watches Catalog Routes (/api/watches)', () => {
    it('GET /api/watches returns paginated catalog with facets', async () => {
      const res = await request(app).get('/api/watches?limit=10&page=1');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('watches');
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('facets');
      expect(res.body.watches.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/watches/facets returns dynamic facet counts', async () => {
      const res = await request(app).get('/api/watches/facets');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('movements');
      expect(res.body).toHaveProperty('brands');
      expect(res.body).toHaveProperty('priceRange');
    });

    it('GET /api/watches filters by movement type', async () => {
      const res = await request(app).get('/api/watches?movement=AUTOMATIC');
      expect(res.status).toBe(200);
      for (const w of res.body.watches) {
        expect(w.movement).toBe('AUTOMATIC');
      }
    });

    it('GET /api/watches filters by price range in TMT', async () => {
      const min = 5000;
      const max = 40000;
      const res = await request(app).get(`/api/watches?minPrice=${min}&maxPrice=${max}`);
      expect(res.status).toBe(200);
      for (const w of res.body.watches) {
        expect(w.priceTMT).toBeGreaterThanOrEqual(min);
        expect(w.priceTMT).toBeLessThanOrEqual(max);
      }
    });

    it('GET /api/watches sorts by price ascending and descending', async () => {
      const ascRes = await request(app).get('/api/watches?sort=price_asc');
      expect(ascRes.status).toBe(200);
      const ascWatches = ascRes.body.watches;
      for (let i = 0; i < ascWatches.length - 1; i++) {
        expect(ascWatches[i].priceTMT).toBeLessThanOrEqual(ascWatches[i + 1].priceTMT);
      }

      const descRes = await request(app).get('/api/watches?sort=price_desc');
      expect(descRes.status).toBe(200);
      const descWatches = descRes.body.watches;
      for (let i = 0; i < descWatches.length - 1; i++) {
        expect(descWatches[i].priceTMT).toBeGreaterThanOrEqual(descWatches[i + 1].priceTMT);
      }
    });

    it('GET /api/watches/:id returns single watch with related watches', async () => {
      const res = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(sampleWatchId);
      expect(Array.isArray(res.body.relatedWatches)).toBe(true);
      expect(Array.isArray(res.body.imageUrls)).toBe(true);
    });

    it('GET /api/watches/:id returns 404 for unknown watch', async () => {
      const res = await request(app).get('/api/watches/non-existent-id-000');
      expect(res.status).toBe(404);
    });

    it('GET /api/watches/:id/related returns related watches list', async () => {
      const res = await request(app).get(`/api/watches/${sampleWatchId}/related`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches || res.body.items)).toBe(true);
    });
  });

  // =========================================================================
  // 4. Wishlist
  // =========================================================================
  describe('Wishlist Routes (/api/wishlist)', () => {
    it('GET /api/wishlist returns 401 when unauthenticated', async () => {
      const res = await request(app).get('/api/wishlist');
      expect(res.status).toBe(401);
    });

    it('POST /api/wishlist adds watch to customer favorites', async () => {
      const res = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: sampleWatchId });

      expect(res.status).toBe(201);
      expect(res.body.inWishlist).toBe(true);
    });

    it('GET /api/wishlist retrieves user favorites containing added watch', async () => {
      const res = await request(app)
        .get('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      const found = res.body.items.find((i: any) => i.watchId === sampleWatchId || i.id === sampleWatchId);
      expect(found).toBeDefined();
    });

    it('DELETE /api/wishlist/:watchId removes watch from favorites', async () => {
      const res = await request(app)
        .delete(`/api/wishlist/${sampleWatchId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.inWishlist).toBe(false);
    });

    it('POST /api/wishlist/sync syncs multiple watch IDs idempotently', async () => {
      const res = await request(app)
        .post('/api/wishlist/sync')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchIds: [sampleWatchId] });

      expect(res.status).toBe(200);
      expect(res.body.syncedCount).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // 5. Shopping Cart
  // =========================================================================
  describe('Cart Routes (/api/cart)', () => {
    it('DELETE /api/cart clears customer cart', async () => {
      const res = await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBe(0);
    });

    it('POST /api/cart adds watch with quantity 1', async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: sampleWatchId, quantity: 1 });

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBe(1);
      expect(res.body.subtotalTMT).toBeGreaterThan(0);
      expect(res.body.currency).toBe('TMT');
    });

    it('POST /api/cart rejects invalid non-positive quantity with 400', async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: sampleWatchId, quantity: 0 });

      expect(res.status).toBe(400);
    });

    it('PUT /api/cart/:watchId updates item quantity', async () => {
      const res = await request(app)
        .put(`/api/cart/${sampleWatchId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 2 });

      expect(res.status).toBe(200);
      const item = res.body.items.find((i: any) => i.watchId === sampleWatchId);
      expect(item.quantity).toBe(2);
    });

    it('DELETE /api/cart/:watchId removes item from cart', async () => {
      const res = await request(app)
        .delete(`/api/cart/${sampleWatchId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      const item = res.body.items.find((i: any) => i.watchId === sampleWatchId);
      expect(item).toBeUndefined();
    });
  });

  // =========================================================================
  // 6. Checkout & Order Lifecycle
  // =========================================================================
  describe('Checkout & Orders Routes (/api/orders)', () => {
    let createdOrderRef: string;
    let initialStockBeforeCheckout: number;

    it('POST /api/orders places order and decrements inventory atomically', async () => {
      // Check current stock
      const watchBefore = await request(app).get(`/api/watches/${sampleWatchId}`);
      initialStockBeforeCheckout = watchBefore.body.stockCount;

      // Add 1 unit to cart
      await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: sampleWatchId, quantity: 1 });

      const checkoutRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: {
            fullName: 'Aman Myradow',
            phone: '+99365001122',
            city: 'Ashgabat',
            addressLine: 'Berkarar Mall 2nd Floor',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(checkoutRes.status).toBe(201);
      expect(checkoutRes.body).toHaveProperty('orderReference');
      expect(checkoutRes.body.orderReference).toMatch(/^SAGAT-[A-Z0-9]+$/);
      createdOrderRef = checkoutRes.body.orderReference;

      // Stock should be decremented by exactly 1
      const watchAfter = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(watchAfter.body.stockCount).toBe(initialStockBeforeCheckout - 1);

      // Cart should be empty
      const cartAfter = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(cartAfter.body.items.length).toBe(0);
    });

    it('POST /api/orders rejects order exceeding available stock with 409', async () => {
      const watchRes = await request(app).get(`/api/watches/${sampleWatchId}`);
      const stock = watchRes.body.stockCount;

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: sampleWatchId, quantity: stock + 100 }],
          shippingAddress: {
            fullName: 'Overstock Tester',
            phone: '+99365000000',
            city: 'Mary',
            addressLine: 'Garaşsyzlyk Str 5',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('INSUFFICIENT_STOCK');
    });

    it('GET /api/orders/my-orders returns customer order history', async () => {
      const res = await request(app)
        .get('/api/orders/my-orders')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      const found = res.body.find((o: any) => o.orderReference === createdOrderRef);
      expect(found).toBeDefined();
    });

    it('GET /api/orders/:id returns detailed order information', async () => {
      const res = await request(app)
        .get(`/api/orders/${createdOrderRef}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.orderReference).toBe(createdOrderRef);
      expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/orders/track allows public tracking by orderNumber and phone', async () => {
      const res = await request(app)
        .get(`/api/orders/track?orderNumber=${createdOrderRef}&phone=+99365001122`);

      expect(res.status).toBe(200);
      expect(res.body.orderReference).toBe(createdOrderRef);
    });
  });

  // =========================================================================
  // 6b. Atomic Checkout Endpoint (/api/checkout) & Customer Cancellation
  // =========================================================================
  describe('Atomic Checkout Endpoint (/api/checkout) & Customer Cancellation', () => {
    let checkoutOrderId: string;
    let checkoutOrderRef: string;
    let secondCustomerToken: string;
    let secondCustomerId: string;

    beforeAll(async () => {
      // Register a second customer for cross-customer cancellation rejection tests
      const secondCustEmail = `cust2_chk_${Date.now()}@sagat.tm`;
      const regRes = await request(app)
        .post('/api/auth/register')
        .send({
          email: secondCustEmail,
          password: 'Password123!',
          fullName: 'Second Customer',
          phone: '+99365223344',
        });
      expect(regRes.status).toBe(201);
      secondCustomerToken = regRes.body.token;
      secondCustomerId = regRes.body.user.id;
      expect(secondCustomerId).toBeDefined();
    });

    it('POST /api/checkout preserves customer userId when authenticated with Bearer token', async () => {
      // 1. Capture initial stock
      const watchBefore = await request(app).get(`/api/watches/${sampleWatchId}`);
      const stockBefore = watchBefore.body.stockCount;

      // 2. Execute checkout via POST /api/checkout with customer Bearer token
      const res = await request(app)
        .post('/api/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: sampleWatchId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Gülşirin Myradowa',
            phone: '+99365998877',
            city: 'Ashgabat',
            addressLine: 'Magtymguly şaýoly 12',
            postalCode: '744000',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('orderReference');
      expect(res.body.orderReference).toMatch(/^SAGAT-[A-Z0-9]+$/);
      checkoutOrderId = res.body.id;
      checkoutOrderRef = res.body.orderReference;

      // 3. Verify userId in database is strictly the authenticated customer's ID (not NULL)
      const db = getDb();
      const orderRow: any = db.prepare('SELECT userId, customerName FROM orders WHERE id = ?').get(checkoutOrderId);
      expect(orderRow).toBeDefined();
      expect(orderRow.userId).toBe(customerId);
      expect(orderRow.customerName).toBe('Gülşirin Myradowa');

      // 4. Verify stock decremented by 1
      const watchAfter = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(watchAfter.body.stockCount).toBe(stockBefore - 1);
    });

    it('GET /api/orders/my-orders includes order placed via POST /api/checkout', async () => {
      const res = await request(app)
        .get('/api/orders/my-orders')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      const matched = res.body.find((o: any) => o.id === checkoutOrderId || o.orderReference === checkoutOrderRef);
      expect(matched).toBeDefined();
      expect(matched.userId).toBe(customerId);
    });

    it('PATCH /api/orders/:id/cancel allows customer to cancel own order and restocks inventory', async () => {
      const watchBefore = await request(app).get(`/api/watches/${sampleWatchId}`);
      const stockBeforeCancel = watchBefore.body.stockCount;

      const res = await request(app)
        .patch(`/api/orders/${checkoutOrderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('CANCELLED');

      // Verify stock restored by exactly 1
      const watchAfter = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(watchAfter.body.stockCount).toBe(stockBeforeCancel + 1);

      // Verify order status in DB
      const db = getDb();
      const orderRow: any = db.prepare('SELECT status FROM orders WHERE id = ?').get(checkoutOrderId);
      expect(orderRow.status).toBe('CANCELLED');
    });

    it('PATCH /api/orders/:id/cancel is idempotent and does not double-restore stock', async () => {
      const watchBefore = await request(app).get(`/api/watches/${sampleWatchId}`);
      const stockBeforeSecondCancel = watchBefore.body.stockCount;

      const res = await request(app)
        .patch(`/api/orders/${checkoutOrderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('CANCELLED');

      const watchAfter = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(watchAfter.body.stockCount).toBe(stockBeforeSecondCancel);
    });

    it('PATCH /api/orders/:id/cancel rejects cancellation by another customer with 403 Forbidden', async () => {
      // Create a fresh order for customer 1
      const orderRes = await request(app)
        .post('/api/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: sampleWatchId, quantity: 1 }],
          shippingAddress: { fullName: 'Customer 1', city: 'Ashgabat', addressLine: 'St 1', phone: '+99365111111' },
          paymentMethod: 'CASH_ON_DELIVERY',
        });
      expect(orderRes.status).toBe(201);
      const cust1OrderId = orderRes.body.id;

      // Customer 2 attempts to cancel Customer 1's order
      const crossRes = await request(app)
        .patch(`/api/orders/${cust1OrderId}/cancel`)
        .set('Authorization', `Bearer ${secondCustomerToken}`);

      expect(crossRes.status).toBe(403);
      expect(crossRes.body.error).toBe('Forbidden');

      // Verify order remains PENDING and belongs to customer 1
      const db = getDb();
      const row: any = db.prepare('SELECT status, userId FROM orders WHERE id = ?').get(cust1OrderId);
      expect(row.status).toBe('PENDING');
      expect(row.userId).toBe(customerId);
      expect(row.userId).not.toBe(secondCustomerId);
    });

    it('PATCH /api/orders/:id/cancel rejects unauthenticated request with 401 Unauthorized', async () => {
      const unauthRes = await request(app)
        .patch(`/api/orders/${checkoutOrderId}/cancel`);

      expect(unauthRes.status).toBe(401);
      expect(unauthRes.body.error).toBe('Unauthorized');
    });

    it('PATCH /api/orders/:id/cancel rejects cancellation of SHIPPED orders with 400 InvalidTransition', async () => {
      // Create a new order
      const orderRes = await request(app)
        .post('/api/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: sampleWatchId, quantity: 1 }],
          shippingAddress: { fullName: 'Customer 1', city: 'Ashgabat', addressLine: 'St 1', phone: '+99365111111' },
          paymentMethod: 'CASH_ON_DELIVERY',
        });
      const orderId = orderRes.body.id;

      // Admin transitions order to SHIPPED
      await request(app)
        .patch(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'SHIPPED' });

      // Customer attempts to cancel SHIPPED order
      const cancelRes = await request(app)
        .patch(`/api/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toBe('InvalidTransition');
    });

    it('POST /api/checkout supports guest checkout (without token) and sets userId to null', async () => {
      const guestRes = await request(app)
        .post('/api/checkout')
        .send({
          items: [{ watchId: sampleWatchId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Guest Buyer',
            phone: '+99365333444',
            city: 'Mary',
            addressLine: 'Bayramaly Road 4',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(guestRes.status).toBe(201);
      expect(guestRes.body.userId).toBeNull();

      const db = getDb();
      const guestOrder: any = db.prepare('SELECT userId FROM orders WHERE id = ?').get(guestRes.body.id);
      expect(guestOrder.userId).toBeNull();

      // Guest tracking works via orderNumber and phone
      const trackRes = await request(app)
        .get(`/api/orders/track?orderNumber=${guestRes.body.orderReference}&phone=+99365333444`);
      expect(trackRes.status).toBe(200);
      expect(trackRes.body.orderReference).toBe(guestRes.body.orderReference);
    });

    it('POST /checkout (alias route) preserves customer userId when authenticated', async () => {
      const aliasRes = await request(app)
        .post('/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: sampleWatchId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Alias Tester',
            phone: '+99365998877',
            city: 'Ashgabat',
            addressLine: 'Test Ave 1',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(aliasRes.status).toBe(201);
      const db = getDb();
      const orderRow: any = db.prepare('SELECT userId FROM orders WHERE id = ?').get(aliasRes.body.id);
      expect(orderRow.userId).toBe(customerId);
    });
  });

  // =========================================================================
  // 7. Customer Reviews & Ratings
  // =========================================================================
  describe('Customer Reviews Routes (/api/reviews)', () => {
    it('POST /api/reviews submits 5-star review and updates watch averageRating', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          watchId: sampleWatchId,
          rating: 5,
          title: 'Perfection in timekeeping',
          comment: 'Outstanding quality and comfortable strap.',
        });

      expect([201, 409]).toContain(res.status);

      const watchRes = await request(app).get(`/api/watches/${sampleWatchId}`);
      expect(watchRes.body.averageRating).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/reviews rejects invalid rating (> 5) with 400', async () => {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          watchId: sampleWatchId,
          rating: 6,
          comment: 'Invalid rating',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('GET /api/reviews retrieves reviews for sample watch', async () => {
      const res = await request(app).get(`/api/reviews?watchId=${sampleWatchId}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // 8. Admin Dashboard & RBAC
  // =========================================================================
  describe('Admin Operations (/api/admin)', () => {
    let adminCreatedWatchId: string;

    it('unauthenticated requests to /api/admin/* return 401', async () => {
      const res = await request(app).get('/api/admin/watches');
      expect(res.status).toBe(401);
    });

    it('customer requests to /api/admin/* return 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/admin/watches')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    });

    it('POST /api/admin/watches creates a luxury watch with complete specs', async () => {
      const res = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          brand: 'Vacheron Constantin',
          modelName: 'Overseas Chronograph',
          referenceNumber: `VC-OVER-${Date.now()}`,
          category: 'LUXURY',
          gender: 'MEN',
          movement: 'AUTOMATIC',
          caliber: '5200',
          powerReserve: '52 hours',
          caseMaterial: 'Stainless Steel',
          caseDiameter: 42.5,
          caseThickness: 13.7,
          lugWidth: 22,
          waterResistanceATM: 15,
          waterResistanceMeters: 150,
          dialColor: 'Blue Lacquered',
          crystalType: 'SAPPHIRE',
          caseback: 'Exhibition Sapphire',
          bezelType: 'Maltese Cross Fluted',
          strapMaterial: 'STEEL',
          strapColor: 'Silver',
          claspType: 'Triple folding',
          functions: ['Chronograph', 'Date'],
          warrantyYears: 5,
          countryOfOrigin: 'Switzerland',
          priceTMT: 350000,
          stockCount: 4,
          descriptionEn: 'The hallmark of Haute Horlogerie.',
          descriptionTk: 'Ýokary sagat senagatynyň nusgasy.',
          descriptionRu: 'Образец высокого часового искусства.',
          thumbnailUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800',
          imageUrls: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800'],
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      adminCreatedWatchId = res.body.id;
      expect(res.body.brand).toBe('Vacheron Constantin');
      expect(res.body.priceTMT).toBe(350000);
    });

    it('PUT /api/admin/watches/:id updates price and stock count', async () => {
      const res = await request(app)
        .put(`/api/admin/watches/${adminCreatedWatchId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          priceTMT: 360000,
          stockCount: 6,
        });

      expect(res.status).toBe(200);
      expect(res.body.priceTMT).toBe(360000);
      expect(res.body.stockCount).toBe(6);
    });

    it('PATCH /api/admin/watches/:id/inventory updates stock count rapidly', async () => {
      const res = await request(app)
        .patch(`/api/admin/watches/${adminCreatedWatchId}/inventory`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stockCount: 8 });

      expect(res.status).toBe(200);
      expect(res.body.stockCount).toBe(8);
    });

    it('DELETE /api/admin/watches/:id deletes watch from catalog', async () => {
      const res = await request(app)
        .delete(`/api/admin/watches/${adminCreatedWatchId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);

      const checkRes = await request(app).get(`/api/watches/${adminCreatedWatchId}`);
      expect(checkRes.status).toBe(404);
    });

    it('GET /api/admin/orders lists all customer orders', async () => {
      const res = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.orders || res.body.items)).toBe(true);
    });

    it('PATCH /api/admin/orders/:id/status updates status and CANCELLED restores stock', async () => {
      // Step 1: Select watch with sufficient stock
      const allW = await request(app).get('/api/watches?limit=20');
      const candidate = (allW.body.watches || []).find((w: any) => w.stockCount >= 2) || allW.body.watches[0];
      const targetWatchId = candidate.id;
      const stockBefore = candidate.stockCount;

      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [{ watchId: targetWatchId, quantity: 2 }],
          shippingAddress: {
            fullName: 'Cancel Test Customer',
            phone: '+99365000000',
            city: 'Ashgabat',
            addressLine: 'Altyn Asyr 1',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        });

      expect(orderRes.status).toBe(201);
      const orderId = orderRes.body.id;

      // Stock was decremented by 2
      const watchMid = await request(app).get(`/api/watches/${targetWatchId}`);
      expect(watchMid.body.stockCount).toBe(stockBefore - 2);

      // Step 2: Transition to PROCESSING then SHIPPED
      const s1 = await request(app)
        .patch(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'PROCESSING' });
      expect(s1.status).toBe(200);

      // Step 3: Admin cancels the order -> Stock MUST restore
      const cancelRes = await request(app)
        .patch(`/api/admin/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'CANCELLED' });
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.inventoryRestored).toBe(true);

      // Verify stock restored
      const watchRestored = await request(app).get(`/api/watches/${targetWatchId}`);
      expect(watchRestored.body.stockCount).toBe(stockBefore);
    });

    it('GET /api/admin/reviews lists customer reviews for moderation', async () => {
      const res = await request(app)
        .get('/api/admin/reviews')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.reviews || res.body.items)).toBe(true);
    });

    it('GET /api/admin/analytics returns revenue, order metrics and low stock alerts', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('totalRevenueTMT');
      expect(typeof res.body.totalRevenueTMT).toBe('number');
      expect(res.body).toHaveProperty('totalOrders');
      expect(res.body).toHaveProperty('statusBreakdown');
      expect(res.body).toHaveProperty('lowStockAlerts');
      expect(Array.isArray(res.body.lowStockAlerts)).toBe(true);
    });

    it('Admin reviews moderation: delete review recomputes watch rating', async () => {
      const listRes = await request(app)
        .get('/api/admin/reviews')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);

      const reviews = listRes.body.reviews || listRes.body.items || [];
      if (reviews.length > 0) {
        const revId = reviews[0].id;
        const watchId = reviews[0].watchId;
        const delRes = await request(app)
          .delete(`/api/admin/reviews/${revId}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(delRes.status).toBe(200);
        expect(delRes.body).toHaveProperty('newAverageRating');

        const watchCheck = await request(app).get(`/api/watches/${watchId}`);
        expect(watchCheck.status).toBe(200);
      }
    });

    it('Admin watch creation validates boundary constraints', async () => {
      // Invalid movement
      const badMove = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'Move', movement: 'NUCLEAR', priceTMT: 100, caseDiameter: 40 });
      expect(badMove.status).toBe(400);

      // Negative case diameter
      const badDia = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'Dia', caseDiameter: -5, priceTMT: 100 });
      expect(badDia.status).toBe(400);

      // Giant case diameter
      const bigDia = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'BigDia', caseDiameter: 250, priceTMT: 100 });
      expect(bigDia.status).toBe(400);

      // Negative thickness
      const badThick = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'Thick', caseDiameter: 40, caseThickness: -2, priceTMT: 100 });
      expect(badThick.status).toBe(400);

      // Negative water resistance
      const badWR = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'WR', caseDiameter: 40, waterResistanceATM: -5, priceTMT: 100 });
      expect(badWR.status).toBe(400);

      // Negative price
      const negPrice = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'Price', caseDiameter: 40, priceTMT: -50 });
      expect(negPrice.status).toBe(400);

      // Astronomical price
      const bigPrice = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ brand: 'Bad', modelName: 'BigPrice', caseDiameter: 40, priceTMT: 9999999999 });
      expect(bigPrice.status).toBe(400);

      // Missing brand
      const noBrand = await request(app)
        .post('/api/admin/watches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ modelName: 'NoBrand', caseDiameter: 40, priceTMT: 100 });
      expect(noBrand.status).toBe(400);
    });

    it('Admin operations return 404 on non-existent targets', async () => {
      const pRes = await request(app)
        .put('/api/admin/watches/non-existent-watch-id-888')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ priceTMT: 500 });
      expect(pRes.status).toBe(404);

      const invRes = await request(app)
        .patch('/api/admin/watches/non-existent-watch-id-888/inventory')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stockCount: 5 });
      expect(invRes.status).toBe(404);

      const delW = await request(app)
        .delete('/api/admin/watches/non-existent-watch-id-888')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delW.status).toBe(404);

      const ordRes = await request(app)
        .get('/api/admin/orders/non-existent-order-888')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(ordRes.status).toBe(404);

      const statRes = await request(app)
        .patch('/api/admin/orders/non-existent-order-888/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'PROCESSING' });
      expect(statRes.status).toBe(404);

      const badStat = await request(app)
        .patch('/api/admin/orders/some-id/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'INVALID_STATUS' });
      expect(badStat.status).toBe(400);

      const delRev = await request(app)
        .delete('/api/admin/reviews/non-existent-rev-888')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRev.status).toBe(404);
    });

    it('Admin query filters return matching subsets', async () => {
      const lowStockRes = await request(app)
        .get('/api/admin/watches?lowStock=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(lowStockRes.status).toBe(200);

      const brandFilterRes = await request(app)
        .get('/api/admin/watches?brand=Rolex')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(brandFilterRes.status).toBe(200);

      const searchRes = await request(app)
        .get('/api/admin/watches?search=Date')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(searchRes.status).toBe(200);

      const orderSearch = await request(app)
        .get('/api/admin/orders?search=Aman')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(orderSearch.status).toBe(200);

      const revRating = await request(app)
        .get('/api/admin/reviews?rating=5')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(revRating.status).toBe(200);
    });
  });

  // =========================================================================
  // 9. Edge Cases, 404s & Error Paths
  // =========================================================================
  describe('Comprehensive Edge Cases & Error Boundaries', () => {
    it('Unmatched API routes return HTTP 404 with JSON error format', async () => {
      const res = await request(app).get('/api/non-existent-endpoint-xyz');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('NotFound');
    });

    it('Wishlist validation catches invalid inputs', async () => {
      const noId = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});
      expect(noId.status).toBe(400);

      const badId = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: 'non-existent-watch-id-999' });
      expect(badId.status).toBe(404);

      const badSync = await request(app)
        .post('/api/wishlist/sync')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchIds: 'not-an-array' });
      expect(badSync.status).toBe(400);
    });

    it('Cart validation handles edge cases, zero quantity, and guest sessions', async () => {
      const noId = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});
      expect(noId.status).toBe(400);

      const badWatch = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: 'non-existent-id-999', quantity: 1 });
      expect(badWatch.status).toBe(404);

      // Excessive quantity
      const overQty = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: sampleWatchId, quantity: 99999 });
      expect(overQty.status).toBe(400);

      // Non-integer quantity update
      const badPutQty = await request(app)
        .put(`/api/cart/${sampleWatchId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 'abc' });
      expect(badPutQty.status).toBe(400);

      // Non-existent item update
      const notInCart = await request(app)
        .put('/api/cart/item-not-in-cart-xyz')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 1 });
      expect(notInCart.status).toBe(404);

      // Guest session cart operations
      const guestHeader = 'guest-session-test-' + Date.now();
      const guestAdd = await request(app)
        .post('/api/cart')
        .set('x-cart-session-id', guestHeader)
        .send({ watchId: sampleWatchId, quantity: 1 });
      expect(guestAdd.status).toBe(200);

      const guestGet = await request(app)
        .get('/api/cart')
        .set('x-cart-session-id', guestHeader);
      expect(guestGet.status).toBe(200);
      expect(guestGet.body.items.length).toBeGreaterThanOrEqual(1);

      const guestClear = await request(app)
        .delete('/api/cart')
        .set('x-cart-session-id', guestHeader);
      expect(guestClear.status).toBe(200);
      expect(guestClear.body.items.length).toBe(0);
    });

    it('Orders validation catches missing addresses, empty carts, and tracking mismatches', async () => {
      // Missing shipping address
      const noAddr = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ paymentMethod: 'CASH_ON_DELIVERY' });
      expect(noAddr.status).toBe(400);

      // Empty cart and empty items
      await request(app).delete('/api/cart').set('Authorization', `Bearer ${customerToken}`);
      const emptyOrder = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          shippingAddress: { fullName: 'Empty Tester', city: 'Ashgabat' },
        });
      expect(emptyOrder.status).toBe(400);

      // Tracking endpoint validations
      const noRef = await request(app).get('/api/orders/track');
      expect(noRef.status).toBe(400);

      const badRef = await request(app).get('/api/orders/track?orderNumber=SAGAT-999999');
      expect(badRef.status).toBe(404);

      // Unknown order id inspection
      const notFoundOrder = await request(app)
        .get('/api/orders/non-existent-order-uuid')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(notFoundOrder.status).toBe(404);

      // Cancel non-existent order
      const cancelNotFound = await request(app)
        .patch('/api/orders/non-existent-order-uuid/cancel')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(cancelNotFound.status).toBe(404);
    });

    it('Customer reviews validation catches missing inputs and unknown watches', async () => {
      const noWatch = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 5 });
      expect(noWatch.status).toBe(400);

      const notFoundW = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ watchId: 'non-existent-watch-id-xyz', rating: 5 });
      expect(notFoundW.status).toBe(404);

      // GET /api/reviews/watch/:watchId
      const byParam = await request(app).get(`/api/reviews/watch/${sampleWatchId}`);
      expect(byParam.status).toBe(200);
      expect(Array.isArray(byParam.body.items)).toBe(true);
    });

    it('Watches catalog query handles complex filter intersections, search and facets', async () => {
      const f1 = await request(app).get('/api/watches?category=SPORTS');
      expect(f1.status).toBe(200);

      const f2 = await request(app).get('/api/watches?strapMaterial=STEEL');
      expect(f2.status).toBe(200);

      const f3 = await request(app).get('/api/watches?brand=Rolex');
      expect(f3.status).toBe(200);

      const f4 = await request(app).get('/api/watches?minDiameter=38&maxDiameter=44');
      expect(f4.status).toBe(200);

      const f5 = await request(app).get('/api/watches?minWaterResistanceATM=5');
      expect(f5.status).toBe(200);

      const f6 = await request(app).get('/api/watches?inStock=true');
      expect(f6.status).toBe(200);

      const f7 = await request(app).get('/api/watches?search=Submariner');
      expect(f7.status).toBe(200);

      const f8 = await request(app).get('/api/watches?search=xyznonexistentgibberish');
      expect(f8.status).toBe(200);
      expect(f8.body.watches.length).toBe(0);

      const facetSports = await request(app).get('/api/watches/facets?category=SPORTS');
      expect(facetSports.status).toBe(200);

      const notFoundRelated = await request(app).get('/api/watches/non-existent-id-000/related');
      expect(notFoundRelated.status).toBe(404);
    });
  });
});

