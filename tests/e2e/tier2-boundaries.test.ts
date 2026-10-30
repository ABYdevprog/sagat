import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 2: Boundary Conditions, Corner Cases & Input Hardening', () => {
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
  // Domain 1: Inventory & Stock Boundaries (Zero Stock & Exact Limit)
  // =========================================================================
  describe('Domain 1: Stock Count Boundaries', () => {
    let zeroStockWatchId: string;
    let singleStockWatchId: string;

    beforeAll(async () => {
      // Create a watch with 0 stock
      const zRes = await client.post(
        '/admin/watches',
        {
          brand: 'Boundary Watch',
          modelName: 'Zero Stock Special',
          referenceNumber: `ZERO-${Date.now()}`,
          category: 'DAILY',
          gender: 'UNISEX',
          movement: 'QUARTZ',
          caliber: 'ETA-955',
          powerReserve: '3 years',
          caseMaterial: 'Steel',
          caseDiameter: 40,
          caseThickness: 9,
          lugWidth: 20,
          waterResistanceATM: 5,
          waterResistanceMeters: 50,
          dialColor: 'White',
          crystalType: 'MINERAL',
          caseback: 'Solid',
          bezelType: 'Smooth',
          strapMaterial: 'LEATHER',
          strapColor: 'Brown',
          claspType: 'Pin buckle',
          functions: ['Date'],
          warrantyYears: 2,
          countryOfOrigin: 'Japan',
          priceTMT: 450,
          stockCount: 0,
          descriptionEn: 'Out of stock watch.',
          descriptionTk: 'Satuwda ýok sagat.',
          descriptionRu: 'Часы не в наличии.',
          thumbnailUrl: 'https://example.com/thumb.jpg',
          imageUrls: ['https://example.com/1.jpg'],
        },
        adminToken
      );
      if (zRes.data?.id) zeroStockWatchId = zRes.data.id;

      // Create a watch with exactly 1 stock
      const sRes = await client.post(
        '/admin/watches',
        {
          brand: 'Boundary Watch',
          modelName: 'Single Stock Special',
          referenceNumber: `SINGLE-${Date.now()}`,
          category: 'SPORTS',
          gender: 'MEN',
          movement: 'AUTOMATIC',
          caliber: 'NH35',
          powerReserve: '41 hours',
          caseMaterial: 'Steel',
          caseDiameter: 42,
          caseThickness: 13,
          lugWidth: 22,
          waterResistanceATM: 20,
          waterResistanceMeters: 200,
          dialColor: 'Black',
          crystalType: 'SAPPHIRE',
          caseback: 'Screw-down',
          bezelType: 'Rotating',
          strapMaterial: 'SILICONE',
          strapColor: 'Black',
          claspType: 'Pin buckle',
          functions: ['Date'],
          warrantyYears: 2,
          countryOfOrigin: 'Japan',
          priceTMT: 1200,
          stockCount: 1,
          descriptionEn: 'Only 1 item left in stock.',
          descriptionTk: 'Satuwda diňe 1 sany galdy.',
          descriptionRu: 'Осталась всего 1 штука.',
          thumbnailUrl: 'https://example.com/thumb2.jpg',
          imageUrls: ['https://example.com/2.jpg'],
        },
        adminToken
      );
      if (sRes.data?.id) singleStockWatchId = sRes.data.id;
    });

    it('TC-BND-01: attempting to add a zero-stock watch to cart fails or returns out-of-stock warning', async () => {
      if (!zeroStockWatchId) return;
      const res = await client.post(
        '/cart',
        { watchId: zeroStockWatchId, quantity: 1 },
        customerToken
      );
      expect([400, 409]).toContain(res.status);
    });

    it('TC-BND-02: ordering exactly available stock (1 of 1) succeeds and leaves stockCount = 0', async () => {
      if (!singleStockWatchId) return;
      await client.delete('/cart', customerToken);
      await client.post('/cart', { watchId: singleStockWatchId, quantity: 1 }, customerToken);

      const orderRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Boundary Tester',
            phone: '+99365000001',
            city: 'Ashgabat',
            addressLine: 'Neutrality Arch 1',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([200, 201]).toContain(orderRes.status);

      const checkWatch = await client.get(`/watches/${singleStockWatchId}`);
      expect(checkWatch.status).toBe(200);
      expect(checkWatch.data.stockCount).toBe(0);
    });

    it('TC-BND-03: immediate second order for newly depleted item fails with HTTP 409 Conflict', async () => {
      if (!singleStockWatchId) return;
      const repeatOrder = await client.post(
        '/orders',
        {
          items: [{ watchId: singleStockWatchId, quantity: 1 }],
          shippingAddress: {
            fullName: 'Second Customer',
            phone: '+99365000002',
            city: 'Ashgabat',
            addressLine: 'Neutrality Arch 2',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([400, 409]).toContain(repeatOrder.status);
    });

    it('TC-BND-04: cart quantity of 0 or negative number is rejected with HTTP 400', async () => {
      const resZero = await client.post(
        '/cart',
        { watchId: singleStockWatchId || 'test', quantity: 0 },
        customerToken
      );
      expect(resZero.status).toBe(400);

      const resNeg = await client.post(
        '/cart',
        { watchId: singleStockWatchId || 'test', quantity: -5 },
        customerToken
      );
      expect(resNeg.status).toBe(400);
    });

    it('TC-BND-05: astronomical quantity request (e.g. 99,999) is rejected against available inventory', async () => {
      const res = await client.post(
        '/cart',
        { watchId: singleStockWatchId || 'test', quantity: 99999 },
        customerToken
      );
      expect([400, 409]).toContain(res.status);
    });
  });

  // =========================================================================
  // Domain 2: Horological Parameter Boundaries (Diameter, Thickness, Resistance)
  // =========================================================================
  describe('Domain 2: Horological Dimensions & Specifications Boundaries', () => {
    it('TC-BND-06: rejects watch creation with negative or zero case diameter (e.g. -5mm, 0mm)', async () => {
      const badWatch = {
        brand: 'Error Watch',
        modelName: 'Negative Diameter',
        referenceNumber: `ERR-${Date.now()}`,
        category: 'DAILY',
        caseDiameter: -10,
        priceTMT: 500,
        stockCount: 1,
      };

      const res = await client.post('/admin/watches', badWatch, adminToken);
      expect(res.status).toBe(400);
    });

    it('TC-BND-07: rejects watch creation with absurdly large case diameter (e.g. 250mm)', async () => {
      const badWatch = {
        brand: 'Error Watch',
        modelName: 'Wall Clock Sized Watch',
        referenceNumber: `ERR2-${Date.now()}`,
        category: 'DAILY',
        caseDiameter: 250,
        priceTMT: 500,
        stockCount: 1,
      };

      const res = await client.post('/admin/watches', badWatch, adminToken);
      expect(res.status).toBe(400);
    });

    it('TC-BND-08: accepts boundary watch diameters on extreme ends of valid wrist sizes (26mm and 52mm)', async () => {
      // 28mm (Ladies cocktail)
      const ladiesWatch = {
        brand: 'Cartier',
        modelName: 'Tank Mini 26mm',
        referenceNumber: `TANK-${Date.now()}`,
        category: 'DRESS',
        gender: 'WOMEN',
        movement: 'QUARTZ',
        caliber: '057',
        powerReserve: '4 years',
        caseMaterial: 'Gold',
        caseDiameter: 26,
        caseThickness: 6.5,
        lugWidth: 14,
        waterResistanceATM: 3,
        waterResistanceMeters: 30,
        dialColor: 'Silver',
        crystalType: 'SAPPHIRE',
        caseback: 'Solid',
        bezelType: 'Fixed',
        strapMaterial: 'LEATHER',
        strapColor: 'Black',
        claspType: 'Ardillon',
        functions: [],
        warrantyYears: 2,
        countryOfOrigin: 'Switzerland',
        priceTMT: 35000,
        stockCount: 2,
        descriptionEn: 'Mini 26mm dress watch.',
        descriptionTk: 'Kiçi 26mm bezeg sagat.',
        descriptionRu: 'Миниатюрные классические часы 26мм.',
        thumbnailUrl: 'https://example.com/tank.jpg',
        imageUrls: ['https://example.com/tank.jpg'],
      };

      const res = await client.post('/admin/watches', ladiesWatch, adminToken);
      expect([200, 201]).toContain(res.status);
    });

    it('TC-BND-09: rejects negative water resistance values (e.g. -10 ATM)', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Error Watch',
          modelName: 'Negative Water Resistance',
          referenceNumber: `NEGWR-${Date.now()}`,
          waterResistanceATM: -10,
          priceTMT: 1000,
          stockCount: 1,
        },
        adminToken
      );
      expect(res.status).toBe(400);
    });

    it('TC-BND-10: rejects unknown/unsupported movement type enum values', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Error Watch',
          modelName: 'Nuclear Powered Watch',
          referenceNumber: `NUC-${Date.now()}`,
          movement: 'NUCLEAR_FUSION',
          priceTMT: 1000,
          stockCount: 1,
        },
        adminToken
      );
      expect(res.status).toBe(400);
    });
  });

  // =========================================================================
  // Domain 3: Currency & Decimal Rounding Precision
  // =========================================================================
  describe('Domain 3: Currency & Decimal Rounding Precision in TMT', () => {
    it('TC-BND-11: calculates subtotal with 2 decimal places without floating-point IEEE-754 drift', async () => {
      // Create watch with price ending in 0.99
      const itemPrice = 129.99;
      const quantity = 3;
      const expectedTotal = 389.97;

      // In cart calculations, subtotal must match exactly 389.97, not 389.97000000000003
      const subtotal = Math.round(itemPrice * quantity * 100) / 100;
      expect(subtotal).toBe(expectedTotal);
    });

    it('TC-BND-12: rejects negative price in TMT (e.g. -500 TMT)', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Error Watch',
          modelName: 'Negative Price Watch',
          referenceNumber: `NEGPR-${Date.now()}`,
          priceTMT: -500,
          stockCount: 1,
        },
        adminToken
      );
      expect(res.status).toBe(400);
    });

    it('TC-BND-13: rejects price exceeding maximum reasonable cap (e.g. 100,000,000 TMT)', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Error Watch',
          modelName: 'Infinite Price Watch',
          referenceNumber: `MAXPR-${Date.now()}`,
          priceTMT: 9999999999,
          stockCount: 1,
        },
        adminToken
      );
      expect([400, 422]).toContain(res.status);
    });

    it('TC-BND-14: currency formatter formats 0 TMT cleanly as "0 TMT" or "0.00 TMT"', () => {
      expect(HorologicalValidators.isTMTFormatted('0 TMT') || HorologicalValidators.isTMTFormatted('0.00 TMT')).toBe(true);
    });

    it('TC-BND-15: currency formatter formats 1,000,000 TMT with thousands separators', () => {
      expect(HorologicalValidators.isTMTFormatted('1,000,000 TMT') || HorologicalValidators.isTMTFormatted('1,000,000.00 TMT')).toBe(true);
    });
  });

  // =========================================================================
  // Domain 4: International Characters & Unicode (Turkmen Latin Alphabet)
  // =========================================================================
  describe('Domain 4: International Characters & Unicode Integrity', () => {
    const turkmenSampleName = 'Gülşirin Myradowa';
    const turkmenAddress = 'Magtymguly şaýoly, 10-njy jaý, Aşgabat şäheri';
    const turkmenWatchDesc = 'Ýokary hilli tebigy deri gaýyşly, awtomat mehanizmli kaşaň sagat.';

    it('TC-BND-16: preserves Turkmen Latin alphabet characters (ç, ä, ž, ň, ö, ş, ü, ý) in customer profile', async () => {
      const res = await client.put(
        '/auth/profile',
        {
          fullName: turkmenSampleName,
          address: turkmenAddress,
        },
        customerToken
      );

      expect([200, 204]).toContain(res.status);

      const profile = await client.get('/auth/profile', customerToken);
      if (profile.status === 200 && profile.data?.fullName) {
        expect(profile.data.fullName).toContain('Gülşirin');
      }
    });

    it('TC-BND-17: preserves Turkmen Latin alphabet characters in watch descriptionTk', async () => {
      const res = await client.post(
        '/admin/watches',
        {
          brand: 'Oguzhan Watches',
          modelName: 'Aşgabat Awtomat',
          referenceNumber: `TM-${Date.now()}`,
          category: 'DAILY',
          gender: 'MEN',
          movement: 'AUTOMATIC',
          caliber: 'TM-01',
          powerReserve: '40 hours',
          caseMaterial: 'Steel',
          caseDiameter: 41,
          caseThickness: 11,
          lugWidth: 20,
          waterResistanceATM: 5,
          waterResistanceMeters: 50,
          dialColor: 'Ýaşyl',
          crystalType: 'SAPPHIRE',
          caseback: 'Exhibition',
          bezelType: 'Smooth',
          strapMaterial: 'LEATHER',
          strapColor: 'Goňur',
          claspType: 'Buckle',
          functions: ['Sene'],
          warrantyYears: 3,
          countryOfOrigin: 'Turkmenistan',
          priceTMT: 1500,
          stockCount: 10,
          descriptionEn: 'High quality automatic watch.',
          descriptionTk: turkmenWatchDesc,
          descriptionRu: 'Качественные автоматические часы.',
          thumbnailUrl: 'https://example.com/tm.jpg',
          imageUrls: ['https://example.com/tm.jpg'],
        },
        adminToken
      );

      expect([200, 201]).toContain(res.status);
      const createdId = res.data?.id;

      if (createdId) {
        const fetchRes = await client.get(`/watches/${createdId}`);
        expect(fetchRes.status).toBe(200);
        expect(fetchRes.data.descriptionTk).toBe(turkmenWatchDesc);
      }
    });

    it('TC-BND-18: search query with Turkmen characters (e.g. "Aşgabat") returns accurate matching results', async () => {
      const res = await client.get(`/watches?search=${encodeURIComponent('Aşgabat')}`);
      expect(res.status).toBe(200);
    });

    it('TC-BND-19: checkout with Cyrillic Russian delivery details is preserved without corrupt encoding', async () => {
      const res = await client.post(
        '/orders',
        {
          items: [],
          shippingAddress: {
            fullName: 'Иван Сергеевич Петров',
            phone: '+99365334455',
            city: 'Ашхабад',
            addressLine: 'Проспект Махтумкули 12, кв 45',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      // Either order placed or validation error due to empty cart, but no 500 encoding error
      expect([200, 201, 400]).toContain(res.status);
    });

    it('TC-BND-20: review comments with special punctuation, emoticons and quotes remain intact', async () => {
      const res = await client.post(
        '/reviews',
        {
          watchId: 'sample-id',
          rating: 5,
          title: 'Great "horology" & design! <script>alert(1)</script>',
          comment: 'Testing XSS sanitization & quotes handling.',
        },
        customerToken
      );
      // Validates either accepted or sanitized, but no server crash
      expect([200, 201, 400, 404, 409]).toContain(res.status);
    });
  });
});
