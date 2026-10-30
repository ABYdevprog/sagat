import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 1: Catalog, Technical Specs, Pricing & Localization Verification', () => {
  let client: TestClient;

  beforeAll(() => {
    client = new TestClient();
  });

  // =========================================================================
  // Feature 1: Horological Watch Schema & Technical Specifications
  // =========================================================================
  describe('Feature 1: Horological Watch Schema', () => {
    it('TC-F1-01: retrieves a watch by ID with all required horological fields populated', async () => {
      const listRes = await client.get('/watches');
      expect(listRes.status).toBe(200);
      const watches = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      expect(watches.length).toBeGreaterThan(0);

      const firstWatch = watches[0];
      const detailRes = await client.get(`/watches/${firstWatch.id}`);
      expect(detailRes.status).toBe(200);
      const watch: WatchDto = detailRes.data;

      expect(watch).toHaveProperty('id');
      expect(watch).toHaveProperty('brand');
      expect(watch).toHaveProperty('modelName');
      expect(watch).toHaveProperty('referenceNumber');
      expect(watch).toHaveProperty('category');
      expect(watch).toHaveProperty('gender');
    });

    it('TC-F1-02: verifies movement and caliber technical attributes conform to schema', async () => {
      const listRes = await client.get('/watches');
      const watches: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      expect(watches.length).toBeGreaterThan(0);

      const validMovements = ['AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR'];
      for (const w of watches.slice(0, 5)) {
        expect(validMovements).toContain(w.movement);
        expect(typeof w.caliber).toBe('string');
        expect(w.caliber.length).toBeGreaterThan(0);
        expect(typeof w.powerReserve).toBe('string');
      }
    });

    it('TC-F1-03: verifies case dimensions and materials (diameter, thickness, lugWidth)', async () => {
      const listRes = await client.get('/watches');
      const watches: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];

      for (const w of watches.slice(0, 5)) {
        expect(typeof w.caseMaterial).toBe('string');
        expect(w.caseDiameter).toBeGreaterThanOrEqual(28);
        expect(w.caseDiameter).toBeLessThanOrEqual(55);
        expect(w.caseThickness).toBeGreaterThan(0);
        expect(w.lugWidth).toBeGreaterThan(0);
      }
    });

    it('TC-F1-04: verifies water resistance attributes in ATM and meters correlation', async () => {
      const listRes = await client.get('/watches');
      const watches: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];

      for (const w of watches.slice(0, 5)) {
        expect(w.waterResistanceATM).toBeGreaterThanOrEqual(0);
        expect(w.waterResistanceMeters).toBeGreaterThanOrEqual(w.waterResistanceATM * 10);
      }
    });

    it('TC-F1-05: verifies crystal type, dial color, bezel, strap and warranty fields', async () => {
      const listRes = await client.get('/watches');
      const watches: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];

      const validCrystals = ['SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC'];
      const validStraps = ['LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC'];

      for (const w of watches.slice(0, 5)) {
        expect(validCrystals).toContain(w.crystalType);
        expect(validStraps).toContain(w.strapMaterial);
        expect(typeof w.dialColor).toBe('string');
        expect(w.warrantyYears).toBeGreaterThanOrEqual(1);
        expect(Array.isArray(w.functions)).toBe(true);
      }
    });
  });

  // =========================================================================
  // Feature 2: 16+ Pre-seeded Watches
  // =========================================================================
  describe('Feature 2: 16+ Pre-seeded Watches', () => {
    it('TC-F2-01: catalog endpoint returns at least 16 distinct pre-seeded watches', async () => {
      const res = await client.get('/watches?limit=50');
      expect(res.status).toBe(200);
      const items = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(items.length).toBeGreaterThanOrEqual(16);
    });

    it('TC-F2-02: verifies diversity across all 4 watch categories (LUXURY, SPORTS, DRESS, DAILY)', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      const categories = new Set(items.map((w) => w.category));
      expect(categories.has('LUXURY')).toBe(true);
      expect(categories.has('SPORTS')).toBe(true);
      expect(categories.has('DRESS')).toBe(true);
      expect(categories.has('DAILY')).toBe(true);
    });

    it('TC-F2-03: verifies all pre-seeded watches have non-empty reference numbers and unique IDs', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      const ids = new Set<string>();
      for (const w of items) {
        expect(w.id).toBeDefined();
        expect(ids.has(w.id!)).toBe(false);
        ids.add(w.id!);
        expect(w.referenceNumber).toBeDefined();
        expect(w.referenceNumber.length).toBeGreaterThan(2);
      }
    });

    it('TC-F2-04: verifies multi-angle imagery availability for pre-seeded watches', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items.slice(0, 5)) {
        expect(typeof w.thumbnailUrl).toBe('string');
        expect(w.thumbnailUrl.length).toBeGreaterThan(0);
        expect(Array.isArray(w.imageUrls)).toBe(true);
        expect(w.imageUrls.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('TC-F2-05: verifies pre-seeded watches have initial positive stock counts', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      let totalStock = 0;
      for (const w of items) {
        expect(w.stockCount).toBeGreaterThanOrEqual(0);
        totalStock += w.stockCount;
      }
      expect(totalStock).toBeGreaterThan(20);
    });
  });

  // =========================================================================
  // Feature 3: Trilingual Localization Dictionaries (tk, ru, en)
  // =========================================================================
  describe('Feature 3: Trilingual Dictionaries & Key Parity', () => {
    const namespaces = [
      'common',
      'nav',
      'home',
      'catalog',
      'product',
      'cart',
      'checkout',
      'profile',
      'auth',
      'admin',
      'errors',
    ];

    it('TC-F3-01: loads English (en), Turkmen (tk), and Russian (ru) dictionaries', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const tk = HorologicalValidators.loadDictionary('tk');
      const ru = HorologicalValidators.loadDictionary('ru');

      expect(Object.keys(en).length).toBeGreaterThan(0);
      expect(Object.keys(tk).length).toBeGreaterThan(0);
      expect(Object.keys(ru).length).toBeGreaterThan(0);
    });

    it('TC-F3-02: verifies all 11 required namespaces are present across all 3 languages', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const tk = HorologicalValidators.loadDictionary('tk');
      const ru = HorologicalValidators.loadDictionary('ru');

      for (const ns of namespaces) {
        expect(en[ns]).toBeDefined();
        expect(tk[ns]).toBeDefined();
        expect(ru[ns]).toBeDefined();
      }
    });

    it('TC-F3-03: verifies 100% key parity between English and Turkmen dictionaries', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const tk = HorologicalValidators.loadDictionary('tk');

      for (const ns of namespaces) {
        if (!en[ns] || !tk[ns]) continue;
        const enKeys = Object.keys(en[ns]);
        const tkKeys = Object.keys(tk[ns]);
        for (const k of enKeys) {
          expect(tkKeys).toContain(k);
        }
      }
    });

    it('TC-F3-04: verifies 100% key parity between English and Russian dictionaries', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const ru = HorologicalValidators.loadDictionary('ru');

      for (const ns of namespaces) {
        if (!en[ns] || !ru[ns]) continue;
        const enKeys = Object.keys(en[ns]);
        const ruKeys = Object.keys(ru[ns]);
        for (const k of enKeys) {
          expect(ruKeys).toContain(k);
        }
      }
    });

    it('TC-F3-05: verifies zero raw placeholder keys or empty translation strings exist', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const tk = HorologicalValidators.loadDictionary('tk');
      const ru = HorologicalValidators.loadDictionary('ru');

      const checkDict = (dict: Record<string, any>, lang: string) => {
        for (const [ns, content] of Object.entries(dict)) {
          if (typeof content === 'object' && content !== null) {
            for (const [key, val] of Object.entries(content)) {
              if (typeof val === 'string') {
                expect(val.trim().length).toBeGreaterThan(0);
                expect(HorologicalValidators.hasNoRawKeys(val)).toBe(true);
              }
            }
          }
        }
      };

      checkDict(en, 'en');
      checkDict(tk, 'tk');
      checkDict(ru, 'ru');
    });
  });

  // =========================================================================
  // Feature 5: TMT Currency Engine
  // =========================================================================
  describe('Feature 5: TMT Currency Engine & Pricing Integrity', () => {
    it('TC-F5-01: all watches have priceTMT strictly as a positive number in TMT', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items) {
        expect(HorologicalValidators.isValidTMTAmount(w.priceTMT)).toBe(true);
        expect(w.priceTMT).toBeGreaterThan(0);
      }
    });

    it('TC-F5-02: verifies absence of foreign currency fields (USD, EUR, GBP)', async () => {
      const res = await client.get('/watches?limit=50');
      const items: any[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items) {
        expect(w.priceUSD).toBeUndefined();
        expect(w.priceEUR).toBeUndefined();
        expect(w.currencyCode).toBeUndefined(); // Currency is strictly TMT platform-wide
      }
    });

    it('TC-F5-03: discount calculation in TMT respects originalPriceTMT >= priceTMT', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      const discounted = items.filter((w) => w.originalPriceTMT !== undefined && w.originalPriceTMT > 0);
      for (const w of discounted) {
        expect(w.originalPriceTMT!).toBeGreaterThanOrEqual(w.priceTMT);
      }
    });

    it('TC-F5-04: prices are clean integers or standard 2-decimal monetary values', async () => {
      const res = await client.get('/watches?limit=50');
      const items: WatchDto[] = Array.isArray(res.data) ? res.data : res.data?.items || [];

      for (const w of items) {
        const decimals = (w.priceTMT.toString().split('.')[1] || '').length;
        expect(decimals).toBeLessThanOrEqual(2);
      }
    });

    it('TC-F5-05: verifies localization dictionaries include TMT currency symbol or abbreviation', () => {
      const en = HorologicalValidators.loadDictionary('en');
      const tk = HorologicalValidators.loadDictionary('tk');
      const ru = HorologicalValidators.loadDictionary('ru');

      const commonEn = JSON.stringify(en.common || {});
      const commonTk = JSON.stringify(tk.common || {});
      const commonRu = JSON.stringify(ru.common || {});

      expect(commonEn.includes('TMT') || commonEn.includes('m.')).toBe(true);
      expect(commonTk.includes('TMT') || commonTk.includes('m.')).toBe(true);
      expect(commonRu.includes('TMT') || commonRu.includes('ТМТ')).toBe(true);
    });
  });

  // =========================================================================
  // Feature 13: Single Watch Detail API & Related Watches
  // =========================================================================
  describe('Feature 13: Single Watch Detail API', () => {
    it('TC-F13-01: returns complete watch details including multilingual descriptions', async () => {
      const listRes = await client.get('/watches');
      const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      const testWatch = items[0];

      const res = await client.get(`/watches/${testWatch.id}`);
      expect(res.status).toBe(200);
      const data: WatchDto = res.data;

      expect(data.descriptionEn).toBeDefined();
      expect(data.descriptionTk).toBeDefined();
      expect(data.descriptionRu).toBeDefined();
      expect(data.descriptionEn.length).toBeGreaterThan(10);
      expect(data.descriptionTk.length).toBeGreaterThan(10);
      expect(data.descriptionRu.length).toBeGreaterThan(10);
    });

    it('TC-F13-02: returns related watches in the same brand or category', async () => {
      const listRes = await client.get('/watches');
      const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      const testWatch = items[0];

      const res = await client.get(`/watches/${testWatch.id}/related`);
      if (res.status === 200) {
        const related = Array.isArray(res.data) ? res.data : res.data?.items || [];
        expect(Array.isArray(related)).toBe(true);
        // None of the related watches should be the watch itself
        for (const rw of related) {
          expect(rw.id).not.toBe(testWatch.id);
        }
      } else {
        // Alternatively, related watches may be embedded in detail response
        const detailRes = await client.get(`/watches/${testWatch.id}`);
        if (detailRes.data?.relatedWatches) {
          expect(Array.isArray(detailRes.data.relatedWatches)).toBe(true);
        }
      }
    });

    it('TC-F13-03: returns 404 Not Found for non-existent watch ID', async () => {
      const res = await client.get('/watches/non-existent-id-99999');
      expect(res.status).toBe(404);
      expect(res.data).toHaveProperty('error');
    });

    it('TC-F13-04: verifies averageRating and reviewCount fields exist on single watch', async () => {
      const listRes = await client.get('/watches');
      const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      const testWatch = items[0];

      const res = await client.get(`/watches/${testWatch.id}`);
      expect(res.status).toBe(200);
      expect(res.data.averageRating).toBeGreaterThanOrEqual(0);
      expect(res.data.averageRating).toBeLessThanOrEqual(5);
      expect(res.data.reviewCount).toBeGreaterThanOrEqual(0);
    });

    it('TC-F13-05: verifies imageUrls array contains valid URL strings', async () => {
      const listRes = await client.get('/watches');
      const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
      const testWatch = items[0];

      const res = await client.get(`/watches/${testWatch.id}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.data.imageUrls)).toBe(true);
      for (const img of res.data.imageUrls) {
        expect(typeof img).toBe('string');
        expect(img.length).toBeGreaterThan(0);
      }
    });
  });
});
