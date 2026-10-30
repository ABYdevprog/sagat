# Investigation & Regression Prevention Report: POST /api/checkout Auth Defect

**Agent**: `explorer_m2_r2_3` (Codebase Explorer)  
**Milestone**: Milestone 2 Gate Round 2  
**Parent Agent**: `53a33f42-00c7-4451-b5f4-55067c34f6b1`  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m2_r2_3`  
**Date**: 2026-10-28T22:08:00Z  

---

## 1. Observation

### 1.1 Empirical Verification of Failure
The Milestone 2 Gate Iteration 1 failure was directly reproduced by running:
```powershell
npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
```
**Output**:
```
Total Adversarial Probes Executed: 75
Passed:                            74
Failed:                            1
Total Execution Time:              1049ms

❌ FAILED PROBES:
- [Order Cancellation] POST /api/checkout preserves customer userId, enables customer cancellation, and links to order history
  Expected: userId === 'usr_cust_001', cancel status 200, order present in /my-orders
  Actual:   userId in DB: NULL, cancel status: 403 (Forbidden), in /my-orders: false
  Details:  VULNERABILITY: app.post('/api/checkout') in src/server/app.ts lacks optionalAuth middleware, causing authenticated checkouts to lose user ownership

================================================================================
EXPLICIT VERDICT: CHALLENGE_FAILED
================================================================================
```

In contrast, the project test suite currently reports 100% pass:
```powershell
npm run test:all
# Output: Test Files 14 passed (14), Tests 268 passed (268)
```

---

### 1.2 Verbatim Code Inspection: `src/server/app.ts` vs `src/server/routes/orders.ts`

#### In `src/server/app.ts` (lines 29–47):
```typescript
29:   // Mount API routers under /api/*
30:   app.use('/api/auth', authRouter);
31:   app.use('/api/watches', watchesRouter);
32:   app.use('/api/wishlist', wishlistRouter);
33:   app.use('/api/cart', cartRouter);
34:   app.use('/api/orders', ordersRouter);
35:   app.post('/api/checkout', handleOrderCheckout);
36:   app.use('/api/reviews', reviewsRouter);
37:   app.use('/api/admin', adminRouter);
38: 
39:   // Mount secondary alias routes (without /api prefix) for flexibility
40:   app.use('/auth', authRouter);
41:   app.use('/watches', watchesRouter);
42:   app.use('/wishlist', wishlistRouter);
43:   app.use('/cart', cartRouter);
44:   app.use('/orders', ordersRouter);
45:   app.post('/checkout', handleOrderCheckout);
46:   app.use('/reviews', reviewsRouter);
47:   app.use('/admin', adminRouter);
```
- **Line 35** (`app.post('/api/checkout', handleOrderCheckout)`) and **Line 45** (`app.post('/checkout', handleOrderCheckout)`) mount `handleOrderCheckout` directly on `app` with **zero** authentication middleware.

#### In `src/server/routes/orders.ts` (lines 9–11, 167–168, 353–357):
```typescript
9:  export const ordersRouter = Router();
10: 
11: ordersRouter.use(optionalAuth);
...
167: const orderId = crypto.randomUUID();
168: const userId = req.user?.id || null;
...
353:   // Non-admins can only cancel their own orders
354:   if (req.user?.role !== 'ADMIN' && orderRow.userId !== userId) {
355:     res.status(403).json({ error: 'Forbidden', message: 'Not authorized to modify this order' });
356:     return;
357:   }
```
- Line 11 mounts `optionalAuth` inside `ordersRouter`. This applies **strictly** to routes matched by `ordersRouter` (`/api/orders/*` and `/orders/*`).
- Lines 35 & 45 in `src/server/app.ts` bypass `ordersRouter` completely.

---

### 1.3 Verbatim Code Inspection: Existing Test Suites

#### 1. `tests/integration/api.test.ts` (lines 354–366, 405–414, 921–925)
```typescript
354:       const checkoutRes = await request(app)
355:         .post('/api/orders')                     // <-- Calls /api/orders, NOT /api/checkout!
356:         .set('Authorization', `Bearer ${customerToken}`)
357:         .send({
358:           shippingAddress: { ... },
359:           paymentMethod: 'CASH_ON_DELIVERY',
360:         });
...
405:     it('GET /api/orders/my-orders returns customer order history', async () => {
406:       const res = await request(app)
407:         .get('/api/orders/my-orders')
408:         .set('Authorization', `Bearer ${customerToken}`);
409: 
410:       expect(res.status).toBe(200);
411:       expect(Array.isArray(res.body)).toBe(true);
412:       const found = res.body.find((o: any) => o.orderReference === createdOrderRef);
413:       expect(found).toBeDefined();
414:     });
...
921:       // Cancel non-existent order
922:       const cancelNotFound = await request(app)
923:         .patch('/api/orders/non-existent-order-uuid/cancel')
924:         .set('Authorization', `Bearer ${customerToken}`);
925:       expect(cancelNotFound.status).toBe(404);
```
- Line 355 sends requests to `POST /api/orders`.
- `tests/integration/api.test.ts` never exercises `POST /api/checkout` or `POST /checkout`.
- The customer cancellation endpoint `PATCH /api/orders/:id/cancel` is only tested against a non-existent UUID (expecting 404), never against a valid order placed by the customer!

#### 2. `tests/e2e/tier1-checkout.test.ts` (lines 45–58, 262–268) & `tests/e2e/test-client.ts` (line 9)
```typescript
// tests/e2e/test-client.ts: line 9
9: export const API_BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

// tests/e2e/tier1-checkout.test.ts: lines 45-58
45:       const checkoutRes = await client.post(
46:         '/orders',                                // <-- Resolves to http://localhost:5000/api/orders!
47:         {
48:           shippingAddress: { ... },
49:           paymentMethod: 'CASH_ON_DELIVERY',
50:         },
51:         customerToken
52:       );
...
262:         const res = await client.patch(
263:           `/orders/${shippedOrder.id}/cancel`,
264:           {},
265:           customerToken
266:         );
267:         expect([400, 403, 404]).toContain(res.status);
```
- In `tests/e2e/tier1-checkout.test.ts`, all calls go through `client.post('/orders', ...)`, which prefixes `API_BASE_URL` (`http://localhost:5000/api`) to form `http://localhost:5000/api/orders`.
- Zero tests in `tests/e2e/` ever target `/api/checkout` or `/checkout`.

---

## 2. Logic Chain

1. **Routing Architecture**:
   - `PROJECT.md` Feature 17 designates `POST /api/checkout` as the public Atomic Checkout API.
   - `src/server/app.ts` provides two routes for placing orders:
     * Router mount: `app.use('/api/orders', ordersRouter)`
     * Direct endpoint mount: `app.post('/api/checkout', handleOrderCheckout)` and `app.post('/checkout', handleOrderCheckout)`.
2. **Middleware Attachment Discrepancy**:
   - `src/server/routes/orders.ts` line 11 attaches `ordersRouter.use(optionalAuth)`.
   - Any request routed through `ordersRouter` (`/api/orders` or `/orders`) executes `optionalAuth`, which parses `Authorization: Bearer <token>`, validates the JWT, and assigns `req.user = decoded`.
   - In contrast, `app.post('/api/checkout', handleOrderCheckout)` in `src/server/app.ts` was registered directly on Express without `optionalAuth`.
3. **Session Context Loss**:
   - When a client sends `POST /api/checkout` with `Authorization: Bearer <token>`, Express executes `handleOrderCheckout` directly without extracting `req.user`.
   - `handleOrderCheckout` executes line 168: `const userId = req.user?.id || null`. Because `req.user` is undefined, `userId` evaluates to `null`.
   - The database persists `orders.userId = NULL`.
4. **Cascading Failures**:
   - **Order History**: `GET /api/orders/my-orders` executes `SELECT * FROM orders WHERE userId = ?`. Because `userId` is `NULL`, the order is completely invisible in the customer's order history.
   - **Order Cancellation**: When the customer calls `PATCH /api/orders/:id/cancel`, line 354 checks `if (req.user?.role !== 'ADMIN' && orderRow.userId !== userId)`. Because `orderRow.userId` is `null` and `userId` is `'usr_cust_001'`, the equality fails (`null !== 'usr_cust_001'`), returning `HTTP 403 Forbidden`. The customer who paid for the watch is locked out from cancelling it.
5. **Why Existing Tests Missed the Defect**:
   - `tests/integration/api.test.ts` lines 354–356 called `POST /api/orders`.
   - `tests/e2e/tier1-checkout.test.ts` line 46 called `client.post('/orders')`, which maps to `/api/orders`.
   - `tests/e2e/tier3-combinations.test.ts` line 246 called `client.post('/orders')`.
   - `tests/e2e/tier4-scenarios.test.ts` line 74 called `client.post('/orders')`.
   - Every single test suite in the repository bypassed `POST /api/checkout` and used `POST /api/orders`, which happened to have `optionalAuth` attached via `ordersRouter`.
   - Furthermore, `tests/integration/api.test.ts` never attempted to cancel an order as a customer using `PATCH /api/orders/:id/cancel`; it only tested cancelling a non-existent UUID (line 922).

---

## 3. Caveats

1. **Read-Only Investigation Scope**: Per instructions, this agent (`explorer_m2_r2_3`) did not modify any source code or test files.
2. **Admin Operations Unaffected**: Admin order cancellation (`PATCH /api/admin/orders/:id/status` with `{ status: 'CANCELLED' }`) bypasses the user ownership check (`req.user?.role === 'ADMIN'`), so it worked correctly even when `userId` was NULL.
3. **Guest Checkout Intact**: Unauthenticated guest checkout on `/api/checkout` is completely valid horological e-commerce behavior and correctly saves `userId = NULL`. The defect is solely that authenticated requests were treated as guest requests.

---

## 4. Conclusion & Concrete Fix Recommendation

### 4.1 Fix in `src/server/app.ts`

In `src/server/app.ts`:
1. Import `optionalAuth` from `./middleware/auth`:
```typescript
import { optionalAuth } from './middleware/auth';
```
2. Attach `optionalAuth` to lines 35 and 45:
```typescript
// Change line 35:
app.post('/api/checkout', optionalAuth, handleOrderCheckout);

// Change line 45:
app.post('/checkout', optionalAuth, handleOrderCheckout);
```

---

### 4.2 Exact Automated Tests to Add to `tests/integration/api.test.ts`

Add the following dedicated test suite to `tests/integration/api.test.ts` immediately after the existing `Checkout & Orders Routes (/api/orders)` block (around line 434):

```typescript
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

      // Verify order remains PENDING
      const db = getDb();
      const row: any = db.prepare('SELECT status FROM orders WHERE id = ?').get(cust1OrderId);
      expect(row.status).toBe('PENDING');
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
```

---

## 5. Verification Method

To independently verify the defect and the subsequent fix:

1. **Verify Failure Current State**:
   ```powershell
   npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
   ```
   *Current Result*: Exits 0, 74/75 pass, Probe 3.7 fails (`userId in DB: NULL, cancel status: 403`).
   *Post-Fix Result*: 75/75 pass, `EXPLICIT VERDICT: APPROVE`.

2. **Verify Integration Regression Tests**:
   After applying the fix in `src/server/app.ts` and adding the test block to `tests/integration/api.test.ts`:
   ```powershell
   npm run test:coverage
   ```
   *Expected Result*: All tests in `tests/integration/api.test.ts` pass, including all 8 new checkout/cancellation tests.

3. **Verify Full Test Suite & E2E**:
   ```powershell
   npm run test:all
   npm run test:e2e
   ```
   *Expected Result*: 100% pass across all 14 test files.
