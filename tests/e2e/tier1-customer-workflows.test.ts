import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 1: Customer Workflows (Auth, Profile, Wishlist, Reviews, Cart)', () => {
  let client: TestClient;
  let customerToken: string;
  let sampleWatchId: string;

  beforeAll(async () => {
    client = new TestClient();

    // Login as seeded customer
    const loginRes = await client.loginAsCustomer();
    if (loginRes.token) {
      customerToken = loginRes.token;
    }

    // Retrieve sample watch ID
    const watchRes = await client.get('/watches?limit=1');
    const items = Array.isArray(watchRes.data) ? watchRes.data : watchRes.data?.items || [];
    if (items.length > 0) {
      sampleWatchId = items[0].id;
    }
  });

  // =========================================================================
  // Feature 7: User Registration & Login
  // =========================================================================
  describe('Feature 7: User Registration & Login', () => {
    const uniqueEmail = `test_customer_${Date.now()}@sagat.tm`;
    const password = 'SecurePassword123!';

    it('TC-F7-01: successfully registers a new customer with valid credentials', async () => {
      const regRes = await client.post('/auth/register', {
        email: uniqueEmail,
        password: password,
        fullName: 'Aman Myradow',
        phone: '+99361234567',
      });

      expect([200, 201]).toContain(regRes.status);
      expect(regRes.data).toHaveProperty('token');
      expect(regRes.data.user?.email).toBe(uniqueEmail.toLowerCase());
      expect(regRes.data.user?.role).toBe('CUSTOMER');
    });

    it('TC-F7-02: rejects registration with already registered email (HTTP 409 or 400)', async () => {
      const dupRes = await client.post('/auth/register', {
        email: uniqueEmail,
        password: password,
        fullName: 'Duplicate User',
      });

      expect([400, 409]).toContain(dupRes.status);
      expect(dupRes.data).toHaveProperty('error');
    });

    it('TC-F7-03: rejects registration with invalid/short password', async () => {
      const weakRes = await client.post('/auth/register', {
        email: `weak_${Date.now()}@sagat.tm`,
        password: '123',
        fullName: 'Weak Password User',
      });

      expect(weakRes.status).toBe(400);
      expect(weakRes.data).toHaveProperty('error');
    });

    it('TC-F7-04: authenticates registered user and returns valid JWT token', async () => {
      const loginRes = await client.post('/auth/login', {
        email: uniqueEmail,
        password: password,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.data).toHaveProperty('token');
      expect(typeof loginRes.data.token).toBe('string');
      expect(loginRes.data.token.length).toBeGreaterThan(20);
    });

    it('TC-F7-05: rejects login with incorrect password (HTTP 401)', async () => {
      const badLogin = await client.post('/auth/login', {
        email: uniqueEmail,
        password: 'WrongPassword!',
      });

      expect(badLogin.status).toBe(401);
      expect(badLogin.data).toHaveProperty('error');
    });
  });

  // =========================================================================
  // Feature 8: Customer Profile & Order History
  // =========================================================================
  describe('Feature 8: Customer Profile & Orders', () => {
    it('TC-F8-01: retrieves currently authenticated customer profile', async () => {
      const res = await client.get('/auth/profile', customerToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('email');
      expect(res.data.email).toBe('customer@sagat.tm');
    });

    it('TC-F8-02: updates customer profile details (fullName, phone, address)', async () => {
      const updatedName = 'Serdar Updated';
      const res = await client.put(
        '/auth/profile',
        {
          fullName: updatedName,
          phone: '+99365112233',
          address: 'Magtymguly Avenue 45, Ashgabat',
        },
        customerToken
      );

      expect([200, 204]).toContain(res.status);
      if (res.status === 200 && res.data?.fullName) {
        expect(res.data.fullName).toBe(updatedName);
      }
    });

    it('TC-F8-03: fetches customer personal order history', async () => {
      const res = await client.get('/orders/my-orders', customerToken);
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        expect(Array.isArray(res.data)).toBe(true);
      }
    });

    it('TC-F8-04: unauthenticated profile request returns HTTP 401', async () => {
      const res = await client.get('/auth/profile');
      expect(res.status).toBe(401);
    });

    it('TC-F8-05: profile response does not expose hashed passwords or sensitive secrets', async () => {
      const res = await client.get('/auth/profile', customerToken);
      expect(res.status).toBe(200);
      expect(res.data.password).toBeUndefined();
      expect(res.data.passwordHash).toBeUndefined();
    });
  });

  // =========================================================================
  // Feature 14: Wishlist API
  // =========================================================================
  describe('Feature 14: Wishlist API', () => {
    it('TC-F14-01: adds a watch to customer favorites / wishlist', async () => {
      const res = await client.post('/wishlist', { watchId: sampleWatchId }, customerToken);
      expect([200, 201]).toContain(res.status);
    });

    it('TC-F14-02: retrieves customer wishlist containing the added watch', async () => {
      const res = await client.get('/wishlist', customerToken);
      expect(res.status).toBe(200);
      const items = Array.isArray(res.data) ? res.data : res.data?.items || [];
      const match = items.find((item: any) => item.watchId === sampleWatchId || item.id === sampleWatchId);
      expect(match).toBeDefined();
    });

    it('TC-F14-03: duplicate add to wishlist is idempotent or handled cleanly', async () => {
      const res = await client.post('/wishlist', { watchId: sampleWatchId }, customerToken);
      expect([200, 201, 409]).toContain(res.status);
    });

    it('TC-F14-04: removes watch from wishlist', async () => {
      const res = await client.delete(`/wishlist/${sampleWatchId}`, customerToken);
      expect([200, 204]).toContain(res.status);

      // Verify removed
      const checkRes = await client.get('/wishlist', customerToken);
      const items = Array.isArray(checkRes.data) ? checkRes.data : checkRes.data?.items || [];
      const match = items.find((item: any) => item.watchId === sampleWatchId || item.id === sampleWatchId);
      expect(match).toBeUndefined();
    });

    it('TC-F14-05: unauthenticated wishlist access returns HTTP 401', async () => {
      const res = await client.get('/wishlist');
      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // Feature 15: Customer Reviews & Ratings
  // =========================================================================
  describe('Feature 15: Customer Reviews & Ratings', () => {
    it('TC-F15-01: submits a valid 5-star customer review with comment', async () => {
      const res = await client.post(
        '/reviews',
        {
          watchId: sampleWatchId,
          rating: 5,
          title: 'Masterpiece of horology',
          comment: 'Incredible finish, accurate caliber, and comfortable leather strap.',
        },
        customerToken
      );

      expect([200, 201, 409]).toContain(res.status); // 409 if already reviewed in previous run
    });

    it('TC-F15-02: retrieves reviews for the watch including submitted review', async () => {
      const res = await client.get(`/reviews?watchId=${sampleWatchId}`);
      expect(res.status).toBe(200);
      const reviews = Array.isArray(res.data) ? res.data : res.data?.items || [];
      expect(reviews.length).toBeGreaterThanOrEqual(1);

      const r = reviews[0];
      expect(r).toHaveProperty('rating');
      expect(r.rating).toBeGreaterThanOrEqual(1);
      expect(r.rating).toBeLessThanOrEqual(5);
    });

    it('TC-F15-03: rejects review with rating out of bounds (> 5 or < 1)', async () => {
      const highRes = await client.post(
        '/reviews',
        {
          watchId: sampleWatchId,
          rating: 6,
          comment: 'Invalid 6 stars',
        },
        customerToken
      );
      expect(highRes.status).toBe(400);

      const lowRes = await client.post(
        '/reviews',
        {
          watchId: sampleWatchId,
          rating: 0,
          comment: 'Invalid 0 stars',
        },
        customerToken
      );
      expect(lowRes.status).toBe(400);
    });

    it('TC-F15-04: updates watch averageRating and reviewCount after review submission', async () => {
      const watchRes = await client.get(`/watches/${sampleWatchId}`);
      expect(watchRes.status).toBe(200);
      expect(watchRes.data.reviewCount).toBeGreaterThanOrEqual(1);
      expect(watchRes.data.averageRating).toBeGreaterThanOrEqual(1);
    });

    it('TC-F15-05: prevents duplicate reviews from same customer on same watch', async () => {
      const res = await client.post(
        '/reviews',
        {
          watchId: sampleWatchId,
          rating: 4,
          comment: 'Second review attempt',
        },
        customerToken
      );

      expect([400, 409]).toContain(res.status);
    });
  });

  // =========================================================================
  // Feature 16: Persistent Cart API
  // =========================================================================
  describe('Feature 16: Persistent Cart API', () => {
    it('TC-F16-01: adds item to shopping cart with specified quantity', async () => {
      const res = await client.post(
        '/cart',
        {
          watchId: sampleWatchId,
          quantity: 1,
        },
        customerToken
      );

      expect([200, 201]).toContain(res.status);
    });

    it('TC-F16-02: retrieves cart with calculated subtotal in TMT', async () => {
      const res = await client.get('/cart', customerToken);
      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('items');
      expect(Array.isArray(res.data.items)).toBe(true);
      expect(res.data.items.length).toBeGreaterThan(0);
      expect(res.data).toHaveProperty('subtotalTMT');
      expect(res.data.subtotalTMT).toBeGreaterThan(0);
    });

    it('TC-F16-03: updates item quantity in cart within available stock', async () => {
      const res = await client.put(
        `/cart/${sampleWatchId}`,
        {
          quantity: 2,
        },
        customerToken
      );

      expect(res.status).toBe(200);
      const items = res.data?.items || [];
      const item = items.find((i: any) => i.watchId === sampleWatchId);
      if (item) {
        expect(item.quantity).toBe(2);
      }
    });

    it('TC-F16-04: removes item from cart', async () => {
      const res = await client.delete(`/cart/${sampleWatchId}`, customerToken);
      expect([200, 204]).toContain(res.status);
    });

    it('TC-F16-05: clears entire shopping cart', async () => {
      // Add one item first
      await client.post('/cart', { watchId: sampleWatchId, quantity: 1 }, customerToken);

      const clearRes = await client.delete('/cart', customerToken);
      expect([200, 204]).toContain(clearRes.status);

      const getRes = await client.get('/cart', customerToken);
      const items = getRes.data?.items || [];
      expect(items.length).toBe(0);
    });
  });
});
