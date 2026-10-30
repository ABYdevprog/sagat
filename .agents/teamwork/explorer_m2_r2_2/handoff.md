# Investigation & Architecture Report: Orders & Cart Lifecycle

**Agent**: `explorer_m2_r2_2` (Codebase Explorer, Synthesizer)  
**Milestone**: Milestone 2: Core REST API & Business Logic (Iteration 2 Investigation)  
**Target Files**: `src/server/routes/orders.ts`, `src/server/routes/cart.ts`, `src/server/app.ts`, `src/server/routes/admin.ts`  
**Date**: 2026-10-28T22:12:00Z  
**Parent Orchestrator**: `53a33f42-00c7-4451-b5f4-55067c34f6b1`  

---

## 1. Observation

### 1.1 Empirical Reproduction of Probe 3.7 Failure
- **Execution Command**:
  ```powershell
  npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
  ```
- **Verbatim Probe Output**:
  ```
  ❌ FAIL [Order Cancellation] POST /api/checkout preserves customer userId, enables customer cancellation, and links to order history
     Expected: userId === 'usr_cust_001', cancel status 200, order present in /my-orders
     Actual:   userId in DB: NULL, cancel status: 403 (Forbidden), in /my-orders: false
     Details:  VULNERABILITY: app.post('/api/checkout') in src/server/app.ts lacks optionalAuth middleware, causing authenticated checkouts to lose user ownership
  ```

### 1.2 Route Registration Discrepancy in `src/server/app.ts`
- In `src/server/app.ts`, lines 34–35 and 44–45:
  ```typescript
  // Lines 34-35:
  app.use('/api/orders', ordersRouter);
  app.post('/api/checkout', handleOrderCheckout);

  // Lines 44-45:
  app.use('/orders', ordersRouter);
  app.post('/checkout', handleOrderCheckout);
  ```
- In contrast, inside `src/server/routes/orders.ts` (lines 9–11):
  ```typescript
  export const ordersRouter = Router();
  ordersRouter.use(optionalAuth);
  ```
- And inside `src/server/routes/cart.ts` (lines 8–10):
  ```typescript
  export const cartRouter = Router();
  cartRouter.use(optionalAuth);
  ```
- **Direct Observation**: While `ordersRouter` and `cartRouter` have `optionalAuth` attached at the router level, the standalone handlers for `POST /api/checkout` and `POST /checkout` in `src/server/app.ts` are mounted directly onto `app` without `optionalAuth`.

### 1.3 Behavior of `handleOrderCheckout` in `src/server/routes/orders.ts`
- In `src/server/routes/orders.ts`:
  - **Line 168**:
    ```typescript
    const userId = req.user?.id || null;
    ```
  - **Lines 86–106 (Cart vs Items Resolution)**:
    ```typescript
    let targetItems: { watchId: string; quantity: number }[] = [];
    let shouldClearCartId: string | null = null;

    if (Array.isArray(rawItems) && rawItems.length > 0) {
      targetItems = rawItems
        .filter((i: any) => i && typeof i.watchId === 'string' && Number(i.quantity) > 0)
        .map((i: any) => ({ watchId: i.watchId, quantity: Math.floor(Number(i.quantity)) }));
    } else {
      // Read from current cart
      const { cartId } = getOrCreateCart(req);
      shouldClearCartId = cartId;
      const cartItemRows: any[] = db
        .prepare('SELECT watchId, quantity FROM cart_items WHERE cartId = ?')
        .all(cartId);

      targetItems = cartItemRows.map((r) => ({
        watchId: r.watchId,
        quantity: Number(r.quantity) || 1,
      }));
    }
    ```
  - **Lines 134–146 (Atomic Inventory Decrement)**:
    ```typescript
    const updateResult = db
      .prepare('UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?')
      .run(qty, watchRow.id, qty);

    if (updateResult.changes === 0) {
      const err: any = new Error(
        `Insufficient stock for watch '${watchRow.modelName}'. Requested ${qty}, available ${watchRow.stockCount}.`
      );
      err.status = 409;
      err.code = 'INSUFFICIENT_STOCK';
      err.watchId = watchRow.id;
      throw err;
    }
    ```
  - **Lines 200–225**: Inserts into `orders` table storing `userId` (which evaluates to `null` when `req.user` is undefined).
  - **Lines 252–254**: Deletes items from `cart_items WHERE cartId = ?` if `shouldClearCartId` was set.

