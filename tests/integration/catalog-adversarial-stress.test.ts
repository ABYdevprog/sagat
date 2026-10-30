import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/server/app';
import { getDb } from '../../src/server/db/connection';
import { seedDatabase } from '../../src/server/db/seed';

describe('Adversarial Stress Test: Catalog Filtering Engine & Edge Intersections', () => {
  beforeAll(async () => {
    const db = getDb();
    seedDatabase(db);
  });

  // =========================================================================
  // 1. Intersecting Multi-Faceted Query Combinations
  // =========================================================================
  describe('1. Intersecting Multi-Faceted Queries (Non-Empty Result Sets)', () => {
    it('STRESS-01: Intersects Movement + Strap Material + Price Range + Brand', async () => {
      // First find an existing automatic steel watch to craft realistic bounds
      const allRes = await request(app).get('/api/watches?limit=20');
      expect(allRes.status).toBe(200);
      const watches = allRes.body.watches;
      const match = watches.find((w: any) => w.movement === 'AUTOMATIC' && w.strapMaterial === 'STEEL');
      expect(match).toBeDefined();

      const minP = Math.max(0, match.priceTMT - 5000);
      const maxP = match.priceTMT + 5000;

      const res = await request(app).get(
        `/api/watches?movement=AUTOMATIC&strapMaterial=STEEL&brand=${encodeURIComponent(match.brand)}&minPrice=${minP}&maxPrice=${maxP}`
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches)).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
      expect(res.body.watches.length).toBe(res.body.total);

      for (const w of res.body.watches) {
        expect(w.movement).toBe('AUTOMATIC');
        expect(w.strapMaterial).toBe('STEEL');
        expect(w.brand.toLowerCase()).toBe(match.brand.toLowerCase());
        expect(w.priceTMT).toBeGreaterThanOrEqual(minP);
        expect(w.priceTMT).toBeLessThanOrEqual(maxP);
      }
    });

    it('STRESS-02: Intersects Category + Water Resistance + Case Diameter Range + InStock', async () => {
      const res = await request(app).get(
        '/api/watches?category=SPORTS&minWaterResistanceATM=10&minDiameter=38&maxDiameter=45&inStock=true'
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches)).toBe(true);
      for (const w of res.body.watches) {
        expect(w.category).toBe('SPORTS');
        expect(w.waterResistanceATM).toBeGreaterThanOrEqual(10);
        expect(w.caseDiameter).toBeGreaterThanOrEqual(38);
        expect(w.caseDiameter).toBeLessThanOrEqual(45);
        expect(w.stockCount).toBeGreaterThan(0);
      }
    });

    it('STRESS-03: Intersects Keyword Search with Facets and Sorting', async () => {
      const res = await request(app).get(
        '/api/watches?search=steel&movement=AUTOMATIC&sort=price_asc'
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches)).toBe(true);
      if (res.body.watches.length > 1) {
        for (let i = 0; i < res.body.watches.length - 1; i++) {
          expect(res.body.watches[i].priceTMT).toBeLessThanOrEqual(res.body.watches[i + 1].priceTMT);
          expect(res.body.watches[i].movement).toBe('AUTOMATIC');
        }
      }
    });
  });

  // =========================================================================
  // 2. Empty Result Sets Graceful Handling ({ watches: [], total: 0 }, HTTP 200)
  // =========================================================================
  describe('2. Empty Result Sets Graceful Degradation', () => {
    it('STRESS-EMPTY-01: Inverted price range (minPrice > maxPrice) returns empty set gracefully', async () => {
      const res = await request(app).get('/api/watches?minPrice=50000&maxPrice=1000');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.items).toEqual([]);
      expect(res.body.total).toBe(0);
      expect(res.body.totalPages).toBe(1);
      expect(res.body.facets.priceRange.minPriceTMT).toBe(0);
      expect(res.body.facets.priceRange.maxPriceTMT).toBe(0);
      expect(res.body.facets.caseDiameterRange.min).toBe(0);
      expect(res.body.facets.caseDiameterRange.max).toBe(0);
      expect(Object.keys(res.body.facets.movements).length).toBe(0);
      expect(Object.keys(res.body.facets.brands).length).toBe(0);
    });

    it('STRESS-EMPTY-02: Incompatible Movement + Brand returns empty set gracefully', async () => {
      // Rolex does not make Solar watches
      const res = await request(app).get('/api/watches?brand=Rolex&movement=SOLAR');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.items).toEqual([]);
      expect(res.body.total).toBe(0);
      expect(res.body.totalPages).toBe(1);
    });

    it('STRESS-EMPTY-03: Extreme out-of-range Case Diameter (100mm to 200mm)', async () => {
      const res = await request(app).get('/api/watches?minDiameter=100&maxDiameter=200');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
      expect(res.body.facets.caseDiameterRange.min).toBe(0);
      expect(res.body.facets.caseDiameterRange.max).toBe(0);
    });

    it('STRESS-EMPTY-04: Extreme Water Resistance requirement (min 9999 ATM)', async () => {
      const res = await request(app).get('/api/watches?minWaterResistanceATM=9999');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it('STRESS-EMPTY-05: Non-existent Strap Material', async () => {
      const res = await request(app).get('/api/watches?strapMaterial=UNOBTANIUM_CARBON_FIBER');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it('STRESS-EMPTY-06: Non-existent Brand with valid filters', async () => {
      const res = await request(app).get('/api/watches?brand=PhantomWatchmakers&movement=AUTOMATIC&strapMaterial=STEEL');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it('STRESS-EMPTY-07: Unmatched keyword search returns empty set gracefully', async () => {
      const res = await request(app).get('/api/watches?search=totally_fictional_unobtainable_watch_xyz123');

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it('STRESS-EMPTY-08: Highly constrained 5-way intersecting query with zero matches', async () => {
      // Quartz + Leather + Sports + Water Resistance >= 50 ATM + Price < 100 TMT
      const res = await request(app).get(
        '/api/watches?movement=QUARTZ&strapMaterial=LEATHER&category=SPORTS&minWaterResistanceATM=50&maxPrice=100'
      );

      expect(res.status).toBe(200);
      expect(res.body.watches).toEqual([]);
      expect(res.body.total).toBe(0);
    });
  });

  // =========================================================================
  // 3. Robustness & Adversarial Edge Cases
  // =========================================================================
  describe('3. Adversarial Edge Cases & Fuzz Inputs', () => {
    it('STRESS-EDGE-01: Handles SQL injection attempts in filters and search safely', async () => {
      const injectionPayloads = [
        "' OR '1'='1",
        "'; DROP TABLE watches; --",
        "1 UNION SELECT * FROM users --",
        "admin'--",
      ];

      for (const payload of injectionPayloads) {
        const res = await request(app).get(
          `/api/watches?search=${encodeURIComponent(payload)}&brand=${encodeURIComponent(payload)}`
        );
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.watches)).toBe(true);
      }
    });

    it('STRESS-EDGE-02: Handles non-numeric string values in numeric filters (NaN resistance)', async () => {
      const res = await request(app).get(
        '/api/watches?minPrice=not_a_number&maxPrice=invalid&minDiameter=abc&maxDiameter=xyz&minWaterResistanceATM=foo'
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches)).toBe(true);
    });

    it('STRESS-EDGE-03: Handles extreme pagination values (huge page, zero limit, negative page)', async () => {
      // Out of range high page
      const resHugePage = await request(app).get('/api/watches?page=999999&limit=10');
      expect(resHugePage.status).toBe(200);
      expect(resHugePage.body.watches).toEqual([]);
      expect(resHugePage.body.page).toBe(999999);

      // Negative page clamps to 1
      const resNegPage = await request(app).get('/api/watches?page=-10&limit=5');
      expect(resNegPage.status).toBe(200);
      expect(resNegPage.body.page).toBe(1);

      // Limit 0 or negative clamps to 1 or 20
      const resZeroLimit = await request(app).get('/api/watches?limit=0');
      expect(resZeroLimit.status).toBe(200);
      expect(resZeroLimit.body.limit).toBeGreaterThanOrEqual(1);

      // Huge limit clamps to 100
      const resHugeLimit = await request(app).get('/api/watches?limit=999999');
      expect(resHugeLimit.status).toBe(200);
      expect(resHugeLimit.body.limit).toBeLessThanOrEqual(100);
    });

    it('STRESS-EDGE-04: Handles array query parameters without crashing', async () => {
      // When repeated keys are passed, Express creates an array e.g. movement=['AUTOMATIC', 'QUARTZ']
      const res = await request(app).get('/api/watches?movement=AUTOMATIC&movement=QUARTZ&brand=Rolex&brand=Omega');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.watches)).toBe(true);
    });

    it('STRESS-EDGE-05: Handles non-ASCII / Unicode search queries (Turkmen, Russian)', async () => {
      const unicodeQueries = ['Ýaryş', 'sagady', 'Часы', 'Ашхабад', 'Şir', 'Garaşsyzlyk'];

      for (const query of unicodeQueries) {
        const res = await request(app).get(`/api/watches?search=${encodeURIComponent(query)}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.watches)).toBe(true);
        expect(typeof res.body.total).toBe('number');
      }
    });

    it('STRESS-EDGE-06: /api/watches/facets with zero-match filters returns empty facets without error', async () => {
      const res = await request(app).get('/api/watches/facets?brand=NonExistentBrand12345&category=LUXURY');

      expect(res.status).toBe(200);
      expect(res.body.movements).toEqual({});
      expect(res.body.brands).toEqual({});
      expect(res.body.priceRange.minPriceTMT).toBe(0);
      expect(res.body.priceRange.maxPriceTMT).toBe(0);
      expect(res.body.caseDiameterRange.min).toBe(0);
      expect(res.body.caseDiameterRange.max).toBe(0);
    });
  });
});
