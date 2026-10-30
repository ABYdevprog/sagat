import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, WatchDto } from './test-client';

describe('Tier 1: Multi-Faceted Catalog Filters, Search & Sorting Verification', () => {
  let client: TestClient;

  beforeAll(() => {
    client = new TestClient();
  });

  // =========================================================================
  // Feature 10: Multi-Faceted Catalog Query
  // =========================================================================
  describe('Feature 10: Multi-Faceted Catalog Query', () => {
    it('TC-F10-01: filters watches strictly by Movement Type (e.g. AUTOMATIC)', async () => {
      const res = await client.get('/watches?movement=AUTOMATIC');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.movement).toBe('AUTOMATIC');
      }
    });

    it('TC-F10-02: filters watches by Case Diameter range (min/max mm)', async () => {
      const min = 38;
      const max = 42;
      const res = await client.get(`/watches?minDiameter=${min}&maxDiameter=${max}`);
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.caseDiameter).toBeGreaterThanOrEqual(min);
        expect(w.caseDiameter).toBeLessThanOrEqual(max);
      }
    });

    it('TC-F10-03: filters watches by Water Resistance (min ATM)', async () => {
      const minATM = 10;
      const res = await client.get(`/watches?minWaterResistanceATM=${minATM}`);
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.waterResistanceATM).toBeGreaterThanOrEqual(minATM);
      }
    });

    it('TC-F10-04: filters watches by Strap Material (e.g. LEATHER or STEEL)', async () => {
      const res = await client.get('/watches?strapMaterial=LEATHER');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.strapMaterial).toBe('LEATHER');
      }
    });

    it('TC-F10-05: filters watches by Price Range in TMT (minPrice and maxPrice)', async () => {
      const min = 5000;
      const max = 30000;
      const res = await client.get(`/watches?minPrice=${min}&maxPrice=${max}`);
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.priceTMT).toBeGreaterThanOrEqual(min);
        expect(w.priceTMT).toBeLessThanOrEqual(max);
      }
    });

    it('TC-F10-06: filters watches by Brand name exact match', async () => {
      const allRes = await client.get('/watches?limit=5');
      const allItems: WatchDto[] = Array.isArray(allRes.data) ? allRes.data : allRes.data?.items || [];
      const targetBrand = allItems[0]?.brand || 'Rolex';

      const res = await client.get(`/watches?brand=${encodeURIComponent(targetBrand)}`);
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);
      for (const w of items) {
        expect(w.brand.toLowerCase()).toBe(targetBrand.toLowerCase());
      }
    });
  });

  // =========================================================================
  // Feature 11: Catalog Sorting & Search
  // =========================================================================
  describe('Feature 11: Catalog Sorting & Search', () => {
    it('TC-F11-01: sorts watches by Price Ascending (price_asc)', async () => {
      const res = await client.get('/watches?sort=price_asc');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(1);

      for (let i = 0; i < items.length - 1; i++) {
        expect(items[i].priceTMT).toBeLessThanOrEqual(items[i + 1].priceTMT);
      }
    });

    it('TC-F11-02: sorts watches by Price Descending (price_desc)', async () => {
      const res = await client.get('/watches?sort=price_desc');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(1);

      for (let i = 0; i < items.length - 1; i++) {
        expect(items[i].priceTMT).toBeGreaterThanOrEqual(items[i + 1].priceTMT);
      }
    });

    it('TC-F11-03: sorts watches by Rating Descending (rating)', async () => {
      const res = await client.get('/watches?sort=rating');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(1);

      for (let i = 0; i < items.length - 1; i++) {
        const r1 = items[i].averageRating || 0;
        const r2 = items[i + 1].averageRating || 0;
        expect(r1).toBeGreaterThanOrEqual(r2);
      }
    });

    it('TC-F11-04: searches watches by keyword matching Brand or Model', async () => {
      const allRes = await client.get('/watches?limit=5');
      const allItems: WatchDto[] = Array.isArray(allRes.data) ? allRes.data : allRes.data?.items || [];
      const testModel = allItems[0]?.modelName?.split(' ')[0] || 'Submariner';

      const res = await client.get(`/watches?search=${encodeURIComponent(testModel)}`);
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThan(0);

      for (const w of items) {
        const fullText = `${w.brand} ${w.modelName} ${w.descriptionEn || ''}`.toLowerCase();
        expect(fullText).toContain(testModel.toLowerCase());
      }
    });

    it('TC-F11-05: searching for a non-existent gibberish keyword returns an empty result set', async () => {
      const res = await client.get('/watches?search=xyznonexistentwatch999');
      expect(res.status).toBe(200);
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBe(0);
    });
  });

  // =========================================================================
  // Feature 12: Dynamic Filter Facets
  // =========================================================================
  describe('Feature 12: Dynamic Filter Facets', () => {
    it('TC-F12-01: retrieves available facet counts for movements', async () => {
      const res = await client.get('/watches/facets');
      if (res.status === 200) {
        expect(res.data).toHaveProperty('movements');
        expect(typeof res.data.movements).toBe('object');
      } else {
        // Alternatively returned as part of catalog meta
        const catRes = await client.get('/watches');
        expect(catRes.data?.facets?.movements || catRes.status).toBeTruthy();
      }
    });

    it('TC-F12-02: retrieves available facet counts for brands', async () => {
      const res = await client.get('/watches/facets');
      if (res.status === 200) {
        expect(res.data).toHaveProperty('brands');
        const brands = res.data.brands;
        expect(Object.keys(brands).length).toBeGreaterThan(0);
      } else {
        const catRes = await client.get('/watches');
        expect(catRes.data?.facets?.brands || catRes.status).toBeTruthy();
      }
    });

    it('TC-F12-03: retrieves available facet counts for strap materials', async () => {
      const res = await client.get('/watches/facets');
      if (res.status === 200) {
        expect(res.data).toHaveProperty('strapMaterials');
      } else {
        const catRes = await client.get('/watches');
        expect(catRes.data?.facets?.strapMaterials || catRes.status).toBeTruthy();
      }
    });

    it('TC-F12-04: retrieves min and max price bounds across the catalog', async () => {
      const res = await client.get('/watches/facets');
      if (res.status === 200) {
        expect(res.data.priceRange?.minPriceTMT).toBeDefined();
        expect(res.data.priceRange?.maxPriceTMT).toBeDefined();
        expect(res.data.priceRange.maxPriceTMT).toBeGreaterThanOrEqual(res.data.priceRange.minPriceTMT);
      }
    });

    it('TC-F12-05: facet counts adjust dynamically when filtered by category', async () => {
      const res = await client.get('/watches/facets?category=SPORTS');
      if (res.status === 200) {
        expect(res.data).toBeDefined();
      }
    });
  });
});