### 1.4 Behavior of `getOrCreateCart` in `src/server/routes/cart.ts`
- In `src/server/routes/cart.ts` (lines 15–49):
  ```typescript
  export function getOrCreateCart(req: Request): { cartId: string; userId?: string; guestSessionId?: string } {
    const db = getDb();
    const userId = req.user?.id;

    if (userId) {
      const existing: any = db.prepare('SELECT id FROM carts WHERE userId = ?').get(userId);
      if (existing) {
        return { cartId: existing.id, userId };
      }
      const cartId = crypto.randomUUID();
      db.prepare('INSERT INTO carts (id, userId) VALUES (?, ?)').run(cartId, userId);
      return { cartId, userId };
    }

    // Guest Session identification
    const headerSession =
      req.headers['x-cart-session-id'] ||
      req.headers['x-guest-session-id'] ||
      req.headers['x-guest-id'] ||
      req.body?.sessionId ||
      req.query?.sessionId;

    const guestSessionId = typeof headerSession === 'string' && headerSession.trim().length > 0
      ? headerSession.trim()
      : 'guest_' + (req.ip || 'local').replace(/[^a-zA-Z0-9]/g, '_');

    const existingGuest: any = db.prepare('SELECT id FROM carts WHERE guestSessionId = ?').get(guestSessionId);
    if (existingGuest) {
      return { cartId: existingGuest.id, guestSessionId };
    }

    const cartId = crypto.randomUUID();
    db.prepare('INSERT INTO carts (id, guestSessionId) VALUES (?, ?)').run(cartId, guestSessionId);
    return { cartId, guestSessionId };
  }
  ```

### 1.5 Behavior of Order Cancellation in `src/server/routes/orders.ts`
- In `src/server/routes/orders.ts` (lines 339–387):
  ```typescript
  ordersRouter.patch('/:id/cancel', authenticateToken, (req: Request, res: Response): void => {
    const userId = req.user?.id;
    const id = String(req.params.id || '');
    const db = getDb();

    const orderRow: any = db
      .prepare('SELECT * FROM orders WHERE id = ? OR orderNumber = ?')
      .get(id, id);

    if (!orderRow) {
      res.status(404).json({ error: 'NotFound', message: 'Order not found' });
      return;
    }

    // Non-admins can only cancel their own orders
    if (req.user?.role !== 'ADMIN' && orderRow.userId !== userId) {
      res.status(403).json({ error: 'Forbidden', message: 'Not authorized to modify this order' });
      return;
    }

    // Can only cancel from PENDING or PROCESSING
    const currentStatus = orderRow.status?.toUpperCase();
    if (currentStatus === 'SHIPPED' || currentStatus === 'DELIVERED') {
      res.status(400).json({
        error: 'InvalidTransition',
        message: `Cannot cancel an order that is already ${currentStatus}`,
      });
      return;
    }

    if (currentStatus === 'CANCELLED') {
      res.status(200).json(formatOrderRecord(orderRow, [])); // <-- Note: passes empty items []
      return;
    }

    // Cancel order and atomically restore stock
    runTransaction(() => {
      db.prepare("UPDATE orders SET status = 'CANCELLED', updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(orderRow.id);

      const items: any[] = db.prepare('SELECT watchId, quantity FROM order_items WHERE orderId = ?').all(orderRow.id);
      for (const item of items) {
        db.prepare('UPDATE watches SET stockCount = stockCount + ? WHERE id = ?').run(item.quantity, item.watchId);
      }
    }, db);

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
    const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
    res.status(200).json(formatOrderRecord(updatedOrder, items));
  });
  ```

---

## 2. Logic Chain

### 2.1 Resolution of `userId` and Guest vs Authenticated Carts
1. **Source of Truth for `req.user`**:
   The `optionalAuth` middleware in `src/server/middleware/auth.ts` inspects `req.headers.authorization`. If present and valid (`Bearer <token>`), it decodes the JWT and sets `req.user = decoded`.
2. **Missing Interceptor on Root Alias**:
   In `src/server/app.ts`, `app.post('/api/checkout', handleOrderCheckout)` directly handles requests. Because Express executes middleware sequentially in the route stack, and no auth middleware was specified on this route, `req.user` remains `undefined` when entering `handleOrderCheckout`.
3. **Cascade into Order Creation**:
   - `const userId = req.user?.id || null;` evaluates to `null`.
   - The order row is inserted into SQLite with `userId = NULL`.
4. **Cascade into Cart Lookup**:
   - If a customer places an order from their saved shopping cart (calling `POST /api/checkout` without passing explicit `items` in the request body):
   - `handleOrderCheckout` calls `getOrCreateCart(req)`.
   - In `getOrCreateCart(req)`, since `userId` is undefined, the function branches to guest session resolution using headers (`x-cart-session-id`, etc.) or client IP (`guest_<ip>`).
   - Consequently, the user's authenticated shopping cart (`carts WHERE userId = ?`) is completely bypassed! The backend queries an empty guest cart, causing an unexpected `HTTP 400 Cannot checkout with an empty cart or empty items array`.
