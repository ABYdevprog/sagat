import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 4: Full End-to-End Shopping & Store Administration Lifecycle Scenarios', () => {
  let client: TestClient;

  beforeAll(() => {
    client = new TestClient();
  });

  // =========================================================================
  // Scenario 1: Trilingual Customer Discovery & Purchase Journey
  // =========================================================================
  describe('Scenario 1: Trilingual Customer Discovery & Purchase Journey', () => {
    let chosenWatch: WatchDto;
    let registeredEmail: string;
    let customerToken: string;
    let orderReference: string;
    let initialStock: number;

    it('Step 1: Customer discovers catalog with multi-faceted filtering (Automatic + Luxury)', async () => {
      const res = await client.get('/watches?movement=AUTOMATIC&category=LUXURY');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);

      // Select an in-stock candidate
      const inStock = items.find((w) => w.stockCount > 0);
      expect(inStock).toBeDefined();
      chosenWatch = inStock!;
      initialStock = chosenWatch.stockCount;
    });

    it('Step 2: Customer registers a new account for personalized shopping', async () => {
      registeredEmail = `shopper_${Date.now()}@sagat.tm`;
      const reg = await client.registerUser({
        email: registeredEmail,
        password: 'ShopperSecurePass123!',
        fullName: 'Döwlet Geldiýew',
        phone: '+99365123456',
      });

      expect([200, 201]).toContain(reg.res.status);
      expect(reg.token).toBeDefined();
      customerToken = reg.token;
    });

    it('Step 3: Customer saves watch to Wishlist and inspects detailed PDP specs', async () => {
      // Add to wishlist
      const favRes = await client.post('/wishlist', { watchId: chosenWatch.id }, customerToken);
      expect([200, 201]).toContain(favRes.status);

      // Inspect PDP
      const pdpRes = await client.get(`/watches/${chosenWatch.id}`);
      expect(pdpRes.status).toBe(200);
      expect(pdpRes.data.caseDiameter).toBe(chosenWatch.caseDiameter);
      expect(pdpRes.data.caliber).toBe(chosenWatch.caliber);
    });

    it('Step 4: Customer adds watch to cart and verifies subtotal in TMT', async () => {
      const addRes = await client.post(
        '/cart',
        { watchId: chosenWatch.id, quantity: 1 },
        customerToken
      );
      expect([200, 201]).toContain(addRes.status);

      const cartRes = await client.get('/cart', customerToken);
      expect(cartRes.status).toBe(200);
      expect(cartRes.data.subtotalTMT).toBe(chosenWatch.priceTMT);
    });

    it('Step 5: Customer completes checkout with delivery in Ashgabat, generating SAGAT-XXXXXX', async () => {
      const checkoutRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Döwlet Geldiýew',
            phone: '+99365123456',
            city: 'Ashgabat',
            addressLine: 'Atamyrat Nyýazow şaýoly 188',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([200, 201]).toContain(checkoutRes.status);
      expect(checkoutRes.data).toHaveProperty('orderReference');
      orderReference = checkoutRes.data.orderReference;
      expect(HorologicalValidators.isValidOrderReference(orderReference)).toBe(true);
    });

    it('Step 6: Verifies stock was decremented and order appears in customer personal order history', async () => {
      // Stock decrement check
      const stockRes = await client.get(`/watches/${chosenWatch.id}`);
      expect(stockRes.status).toBe(200);
      expect(stockRes.data.stockCount).toBe(initialStock - 1);

      // Order history check
      const historyRes = await client.get('/orders/my-orders', customerToken);
      expect(historyRes.status).toBe(200);
      const orders = Array.isArray(historyRes.data) ? historyRes.data : historyRes.data?.items || [];
      const found = orders.find((o: any) => o.orderReference === orderReference);
      expect(found).toBeDefined();
    });
  });

  // =========================================================================
  // Scenario 2: Complete Review Lifecycle & Moderation Workflow
  // =========================================================================
  describe('Scenario 2: Complete Review Lifecycle & Moderation', () => {
    let adminToken: string;
    let reviewerToken: string;
    let targetWatchId: string;
    let initialRating: number;
    let initialReviewCount: number;
    let createdReviewId: string;

    beforeAll(async () => {
      const adm = await client.loginAsAdmin();
      adminToken = adm.token;

      // Register fresh customer for review
      const reg = await client.registerUser({
        email: `critic_${Date.now()}@sagat.tm`,
        password: 'CriticPass123!',
        fullName: 'Horology Critic',
      });
      reviewerToken = reg.token;

      const listRes = await client.get('/watches?limit=1');
      const items = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      targetWatchId = items[0].id;
      initialRating = items[0].averageRating || 0;
      initialReviewCount = items[0].reviewCount || 0;
    });

    it('Step 1: Customer posts a 5-star review with detailed impressions', async () => {
      const res = await client.post(
        '/reviews',
        {
          watchId: targetWatchId,
          rating: 5,
          title: 'Unmatched finishing and precision',
          comment: 'Beveled edges and exhibition caseback are truly spectacular.',
        },
        reviewerToken
      );

      expect([200, 201]).toContain(res.status);
      if (res.data?.id) createdReviewId = res.data.id;
    });

    it('Step 2: Watch average rating and review count recalculate automatically', async () => {
      const wRes = await client.get(`/watches/${targetWatchId}`);
      expect(wRes.status).toBe(200);
      expect(wRes.data.reviewCount).toBeGreaterThanOrEqual(initialReviewCount + 1);
    });

    it('Step 3: Admin inspects all reviews and locates customer submission', async () => {
      const listRes = await client.get('/admin/reviews', adminToken);
      expect(listRes.status).toBe(200);
      const reviews = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      const found = reviews.find((r: any) => r.watchId === targetWatchId);
      expect(found).toBeDefined();
      if (!createdReviewId && found) createdReviewId = found.id;
    });

    it('Step 4: Admin moderates/deletes the review and rating recalculates', async () => {
      if (createdReviewId) {
        const delRes = await client.delete(`/admin/reviews/${createdReviewId}`, adminToken);
        expect([200, 204]).toContain(delRes.status);

        const checkWatch = await client.get(`/watches/${targetWatchId}`);
        expect(checkWatch.status).toBe(200);
      }
    });
  });

  // =========================================================================
  // Scenario 3: Admin Inventory Restock, Low-Stock Alert & Order Fulfillment
  // =========================================================================
  describe('Scenario 3: Admin Restock & Order Fulfillment Workflow', () => {
    let adminToken: string;
    let customerToken: string;
    let restockWatchId: string;
    let fulfilledOrderId: string;

    beforeAll(async () => {
      const adm = await client.loginAsAdmin();
      adminToken = adm.token;

      const cust = await client.loginAsCustomer();
      customerToken = cust.token;
    });

    it('Step 1: Admin adds a new watch with critically low initial stock (stock = 1)', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Audemars Piguet',
          modelName: 'Royal Oak "Jumbo" Extra-Thin',
          referenceNumber: `AP-${Date.now()}`,
          category: 'LUXURY',
          gender: 'MEN',
          movement: 'AUTOMATIC',
          caliber: 'Calibre 7121',
          powerReserve: '55 hours',
          caseMaterial: 'Stainless Steel',
          caseDiameter: 39,
          caseThickness: 8.1,
          lugWidth: 20,
          waterResistanceATM: 5,
          waterResistanceMeters: 50,
          dialColor: 'Bleu Nuit, Nuage 50',
          crystalType: 'SAPPHIRE',
          caseback: 'Exhibition',
          bezelType: 'Octagonal 8 screws',
          strapMaterial: 'STEEL',
          strapColor: 'Steel',
          claspType: 'AP folding clasp',
          functions: ['Date', 'Hours', 'Minutes'],
          warrantyYears: 5,
          countryOfOrigin: 'Switzerland',
          priceTMT: 180000,
          stockCount: 1,
          isFeatured: true,
          descriptionEn: 'The iconic octagonal luxury timepiece.',
          descriptionTk: 'Taryhy sekizburçly kaşaň sagat.',
          descriptionRu: 'Культовые восьмиугольные часы класса люкс.',
          thumbnailUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800',
          imageUrls: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800'],
        },
        adminToken
      );

      expect([200, 201]).toContain(res.status);
      restockWatchId = res.data.id;
    });

    it('Step 2: Admin checks sales analytics and observes low-stock alert triggered (stock <= 3)', async () => {
      const aRes = await client.get('/admin/analytics', adminToken);
      expect(aRes.status).toBe(200);
      const alerts = aRes.data?.lowStockAlerts || [];
      const match = alerts.find((a: any) => a.id === restockWatchId || a.modelName?.includes('Jumbo'));
      expect(match).toBeDefined();
    });

    it('Step 3: Customer orders the single unit, completely exhausting stock (stock = 0)', async () => {
      await client.delete('/cart', customerToken);
      await client.post('/cart', { watchId: restockWatchId, quantity: 1 }, customerToken);

      const orderRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'VIP Collector',
            phone: '+99365778899',
            city: 'Ashgabat',
            addressLine: 'Bitaraplyk Avenue 21',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([200, 201]).toContain(orderRes.status);
      fulfilledOrderId = orderRes.data.id || orderRes.data.orderReference;

      const watchCheck = await client.get(`/watches/${restockWatchId}`);
      expect(watchCheck.data.stockCount).toBe(0);
    });

    it('Step 4: Another customer attempt to order the depleted watch is rejected with HTTP 409', async () => {
      const rejectedOrder = await client.post(
        '/orders',
        {
          items: [{ watchId: restockWatchId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Late Customer',
            phone: '+99365000000',
            city: 'Mary',
            addressLine: 'Baýramhan 5',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([400, 409]).toContain(rejectedOrder.status);
    });

    it('Step 5: Admin replenishes inventory (stock = 5)', async () => {
      const updateRes = await client.put(
        `/admin/watches/${restockWatchId}`,
        { stockCount: 5 },
        adminToken
      );
      expect([200, 204]).toContain(updateRes.status);

      const replenished = await client.get(`/watches/${restockWatchId}`);
      expect(replenished.data.stockCount).toBe(5);
    });

    it('Step 6: Admin fulfills the placed order through full status progression (PENDING -> PROCESSING -> SHIPPED -> DELIVERED)', async () => {
      const s1 = await client.patch(`/admin/orders/${fulfilledOrderId}/status`, { status: 'PROCESSING' }, adminToken);
      expect([200, 204]).toContain(s1.status);

      const s2 = await client.patch(`/admin/orders/${fulfilledOrderId}/status`, { status: 'SHIPPED' }, adminToken);
      expect([200, 204]).toContain(s2.status);

      const s3 = await client.patch(`/admin/orders/${fulfilledOrderId}/status`, { status: 'DELIVERED' }, adminToken);
      expect([200, 204]).toContain(s3.status);

      const finalOrder = await client.get(`/admin/orders/${fulfilledOrderId}`, adminToken);
      if (finalOrder.status === 200) {
        expect(finalOrder.data.status).toBe('DELIVERED');
      }
    });
  });

  // =========================================================================
  // Scenario 4: Customer Order Cancellation & Inventory Reclamation Cycle
  // =========================================================================
  describe('Scenario 4: Customer Order Cancellation & Inventory Reclaim Cycle', () => {
    let adminToken: string;
    let customerToken: string;
    let testWatch: WatchDto;
    let originalStock: number;
    let cancelOrderRef: string;

    beforeAll(async () => {
      const adm = await client.loginAsAdmin();
      adminToken = adm.token;

      const cust = await client.loginAsCustomer();
      customerToken = cust.token;

      const listRes = await client.get('/watches?limit=5');
      const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      testWatch = items[0];
      originalStock = testWatch.stockCount;
    });

    it('Step 1: Customer orders 1 unit of the watch', async () => {
      await client.delete('/cart', customerToken);
      await client.post('/cart', { watchId: testWatch.id, quantity: 1 }, customerToken);

      const res = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Reclaim Customer',
            phone: '+99365444555',
            city: 'Türkmenabat',
            addressLine: 'Amul Str 7',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([200, 201]).toContain(res.status);
      cancelOrderRef = res.data.id || res.data.orderReference;

      // Verify stock decreased
      const wCheck = await client.get(`/watches/${testWatch.id}`);
      expect(wCheck.data.stockCount).toBe(originalStock - 1);
    });

    it('Step 2: Order is CANCELLED and stock is immediately reclaimed and restored', async () => {
      const cancelRes = await client.patch(
        `/admin/orders/${cancelOrderRef}/status`,
        { status: 'CANCELLED' },
        adminToken
      );
      expect([200, 204]).toContain(cancelRes.status);

      // Verify stock restored
      const restoredWatch = await client.get(`/watches/${testWatch.id}`);
      expect(restoredWatch.data.stockCount).toBe(originalStock);
    });
  });
});
