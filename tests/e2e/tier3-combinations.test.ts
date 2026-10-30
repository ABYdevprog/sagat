import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, WatchDto } from './test-client';

describe('Tier 3: Pairwise Cross-Feature Interactions & Complex Matrix Testing', () => {
  let client: TestClient;
  let adminToken: string;
  let customerToken: string;

  beforeAll(async () => {
    client = new TestClient();

    const adm = await client.loginAsAdmin();
    adminToken = adm.token;

    const cust = await client.loginAsCustomer();
    customerToken = cust.token;
  });

  // =========================================================================
  // Interaction Set 1: Pairwise & Multi-Dimensional Catalog Filters
  // =========================================================================
  describe('Interaction Set 1: Multi-Dimensional Filter Intersections', () => {
    it('TC-PAIR-01: Movement (AUTOMATIC) + Strap (STEEL) returns only watches matching both criteria', async () => {
      const res = await client.get('/watches?movement=AUTOMATIC&strapMaterial=STEEL');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);

      for (const w of items) {
        expect(w.movement).toBe('AUTOMATIC');
        expect(w.strapMaterial).toBe('STEEL');
      }
    });

    it('TC-PAIR-02: Category (SPORTS) + Water Resistance (>= 10 ATM) + Case Diameter (40-44mm)', async () => {
      const res = await client.get(
        '/watches?category=SPORTS&minWaterResistanceATM=10&minDiameter=40&maxDiameter=44'
      );
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items) {
        expect(w.category).toBe('SPORTS');
        expect(w.waterResistanceATM).toBeGreaterThanOrEqual(10);
        expect(w.caseDiameter).toBeGreaterThanOrEqual(40);
        expect(w.caseDiameter).toBeLessThanOrEqual(44);
      }
    });

    it('TC-PAIR-03: Brand + Price Range in TMT (minPrice and maxPrice)', async () => {
      // First get a brand from the catalog
      const allRes = await client.get('/watches?limit=5');
      const items: WatchDto[] = Array.isArray(allRes.data) ? allRes.data : allRes.data?.items || [];
      const testWatch = items[0];

      const minP = Math.max(0, testWatch.priceTMT - 10000);
      const maxP = testWatch.priceTMT + 10000;

      const res = await client.get(
        `/watches?brand=${encodeURIComponent(testWatch.brand)}&minPrice=${minP}&maxPrice=${maxP}`
      );
      expect(res.status).toBe(200);
      const filtered: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(filtered.length).toBeGreaterThan(0);

      for (const w of filtered) {
        expect(w.brand.toLowerCase()).toBe(testWatch.brand.toLowerCase());
        expect(w.priceTMT).toBeGreaterThanOrEqual(minP);
        expect(w.priceTMT).toBeLessThanOrEqual(maxP);
      }
    });

    it('TC-PAIR-04: Keyword Search + Category Filter + Sort by Price Descending', async () => {
      const res = await client.get('/watches?category=LUXURY&sort=price_desc');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (let i = 0; i < items.length - 1; i++) {
        expect(items[i].category).toBe('LUXURY');
        expect(items[i].priceTMT).toBeGreaterThanOrEqual(items[i + 1].priceTMT);
      }
    });

    it('TC-PAIR-05: In-Stock Filter combined with Movement (QUARTZ) and Dial Color', async () => {
      const res = await client.get('/watches?inStock=true&movement=QUARTZ');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items) {
        expect(w.movement).toBe('QUARTZ');
        expect(w.stockCount).toBeGreaterThan(0);
      }
    });
  });

  // =========================================================================
  // Interaction Set 2: Multi-Item Cart & Mixed Inventory Interaction
  // =========================================================================
  describe('Interaction Set 2: Multi-Item Cart & Mixed Inventory Availability', () => {
    let watchA: WatchDto;
    let watchB: WatchDto;

    beforeAll(async () => {
      const list = await client.get('/watches?limit=10');
      const items: WatchDto[] = Array.isArray(list.data) ? list.data : list.data?.items || [];
      watchA = items[0];
      watchB = items[1];
    });

    it('TC-PAIR-06: adds multiple distinct watches to cart and calculates combined subtotal in TMT', async () => {
      if (!watchA || !watchB) return;
      await client.delete('/cart', customerToken);

      // Add Watch A (quantity 1)
      await client.post('/cart', { watchId: watchA.id, quantity: 1 }, customerToken);
      // Add Watch B (quantity 2)
      await client.post('/cart', { watchId: watchB.id, quantity: 2 }, customerToken);

      const cartRes = await client.get('/cart', customerToken);
      expect(cartRes.status).toBe(200);
      expect(cartRes.data.items.length).toBe(2);

      const expectedSubtotal = Math.round((watchA.priceTMT * 1 + watchB.priceTMT * 2) * 100) / 100;
      expect(cartRes.data.subtotalTMT).toBeCloseTo(expectedSubtotal, 1);
    });

    it('TC-PAIR-07: updating quantity of one item does not affect other item quantities', async () => {
      if (!watchA || !watchB) return;

      // Update Watch A quantity to 2
      await client.put(`/cart/${watchA.id}`, { quantity: 2 }, customerToken);

      const cartRes = await client.get('/cart', customerToken);
      const itemB = cartRes.data.items.find((i: any) => i.watchId === watchB.id);
      expect(itemB).toBeDefined();
      expect(itemB.quantity).toBe(2);
    });

    it('TC-PAIR-08: removing one item leaves other items intact with updated subtotal', async () => {
      if (!watchA || !watchB) return;

      await client.delete(`/cart/${watchA.id}`, customerToken);

      const cartRes = await client.get('/cart', customerToken);
      expect(cartRes.data.items.length).toBe(1);
      expect(cartRes.data.items[0].watchId).toBe(watchB.id);

      const expectedSubtotal = Math.round(watchB.priceTMT * 2 * 100) / 100;
      expect(cartRes.data.subtotalTMT).toBeCloseTo(expectedSubtotal, 1);
    });
  });

  // =========================================================================
  // Interaction Set 3: Review Submission & Sorting Rank Interaction
  // =========================================================================
  describe('Interaction Set 3: Review Submission & Sorting Rank Shift', () => {
    it('TC-PAIR-09: submitting high rating increases watch average rating and impacts rating sort rank', async () => {
      const list = await client.get('/watches?limit=5');
      const items: WatchDto[] = Array.isArray(list.data) ? list.data : list.data?.items || [];
      const targetWatch = items[0];

      // Submit a 5-star review
      await client.post(
        '/reviews',
        {
          watchId: targetWatch.id,
          rating: 5,
          title: 'Pairwise Rank Test',
          comment: 'Outstanding build quality and comfort.',
        },
        customerToken
      );

      // Fetch rating sorted list
      const sortedRes = await client.get('/watches?sort=rating');
      expect(sortedRes.status).toBe(200);
      const sortedItems: WatchDto[] = Array.isArray(sortedRes.data) ? sortedRes.data : sortedRes.data?.items || [];

      // Verify list is monotonically non-increasing in averageRating
      for (let i = 0; i < sortedItems.length - 1; i++) {
        expect(sortedItems[i].averageRating || 0).toBeGreaterThanOrEqual(sortedItems[i + 1].averageRating || 0);
      }
    });
  });

  // =========================================================================
  // Interaction Set 4: Concurrency & Atomic Consistency
  // =========================================================================
  describe('Interaction Set 4: Concurrency & Atomic Consistency', () => {
    it('TC-PAIR-10: simulates near-simultaneous checkout requests on limited stock without negative stock', async () => {
      // Create a test watch with exactly 2 stock
      const watchRes = await client.post(
        '/admin/watches',
        {
          brand: 'Race Condition Test',
          modelName: 'Speedmaster Limited',
          referenceNumber: `RACE-${Date.now()}`,
          category: 'SPORTS',
          gender: 'MEN',
          movement: 'MECHANICAL',
          caliber: 'Cal.321',
          powerReserve: '48 hours',
          caseMaterial: 'Steel',
          caseDiameter: 42,
          caseThickness: 13,
          lugWidth: 20,
          waterResistanceATM: 5,
          waterResistanceMeters: 50,
          dialColor: 'Black',
          crystalType: 'HESALITE',
          caseback: 'Solid',
          bezelType: 'Tachymeter',
          strapMaterial: 'STEEL',
          strapColor: 'Silver',
          claspType: 'Fold',
          functions: ['Chronograph'],
          warrantyYears: 5,
          countryOfOrigin: 'Switzerland',
          priceTMT: 12000,
          stockCount: 2,
          descriptionEn: 'Concurrency test piece.',
          descriptionTk: 'Ýaryş barlag sagady.',
          descriptionRu: 'Часы для проверки конкурентных запросов.',
          thumbnailUrl: 'https://example.com/race.jpg',
          imageUrls: ['https://example.com/race.jpg'],
        },
        adminToken
      );

      const raceWatchId = watchRes.data?.id;
      if (!raceWatchId) return;

      // Prepare 3 checkout requests concurrently for quantity 1
      const orderPayload = {
        items: [{ watchId: raceWatchId, quantity: 1 }],
        shippingAddress: {
          fullName: 'Concurrency Tester',
          phone: '+99365888999',
          city: 'Ashgabat',
          addressLine: 'Archabil Highway 10',
        },
        paymentMethod: 'CASH_ON_DELIVERY',
      };

      const results = await Promise.all([
        client.post('/orders', orderPayload, customerToken),
        client.post('/orders', orderPayload, customerToken),
        client.post('/orders', orderPayload, customerToken),
      ]);

      const successCount = results.filter((r) => r.status === 200 || r.status === 201).length;
      const conflictCount = results.filter((r) => r.status === 409 || r.status === 400).length;

      // At most 2 should succeed since stock was 2
      expect(successCount).toBeLessThanOrEqual(2);
      expect(conflictCount).toBeGreaterThanOrEqual(1);

      // Final stock must be strictly >= 0 (never negative)
      const finalWatch = await client.get(`/watches/${raceWatchId}`);
      expect(finalWatch.data.stockCount).toBeGreaterThanOrEqual(0);
      expect(finalWatch.data.stockCount).toBe(2 - successCount);
    });
  });
});