5. **Legitimate Guest Checkout**:
   - When a guest (without an account) checks out: `req.user` is naturally `undefined`.
   - `getOrCreateCart(req)` resolves the guest cart via session header or IP address.
   - `userId` is saved as `NULL`.
   - Customer name, email, and phone fall back to the provided `shippingAddress` or `customer` object.
   - This flow is fully functional and safe for unauthenticated visitors.

### 2.2 Verification of Order Cancellation Logic
1. **Endpoint Protection**:
   `PATCH /api/orders/:id/cancel` and `PATCH /orders/:id/cancel` require authentication via `authenticateToken`. Unauthenticated requests are rejected immediately with `HTTP 401 Unauthorized`.
2. **Ownership Enforcement**:
   - If `orderRow.userId` is a valid user ID (`usr_cust_001`), only the matching user (`userId === 'usr_cust_001'`) or an `ADMIN` can proceed.
   - If customer B attempts to cancel customer A's order, `orderRow.userId !== userId` evaluates to `true` -> `HTTP 403 Forbidden`.
   - When `orderRow.userId` was erroneously saved as `NULL` (due to probe 3.7 bug), customer A's cancellation attempt evaluated `null !== 'usr_cust_001'` -> `HTTP 403 Forbidden`.
   - For legitimate guest orders (`userId = NULL`), normal customers cannot cancel them (`null !== customerId` -> 403). Only an `ADMIN` can cancel guest orders.
3. **State Machine Integrity**:
   - Statuses `SHIPPED` and `DELIVERED` cannot be cancelled -> `HTTP 400 InvalidTransition`.
   - Status `CANCELLED` is an idempotent no-op -> returns `HTTP 200` without repeating inventory restoration.
   - Statuses `PENDING` and `PROCESSING` trigger an atomic transaction restoring the exact quantities in `order_items` back to `watches.stockCount`.

### 2.3 Assessment of Concurrency & Stock Replenishment Soundness
1. **Atomic Decrement during Checkout**:
   `UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?` within `runTransaction(...)` guarantees that stock cannot oversell even under extreme concurrency (verified by 10 concurrent requests in probe 1.2).
2. **Atomic Restoration during Cancellation**:
   `UPDATE watches SET stockCount = stockCount + ? WHERE id = ?` within `runTransaction(...)` restores each item's stock accurately.
3. **Idempotency**:
   Because `orders.status` is checked before restocking (`if (currentStatus === 'CANCELLED') return;`), subsequent cancellation attempts never double-restock inventory.
4. **Admin vs Customer Parity**:
   Admin status changes to `CANCELLED` in `src/server/routes/admin.ts` also check `if (newStatus === 'CANCELLED' && previousStatus !== 'CANCELLED')` before restocking.

---

## 3. Caveats

1. **Read-Only Constraint**: In strict adherence to agent guidelines, no source files were modified during this investigation. Concrete fix proposals and patch specifications are documented below for the implementing worker agent.
2. **Guest Order Cancellation Policy**: Guest orders (`userId = NULL`) cannot be cancelled via `PATCH /api/orders/:id/cancel` because that endpoint requires JWT authentication and matches `orderRow.userId === req.user.id`. In accordance with `PROJECT.md`, guest orders must be cancelled by store administrators via `PATCH /api/admin/orders/:id/status`.
3. **Local In-Memory SQLite Behavior**: In-memory SQLite tests run synchronously in Node.js standard library `node:sqlite`. Race condition tests rely on asynchronous event loop dispatching in Express; production behavior with WAL mode is equally protected due to SQLite write serialization.

---

## 4. Conclusion & Concrete Recommendations

The failure of probe 3.7 was completely localized to missing middleware bindings on the root checkout alias routes in `src/server/app.ts`. The business logic in `orders.ts` and `cart.ts` is robust, but our audit identified **one essential bug fix** and **four high-value defense-in-depth safeguards**.

### 4.1 Essential Fix (Required for Milestone 2 Gate Approval)

**File**: `src/server/app.ts`  
**Rationale**: `app.post('/api/checkout')` and `app.post('/checkout')` must run `optionalAuth` so that incoming `Authorization: Bearer <token>` headers are decoded into `req.user`, allowing `handleOrderCheckout` to assign `orders.userId`.

