# Adversarial Challenge Report — Milestone 2: Core REST API & Business Logic

**Agent**: `challenger_m2_1` (critic, specialist)  
**Milestone**: Milestone 2: Core REST API & Business Logic  
**Date**: 2026-10-28T22:05:00Z  
**Parent Orchestrator**: `53a33f42-00c7-4451-b5f4-55067c34f6b1`  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\challenger_m2_1`  
**Test Harness**: `.agents/teamwork/challenger_m2_1/challenge_harness.ts`  
**Explicit Verdict**: **`CHALLENGE_FAILED`**

---

## 1. Observation

### 1.1 Empirical Test Execution Summary
Executed **75 adversarial probes** against the Milestone 2 REST API endpoints using an isolated in-memory test database and Supertest HTTP requests.

Command executed:
```powershell
npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
```

Output:
```
Total Adversarial Probes Executed: 75
Passed:                            74
Failed:                            1
Total Execution Time:              1096ms
Explicit Verdict:                  CHALLENGE_FAILED
```

### 1.2 Breakdown by Mission Requirement

| # | Challenge Category | Probes | Passed | Failed | Status |
|---|-------------------|--------|--------|--------|--------|
| 1 | Race conditions during checkout (stockCount = 1 & 3, multi-item rollback, multi-conn locks) | 7 | 7 | 0 | **PASS** |
| 2 | RBAC enforcement across 13 `/api/admin/*` endpoints (unauth 401, non-admin 403, bad token, forged JWT) | 40 | 40 | 0 | **PASS** |
| 3 | Order cancellation & inventory restock (single/multi-item, admin, idempotency, shipped/auth checks, `/api/checkout` user persistence) | 8 | 7 | 1 | **FAIL** |
| 4 | Duplicate review prevention & rating recalculation (409 conflict, concurrent race, admin deletion) | 8 | 8 | 0 | **PASS** |
| **Total** | | **75** | **74** | **1** | **FAIL** |

---

### 1.3 Verbatim Defect Observation & Reproduction

#### Defect: `POST /api/checkout` and `/checkout` Route Mounts Omit `optionalAuth` Middleware, Dropping Authenticated User Ownership

- **Files Affected**:
  - `src/server/app.ts` (Lines 35 & 45)
  - `src/server/routes/orders.ts` (Lines 168 & 354)

- **Observed Implementation in `src/server/app.ts`**:
  ```typescript
  // Line 34-35:
  app.use('/api/orders', ordersRouter);
  app.post('/api/checkout', handleOrderCheckout);

  // Line 44-45:
  app.use('/orders', ordersRouter);
  app.post('/checkout', handleOrderCheckout);
  ```

- **Observed Contrast in `src/server/routes/orders.ts`**:
  ```typescript
  // Line 9-11:
  export const ordersRouter = Router();
  ordersRouter.use(optionalAuth); // <-- optionalAuth IS attached to ordersRouter

  // Line 168 in handleOrderCheckout:
  const userId = req.user?.id || null;
  ```

- **Observed Behavior on `POST /api/checkout`**:
  When a logged-in customer sends a checkout request to `POST /api/checkout` with `Authorization: Bearer <customer_token>`:
  1. `app.post('/api/checkout', handleOrderCheckout)` does **not** have `optionalAuth` middleware.
  2. Express bypasses token decoding completely; `req.user` remains `undefined`.
  3. `handleOrderCheckout` assigns `const userId = req.user?.id || null;` -> `userId = null`.
  4. The order is inserted into the SQLite database with `userId = NULL`.

- **Verbatim Error on Customer Order Cancellation**:
  When the customer attempts to cancel their order via `PATCH /api/orders/:id/cancel` with their token:
  ```typescript
  // src/server/routes/orders.ts: line 354
  if (req.user?.role !== 'ADMIN' && orderRow.userId !== userId) {
    res.status(403).json({ error: 'Forbidden', message: 'Not authorized to modify this order' });
    return;
  }
  ```
  Since `orderRow.userId` is `NULL` and `userId` is the customer's ID (`usr_cust_001`), the condition `orderRow.userId !== userId` evaluates to `null !== 'usr_cust_001'` (`true`).
  The server responds:
  ```json
  HTTP 403 Forbidden
  {
    "error": "Forbidden",
    "message": "Not authorized to modify this order"
  }
  ```

- **Verbatim Failure in `GET /api/orders/my-orders`**:
  When the customer requests their personal order history via `GET /api/orders/my-orders`:
  ```sql
  SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC
  ```
  The order placed via `POST /api/checkout` is completely absent from the returned list because its `userId` is `NULL`.

---

## 2. Logic Chain

1. **Interface Contract Requirement**:
   - `PROJECT.md` Feature 17 designates `POST /api/checkout` as the Atomic Checkout API.
   - Requirement R3 states: *"Include a complete checkout workflow collecting delivery and payment details, validating stock, decrementing inventory upon order placement, and generating a confirmed order with a unique order reference and status tracking... customer profile view containing order history."*
2. **Missing Middleware**:
   - In `src/server/app.ts`, `handleOrderCheckout` is mounted as a standalone handler on `app.post('/api/checkout', handleOrderCheckout)` and `app.post('/checkout', handleOrderCheckout)` without `optionalAuth`.
3. **Loss of Session Context**:
   - Despite passing a valid JWT Bearer token in the `Authorization` header, `req.user` is undefined because no auth middleware parses the token before the handler executes.
4. **Downstream Cascade**:
   - Step 3 causes `orders.userId` in the SQLite database to be persisted as `NULL`.
   - Step 4 permanently disconnects the order from the customer who paid for it.
   - Step 5 denies the customer their legitimate authorization to cancel their order via `PATCH /api/orders/:id/cancel`, producing an erroneous `HTTP 403 Forbidden`.
   - Step 6 prevents the order from appearing in the customer's profile history (`GET /api/orders/my-orders`).
5. **Why Worker/E2E Tests Missed It**:
   - E2E tests in `tests/e2e/tier1-checkout.test.ts` and `tier4-scenarios.test.ts` submitted checkouts to `POST /orders` (which goes through `ordersRouter` where `optionalAuth` is attached). They never invoked the root `/api/checkout` alias with an authenticated Bearer token.

---

## 3. Caveats

1. **Isolated Scope**: The bug is strictly a route-level middleware binding defect in `src/server/app.ts`. The underlying order creation logic (`handleOrderCheckout`), inventory decrement transaction (`runTransaction`), and order cancellation logic in `ordersRouter` are completely functional and verified when orders are routed through `/api/orders`.
2. **Admin Cancellation Unaffected**: Admin order cancellation via `PATCH /api/admin/orders/:id/status` with `{ status: 'CANCELLED' }` functions correctly and restocks inventory atomically even for orders where `userId` is `NULL`, because admin tokens bypass the customer ownership check.
3. **No Database Schema Issue**: The SQLite database schema correctly permits `userId TEXT REFERENCES users(id) ON DELETE SET NULL` and has all necessary foreign keys and indexes.

---

## 4. Conclusion

The Milestone 2 REST API endpoints successfully pass 74 out of 75 adversarial probes, demonstrating excellent concurrency protection and strict RBAC enforcement. However, due to the omission of `optionalAuth` on `POST /api/checkout` in `src/server/app.ts`, authenticated checkouts lose user ownership, breaking customer order cancellation and order history persistence.

**Explicit Verdict**: **`CHALLENGE_FAILED`**

### Required Remediation (for Worker):
In `src/server/app.ts`:
1. Import `optionalAuth` from `./middleware/auth`:
   ```typescript
   import { optionalAuth } from './middleware/auth';
   ```
2. Attach `optionalAuth` to the `/api/checkout` and `/checkout` route declarations:
   ```typescript
   app.post('/api/checkout', optionalAuth, handleOrderCheckout);
   app.post('/checkout', optionalAuth, handleOrderCheckout);
   ```

---

## 5. Verification Method

To independently reproduce this failure and verify the subsequent fix:

1. **Execute Challenge Harness**:
   ```powershell
   npx tsx .agents/teamwork/challenger_m2_1/challenge_harness.ts
   ```
   *Current Result*: Exits with code 0, 74 probes PASS, 1 probe FAILS on Probe 3.7 (`POST /api/checkout preserves customer userId...`).
   *Expected Post-Fix Result*: 75/75 probes PASS, outputting `EXPLICIT VERDICT: APPROVE`.

2. **Inspect Route Code**:
   View `src/server/app.ts` line 35 and line 45 to verify `optionalAuth` middleware presence.
