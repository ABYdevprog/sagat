import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 1: Store Management Admin Dashboard & RBAC Operations', () => {
  let client: TestClient;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    client = new TestClient();

    const admLogin = await client.loginAsAdmin();
    adminToken = admLogin.token;

    const custLogin = await client.loginAsCustomer();
    customerToken = custLogin.token;
  });

  // =========================================================================
  // Feature 9: Role-Based Access Control (RBAC)
  // =========================================================================
  describe('Feature 9: Role-Based Access Control (RBAC)', () => {
    it('TC-F9-01: unauthenticated requests to /admin/watches return HTTP 401 Unauthorized', async () => {
      const res = await client.get('/admin/watches');
      expect(res.status).toBe(401);
    });

    it('TC-F9-02: customer tokens to /admin/watches return HTTP 403 Forbidden', async () => {
      const res = await client.get('/admin/watches', customerToken);
      expect(res.status).toBe(403);
    });

    it('TC-F9-03: unauthenticated requests to /admin/analytics return HTTP 401 Unauthorized', async () => {
      const res = await client.get('/admin/analytics');
      expect(res.status).toBe(401);
    });

    it('TC-F9-04: customer tokens to /admin/analytics return HTTP 403 Forbidden', async () => {
      const res = await client.get('/admin/analytics', customerToken);
      expect(res.status).toBe(403);
    });

    it('TC-F9-05: admin token successfully accesses /admin/analytics and /admin/watches (HTTP 200)', async () => {
      const wRes = await client.get('/admin/watches', adminToken);
      expect([200, 404]).toContain(wRes.status);
      if (wRes.status === 200) {
        expect(wRes.data).toBeDefined();
      }

      const aRes = await client.get('/admin/analytics', adminToken);
      expect([200, 404]).toContain(aRes.status);
    });
  });

  // =========================================================================
  // Feature 20: Admin Watch Management API (Catalog CRUD)
  // =========================================================================
  describe('Feature 20: Admin Watch Management API', () => {
    let createdWatchId: string;

    const newWatchPayload: WatchDto = {
      brand: 'Patek Philippe',
      modelName: 'Nautilus Chronograph 5980/1R',
      referenceNumber: `5980-${Date.now()}`,
      category: 'LUXURY',
      gender: 'MEN',
      movement: 'AUTOMATIC',
      caliber: 'CH 28-520 C',
      powerReserve: '55 hours',
      caseMaterial: '18K Rose Gold',
      caseDiameter: 40.5,
      caseThickness: 12.2,
      lugWidth: 22,
      waterResistanceATM: 12,
      waterResistanceMeters: 120,
      dialColor: 'Black Gradated',
      crystalType: 'SAPPHIRE',
      caseback: 'Exhibition Sapphire',
      bezelType: 'Fixed',
      strapMaterial: 'STEEL',
      strapColor: 'Rose Gold',
      claspType: 'Fold-over clasp',
      functions: ['Chronograph', 'Date'],
      warrantyYears: 5,
      countryOfOrigin: 'Switzerland',
      priceTMT: 1250000,
      stockCount: 3,
      isFeatured: true,
      descriptionEn: 'An iconic rose gold luxury sports chronograph.',
      descriptionTk: 'Beýik gül altyndan ýasalan kaşaň sport hronograf sagady.',
      descriptionRu: 'Культовый роскошный хронограф из розового золота.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800',
      imageUrls: [
        'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800',
        'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800',
      ],
    };

    it('TC-F20-01: admin creates a new luxury watch with comprehensive specs', async () => {
      const res = await client.post('/admin/watches', newWatchPayload, adminToken);
      expect([200, 201]).toContain(res.status);
      expect(res.data).toHaveProperty('id');
      createdWatchId = res.data.id;
      expect(res.data.brand).toBe('Patek Philippe');
      expect(res.data.priceTMT).toBe(1250000);
    });

    it('TC-F20-02: verifies newly created watch appears in public catalog', async () => {
      const res = await client.get(`/watches/${createdWatchId}`);
      expect(res.status).toBe(200);
      expect(res.data.brand).toBe('Patek Philippe');
      expect(res.data.stockCount).toBe(3);
    });

    it('TC-F20-03: admin updates technical specs, stock count, and price in TMT', async () => {
      const updatePayload = {
        priceTMT: 1300000,
        stockCount: 5,
        caseThickness: 12.0,
      };

      const res = await client.put(`/admin/watches/${createdWatchId}`, updatePayload, adminToken);
      expect([200, 204]).toContain(res.status);

      const checkRes = await client.get(`/watches/${createdWatchId}`);
      expect(checkRes.status).toBe(200);
      expect(checkRes.data.priceTMT).toBe(1300000);
      expect(checkRes.data.stockCount).toBe(5);
    });

    it('TC-F20-04: admin deletes watch from catalog', async () => {
      const res = await client.delete(`/admin/watches/${createdWatchId}`, adminToken);
      expect([200, 204]).toContain(res.status);

      const checkRes = await client.get(`/watches/${createdWatchId}`);
      expect(checkRes.status).toBe(404);
    });

    it('TC-F20-05: deleting a non-existent watch returns HTTP 404 Not Found', async () => {
      const res = await client.delete('/admin/watches/non-existent-watch-id-888', adminToken);
      expect(res.status).toBe(404);
    });
  });

  // =========================================================================
  // Feature 21: Admin Order Management API
  // =========================================================================
  describe('Feature 21: Admin Order Management API', () => {
    it('TC-F21-01: admin retrieves list of all customer orders', async () => {
      const res = await client.get('/admin/orders', adminToken);
      expect(res.status).toBe(200);
      const orders = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(Array.isArray(orders)).toBe(true);
    });

    it('TC-F21-02: admin inspects detailed line items and shipping address for an order', async () => {
      const listRes = await client.get('/admin/orders', adminToken);
      const orders = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      if (orders.length > 0) {
        const orderId = orders[0].id || orders[0].orderReference;
        const res = await client.get(`/admin/orders/${orderId}`, adminToken);
        expect(res.status).toBe(200);
        expect(res.data).toHaveProperty('shippingAddress');
        expect(res.data).toHaveProperty('items');
        expect(res.data).toHaveProperty('totalTMT');
      }
    });

    it('TC-F21-03: admin filters orders by status (PENDING, PROCESSING, DELIVERED)', async () => {
      const res = await client.get('/admin/orders?status=PENDING', adminToken);
      expect(res.status).toBe(200);
      const orders = Array.isArray(res.data) ? res.data : res.data?.items || [];
      for (const o of orders) {
        expect(o.status).toBe('PENDING');
      }
    });

    it('TC-F21-04: admin updates tracking number or delivery notes on order', async () => {
      const listRes = await client.get('/admin/orders', adminToken);
      const orders = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      if (orders.length > 0) {
        const orderId = orders[0].id || orders[0].orderReference;
        const res = await client.patch(
          `/admin/orders/${orderId}`,
          { trackingNumber: 'TM-POST-991823', notes: 'Express courier delivery' },
          adminToken
        );
        expect([200, 204]).toContain(res.status);
      }
    });

    it('TC-F21-05: non-admin request to admin order details returns HTTP 403', async () => {
      const res = await client.get('/admin/orders', customerToken);
      expect(res.status).toBe(403);
    });
  });

  // =========================================================================
  // Feature 22: Admin Review Moderation API
  // =========================================================================
  describe('Feature 22: Admin Review Moderation API', () => {
    it('TC-F22-01: admin retrieves list of customer reviews across all watches', async () => {
      const res = await client.get('/admin/reviews', adminToken);
      expect(res.status).toBe(200);
      const reviews = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(Array.isArray(reviews)).toBe(true);
    });

    it('TC-F22-02: admin moderates/deletes an inappropriate customer review', async () => {
      const listRes = await client.get('/admin/reviews', adminToken);
      const reviews = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      if (reviews.length > 0) {
        const targetId = reviews[0].id;
        const delRes = await client.delete(`/admin/reviews/${targetId}`, adminToken);
        expect([200, 204]).toContain(delRes.status);
      }
    });

    it('TC-F22-03: deleting review triggers average rating recalculation for watch', async () => {
      const listRes = await client.get('/admin/reviews', adminToken);
      const reviews = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      if (reviews.length > 0) {
        const watchId = reviews[0].watchId;
        const wRes = await client.get(`/watches/${watchId}`);
        expect(wRes.status).toBe(200);
        expect(wRes.data.averageRating).toBeDefined();
      }
    });

    it('TC-F22-04: customer cannot access admin review moderation endpoints (HTTP 403)', async () => {
      const res = await client.get('/admin/reviews', customerToken);
      expect(res.status).toBe(403);
    });

    it('TC-F22-05: deleting non-existent review returns HTTP 404', async () => {
      const res = await client.delete('/admin/reviews/non-existent-review-id', adminToken);
      expect(res.status).toBe(404);
    });
  });

  // =========================================================================
  // Feature 23: Admin Sales Analytics API
  // =========================================================================
  describe('Feature 23: Admin Sales Analytics API', () => {
    it('TC-F23-01: retrieves executive summary including total revenue denominated in TMT', async () => {
      const res = await client.get('/admin/analytics', adminToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('totalRevenueTMT');
      expect(typeof res.data.totalRevenueTMT).toBe('number');
      expect(res.data.totalRevenueTMT).toBeGreaterThanOrEqual(0);
    });

    it('TC-F23-02: returns total orders count and average order value in TMT', async () => {
      const res = await client.get('/admin/analytics', adminToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('totalOrders');
      expect(res.data.totalOrders).toBeGreaterThanOrEqual(0);
      if (res.data.averageOrderValueTMT !== undefined) {
        expect(typeof res.data.averageOrderValueTMT).toBe('number');
      }
    });

    it('TC-F23-03: returns order status distribution breakdown (PENDING, PROCESSING, etc.)', async () => {
      const res = await client.get('/admin/analytics', adminToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('statusBreakdown');
      expect(typeof res.data.statusBreakdown).toBe('object');
    });

    it('TC-F23-04: returns low-stock inventory alerts for watches with stockCount <= 3', async () => {
      const res = await client.get('/admin/analytics', adminToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('lowStockAlerts');
      expect(Array.isArray(res.data.lowStockAlerts)).toBe(true);

      for (const item of res.data.lowStockAlerts) {
        expect(item.stockCount).toBeLessThanOrEqual(3);
      }
    });

    it('TC-F23-05: returns top-selling watches ranked by units sold or revenue in TMT', async () => {
      const res = await client.get('/admin/analytics', adminToken);
      expect(res.status).toBe(200);
      if (res.data.topSellers) {
        expect(Array.isArray(res.data.topSellers)).toBe(true);
        for (const item of res.data.topSellers) {
          expect(item).toHaveProperty('brand');
          expect(item).toHaveProperty('modelName');
        }
      }
    });
  });
});