#### Proposed Diff for `src/server/app.ts`:
```diff
--- a/src/server/app.ts
+++ b/src/server/app.ts
@@ -8,6 +8,7 @@ import { cartRouter } from './routes/cart';
 import { ordersRouter, handleOrderCheckout } from './routes/orders';
 import { reviewsRouter } from './routes/reviews';
 import { adminRouter } from './routes/admin';
+import { optionalAuth } from './middleware/auth';
 import { errorHandler, notFoundHandler } from './middleware/error';
 
 /**
@@ -32,7 +33,7 @@ export function createApp(): Express {
   app.use('/api/wishlist', wishlistRouter);
   app.use('/api/cart', cartRouter);
   app.use('/api/orders', ordersRouter);
-  app.post('/api/checkout', handleOrderCheckout);
+  app.post('/api/checkout', optionalAuth, handleOrderCheckout);
   app.use('/api/reviews', reviewsRouter);
   app.use('/api/admin', adminRouter);
 
@@ -42,7 +43,7 @@ export function createApp(): Express {
   app.use('/wishlist', wishlistRouter);
   app.use('/cart', cartRouter);
   app.use('/orders', ordersRouter);
-  app.post('/checkout', handleOrderCheckout);
+  app.post('/checkout', optionalAuth, handleOrderCheckout);
   app.use('/reviews', reviewsRouter);
   app.use('/admin', adminRouter);
```

---

### 4.2 Recommended Safeguards for `orders.ts` and `admin.ts`

#### Safeguard 1: Consistent Line Items in Idempotent Cancellation Response
- **Location**: `src/server/routes/orders.ts` (lines 369–372)
- **Current Issue**: When an already-cancelled order is cancelled again, the endpoint returns `formatOrderRecord(orderRow, [])` with an empty items array `[]` and `itemCount: 0`.
- **Recommended Code**:
  ```typescript
  if (currentStatus === 'CANCELLED') {
    const items: any[] = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderRow.id);
    res.status(200).json(formatOrderRecord(orderRow, items));
    return;
  }
  ```
- **Benefit**: Ensures deterministic DTO output across all responses.

#### Safeguard 2: Guard Against Transitioning Out of CANCELLED in `admin.ts`
- **Location**: `src/server/routes/admin.ts` (line 499)
- **Current Issue**: If an admin changes an order status from `CANCELLED` back to `PENDING` or `PROCESSING`, stock is NOT decremented. If they later cancel it again, stock would be restored twice.
- **Recommended Code**:
  ```typescript
  if (orderRow.status === 'CANCELLED' && newStatus !== 'CANCELLED') {
    res.status(400).json({
      error: 'InvalidTransition',
      message: 'Cannot transition an order out of CANCELLED status',
    });
    return;
  }
  ```
- **Benefit**: Protects inventory counts against double replenishment.

#### Safeguard 3: Prevent Unauthenticated Inspection of Customer Orders
- **Location**: `src/server/routes/orders.ts` (lines 405–409)
- **Current Issue**: `GET /api/orders/:id` currently allows unauthenticated callers to view customer orders if they know the order UUID or orderNumber because `if (req.user && ...)` does not trigger when `req.user` is undefined.
- **Recommended Code**:
  ```typescript
  if (orderRow.userId) {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authentication required to view this order' });
      return;
    }
    if (req.user.role !== 'ADMIN' && orderRow.userId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden', message: 'Access denied to this order' });
      return;
    }
  }
  ```
- **Benefit**: Safeguards customer delivery and contact PII. Public tracking remains supported via `GET /api/orders/track?orderNumber=...&phone=...`.

#### Safeguard 4: Deduplicate and Consolidate Items in Checkout Payload
- **Location**: `src/server/routes/orders.ts` (lines 90–94)
- **Current Issue**: If a client sends multiple items with the same `watchId` in `items: [{ watchId: 'A', quantity: 1 }, { watchId: 'A', quantity: 2 }]`, the database inserts separate line items.
- **Recommended Code**:
  ```typescript
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const itemMap = new Map<string, number>();
    for (const raw of rawItems) {
      if (raw && typeof raw.watchId === 'string' && Number(raw.quantity) > 0) {
        const qty = Math.floor(Number(raw.quantity));
        itemMap.set(raw.watchId, (itemMap.get(raw.watchId) || 0) + qty);
      }
    }
    targetItems = Array.from(itemMap.entries()).map(([watchId, quantity]) => ({ watchId, quantity }));
  }
  ```
- **Benefit**: Clean order line items and atomic stock check consolidation.

---

## 5. Verification Method

To independently verify this diagnosis and confirm the resolution:

1. **Reproduction Before Fix**:
   ```powershell
   npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
   ```
   *Result*: 74 probes pass, 1 probe fails on Probe 3.7.
2. **Apply Proposed Fix**:
   Apply the two-line change in `src/server/app.ts` (adding `optionalAuth` to `/api/checkout` and `/checkout`).
3. **Execution After Fix**:
   ```powershell
   npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
   ```
   *Expected Result*: All 75 probes PASS (100% pass rate), outputting:
   ```
   Total Adversarial Probes Executed: 75
   Passed:                            75
   Failed:                            0
   EXPLICIT VERDICT:                  APPROVE
   ```
4. **Regression Verification across Existing Suites**:
   ```powershell
   npm test
   npx vitest run tests/integration
   npx tsc --noEmit
   ```
   *Expected Result*: All unit and integration test suites pass with zero regressions.
