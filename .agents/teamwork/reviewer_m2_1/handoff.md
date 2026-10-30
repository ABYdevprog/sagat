# Review & Adversarial Challenge Report — Milestone 2

**Agent**: reviewer_m2_1 (reviewer, critic)  
**Target Milestone**: Milestone 2: Core REST API, Auth/RBAC, and Catalog Search/Filtering  
**Date**: 2026-10-28T21:57:00Z  
**Parent Orchestrator**: `53a33f42-00c7-4451-b5f4-55067c34f6b1`  
**Verdict**: **APPROVE**

---

## 1. Observation

Direct observations from independent inspection, source analysis, and verification command executions:

1. **Authentication & RBAC Middleware (`src/server/middleware/auth.ts`)**:
   - `authenticateToken` (lines 47-70) inspects `req.headers.authorization`. If missing or not starting with `Bearer `, it terminates with HTTP 401:
     ```json
     { "error": "Unauthorized", "message": "Authentication token required" }
     ```
     Verifies signature and expiration using `jwt.verify(token, JWT_SECRET)` and attaches normalized `req.user`. If token verification fails (expired or tampered), returns HTTP 401 with `"Invalid or expired authentication token"`.
   - `requireAdmin` (lines 76-94) enforces strict RBAC:
     - Unauthenticated requests (`!req.user`) return HTTP 401:
       ```json
       { "error": "Unauthorized", "message": "Authentication required" }
       ```
     - Non-admin authenticated users (`req.user.role !== 'ADMIN'`) return HTTP 403:
       ```json
       { "error": "Forbidden", "message": "Administrative privileges required" }
       ```
   - `optionalAuth` (lines 100-113) checks for `Bearer ` token. If present and valid, sets `req.user`; if missing or invalid, catches error silently and calls `next()` to allow unauthenticated customer browsing and guest checkout.

2. **Authentication Endpoints (`src/server/routes/auth.ts`)**:
   - `POST /register` (lines 52-117) validates email syntax via `EMAIL_REGEX` and password complexity via `isValidPassword` (min 8 chars, 1 uppercase, 1 lowercase, 1 numeric). Case-insensitive email collision check (`SELECT id FROM users WHERE email = ? COLLATE NOCASE`) returns HTTP 409 Conflict. Hashes passwords using `bcrypt.hashSync(password, 10)` with salt rounds 10. Explicitly forces `role: 'CUSTOMER'` in SQL insertion, preventing client-side privilege escalation. Issues signed JWT with 7-day expiration and returns HTTP 201 with sanitized profile DTO (excluding `passwordHash`).
   - `POST /login` (lines 122-168) looks up user by email case-insensitively, compares hash with `bcrypt.compareSync(password, userRow.passwordHash)`, returns HTTP 401 on missing user or invalid password (identical response to prevent user enumeration), and issues JWT token with HTTP 200.
   - `GET /profile` and `GET /me` (lines 173-193) protected by `authenticateToken`; returns 401 if unauthenticated, 404 if user not found, and 200 with user profile.
   - `PUT /profile` (lines 197-258) protected by `authenticateToken`; updates user name, phone, and saved shipping address fields via parameterized UPDATE query, leaving role untouched.

3. **Catalog Filtering, Search & PDP (`src/server/routes/watches.ts`)**:
   - `GET /` (lines 193-348) handles multi-faceted filtering:
     - Movement type: `UPPER(movement) = UPPER(?)` supporting query params `movement` and `movementType`.
     - Case diameter range: `caseDiameter >= ?` and `caseDiameter <= ?` supporting `minDiameter`/`caseDiameterMin` and `maxDiameter`/`caseDiameterMax`.
     - Water resistance min ATM: `waterResistanceATM >= ?` supporting `minWaterResistanceATM` and `waterResistanceMin`.
     - Strap material: `UPPER(strapMaterial) = UPPER(?)`.
     - Brand: `LOWER(brand) = LOWER(?)`.
     - Category: `UPPER(category) = UPPER(?)`.
     - Price range in TMT: `priceTMT >= ?` and `priceTMT <= ?` supporting `minPrice`/`priceMin` and `maxPrice`/`priceMax`.
     - Stock availability: `stockCount > 0` when `inStock` or `inStockOnly` is `'true'` or `'1'`.
     - Keyword search: parameterized `LIKE ?` across 6 columns (`brand`, `modelName`, `referenceNumber`, `descriptionEn`, `descriptionTk`, `descriptionRu`).
     - Safe sorting whitelist: `price_asc`, `price_desc`, `rating`, `newest`, defaulting safely to `ORDER BY rowid ASC` (preserving curated catalog order).
     - Pagination: clamped via `Math.max(1, page)` and `Math.min(100, limit)` with `LIMIT ? OFFSET ?`.
   - Dynamic facets: `computeFacets` (lines 93-155) computes live facet counts (`movements`, `brands`, `categories`, `strapMaterials`, `priceRange`, `caseDiameterRange`) matching the active query criteria.
   - Single PDP detail `GET /:id` (lines 382-413): matches by `id` or `referenceNumber`, returns 404 if not found, normalizes JSON arrays (`functions`, `imageUrls`), and attaches `relatedWatches` (up to 4 watches matching brand or category, ordered by `averageRating DESC`).
   - Dedicated endpoint `GET /:id/related` (lines 353-377) returns related watches.

4. **Cart, Orders, Reviews & Admin Modules**:
   - `src/server/routes/orders.ts` (lines 74-210) executes checkout within `runTransaction` (SQLite `BEGIN IMMEDIATE`), atomically decrementing inventory:
     `UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?`
     Throws HTTP 409 Conflict if stock is insufficient. Formats reference IDs as `SAGAT-XXXXXX` and calculates monetary values in TMT via `calculateCartTotals`.
   - `src/server/routes/reviews.ts` (lines 35-105) enforces compound unique constraint `(userId, watchId)` returning HTTP 409 on duplicates, validates integer ratings [1-5], and atomically updates watch `averageRating` and `reviewCount`.
   - `src/server/routes/admin.ts` (lines 13-14) guards all admin endpoints with `authenticateToken` followed by `requireAdmin`. Deleting reviews triggers `recomputeWatchRating` inside a transaction. Cancelling an order restores inventory. Analytics calculates total revenue in TMT excluding CANCELLED orders.

5. **Integrity Check**:
   - No hardcoded test responses or expected outputs embedded in source code.
   - No dummy facades or shortcuts; real SQL queries, bcrypt hashing, and JWT tokens are executed.
   - All client and server inputs are strictly validated and parameterized.

6. **Execution of Verification Commands**:
   - `npm run lint`: Exited 0 (zero TypeScript errors from `tsc --noEmit`).
   - `npm test`: Exited 0 (42/42 unit tests passed across 4 test suites in 4.47s).
   - `npm run test:e2e`: Exited 0 (154/154 E2E tests passed across 8 test suites in 9.38s).
   - `npm run test:all`: Exited 0 (251/251 tests passed across 13 test files in 15.85s).
   - `npm run test:coverage`: Exited 0 with metrics well above the 70% threshold:
     - Statements: 89.59% (Threshold: 70%)
     - Branches: 71.56% (Threshold: 70%)
     - Functions: 96.51% (Threshold: 70%)
     - Lines: 89.92% (Threshold: 70%)

---

## 2. Logic Chain

1. **RBAC & Auth Verification**:
   - *Premise*: Specification requires unauthenticated requests to receive HTTP 401 and non-admin requests to admin endpoints to receive HTTP 403.
   - *Observation*: In `src/server/middleware/auth.ts`, `authenticateToken` returns 401 when no token is present; `requireAdmin` returns 401 if unauthenticated and 403 if `req.user.role !== 'ADMIN'`.
   - *Deduction*: Role-based access control adheres strictly to specification contracts.

2. **Catalog Filtering & Facets Correctness**:
   - *Premise*: Storefront must support dynamic multi-faceted filtering by movement, case diameter, water resistance, strap, brand, price in TMT, stock, and keyword search.
   - *Observation*: `watches.ts` implements parameterized SQL clauses for all query parameters and computes dynamic facets from matching database records.
   - *Deduction*: Catalog search returns exact mathematical intersections of active filters, and facet counters accurately represent matching subsets.

3. **Atomic Stock Decrement & Concurrency Safety**:
   - *Premise*: Multiple customers checking out simultaneously must not drive inventory negative.
   - *Observation*: In `orders.ts`, the checkout handler executes an atomic conditional update `stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?` within `runTransaction`.
   - *Deduction*: Over-allocation is impossible at the database layer; insufficient stock immediately produces HTTP 409 Conflict.

4. **Ratings Consistency**:
   - *Premise*: Submitting or moderating reviews must dynamically update watch average rating and review count.
   - *Observation*: `reviews.ts` and `admin.ts` invoke `recomputeWatchRating`, which performs `SELECT COUNT(id), AVG(rating) FROM reviews WHERE watchId = ?` and updates `watches` in an atomic transaction.
   - *Deduction*: Ratings data remains synchronized across user submissions and administrative deletions.

5. **Test & Quality Verification**:
   - *Premise*: Codebase must pass 100% of tests with >70% coverage and zero lint errors.
   - *Observation*: Independent execution of `npm run lint`, `npm test`, `npm run test:e2e`, `npm run test:all`, and `npm run test:coverage` produced 0 lint errors, 251 passed tests, and ~90% line coverage.
   - *Deduction*: Milestone 2 meets all code quality and testing requirements.

---

## 3. Caveats

- **SQLite In-Memory vs Disk Persistence**: During automated tests, SQLite runs in `:memory:` mode; in production, it writes to `data/sagat.db`. Both use the identical `node:sqlite` engine and schema.
- **Node.js Version**: Standard `node:sqlite` requires Node.js v22.5.0+. The environment runs Node.js v24.19.0, which is fully compatible.

---

## 4. Adversarial Review & Challenge Report

### Overall Risk Assessment: **LOW**

### Challenges & Stress Tests Conducted:

1. **Privilege Escalation during Registration**:
   - *Assumption challenged*: An attacker can supply `role: 'ADMIN'` in `POST /api/auth/register` to register an admin account.
   - *Attack scenario*: Submitting `{ "email": "hacker@test.com", "password": "Password123!", "role": "ADMIN" }`.
   - *Finding*: In `auth.ts` line 96, the role `'CUSTOMER'` is hardcoded in the parameterized INSERT query. Role elevation is impossible.
   - *Mitigation*: Existing design is robust. **PASS**.

2. **Privilege Escalation during Profile Update**:
   - *Assumption challenged*: An authenticated customer can update their role via `PUT /api/auth/profile`.
   - *Attack scenario*: Submitting `{ "role": "ADMIN" }` with a customer JWT.
   - *Finding*: In `auth.ts` lines 237-254, the UPDATE query only updates `fullName`, `phone`, `savedAddressLine1`, `savedAddressLine2`, `savedCity`, and `savedPostalCode`. Role is never touched.
   - *Mitigation*: Existing design is robust. **PASS**.

3. **SQL Injection via Sorting or Filtering Parameters**:
   - *Assumption challenged*: Attacker can inject arbitrary SQL through `sort` or search inputs.
   - *Attack scenario*: Submitting `GET /api/watches?sort=price_asc;DROP+TABLE+watches;` or `search=';DROP TABLE watches;--`.
   - *Finding*: The `sort` parameter uses an explicit whitelist (`price_asc`, `price_desc`, `rating`, `newest`), defaulting safely to `ORDER BY rowid ASC`. The `search` parameter is bound as a parameter to `LIKE ?`.
   - *Mitigation*: Parameterized queries eliminate SQL injection vectors. **PASS**.

4. **Inverted Price Range Filters**:
   - *Assumption challenged*: Submitting `minPrice=50000&maxPrice=1000` could cause an unhandled 500 error or SQL crash.
   - *Attack scenario*: `WHERE priceTMT >= 50000 AND priceTMT <= 1000`.
   - *Finding*: Returns HTTP 200 with 0 items, total 0, and min/max 0. Gracefully handled. **PASS**.

5. **Review Rating Boundary Conditions**:
   - *Assumption challenged*: Rating values of 0, 6, 3.5, or non-numeric could distort average ratings.
   - *Attack scenario*: Submitting rating 0 or 6 or string.
   - *Finding*: Explicit integer validation `!Number.isInteger(rating) || rating < 1 || rating > 5` returns HTTP 400 ValidationError. Duplicate submissions by the same user return HTTP 409 Conflict. **PASS**.

6. **Inventory Race Condition / Negative Stock**:
   - *Assumption challenged*: Simultaneous checkout requests could cause stock to drop below zero.
   - *Attack scenario*: Two requests ordering the last 1 remaining unit.
   - *Finding*: Immediate transaction with atomic decrement `WHERE stockCount >= ?` ensures only one checkout succeeds; the second receives HTTP 409 Conflict. **PASS**.

---

## 5. Review Summary & Verified Claims

### Verdict: **APPROVE**

### Findings:
- No Critical, Major, or Minor issues identified. All implementation details adhere to architectural contracts and security requirements.

### Verified Claims Table:
| Claim | Verification Method | Result |
|---|---|---|
| JWT authentication & token issuance | Inspected `auth.ts`; executed `tests/integration/api.test.ts` | PASS |
| RBAC: 401 unauthenticated, 403 non-admin | Inspected `middleware/auth.ts`; verified in `tier1-admin.test.ts` | PASS |
| Trilingual catalog filtering & facets | Inspected `watches.ts`; verified in `tier1-filters.test.ts` | PASS |
| Single PDP watch detail & related watches | Inspected `watches.ts`; verified in `tier1-catalog-localization.test.ts` | PASS |
| Atomic checkout with stock decrement | Inspected `orders.ts`; verified in `tier1-checkout.test.ts` | PASS |
| Review uniqueness and dynamic recalculation | Inspected `reviews.ts`; verified in `tier1-customer-workflows.test.ts` | PASS |
| TypeScript compilation & linting | Executed `npm run lint` | PASS (0 errors) |
| Unit test suite execution | Executed `npm test` | PASS (42/42 passed) |
| Comprehensive E2E test execution | Executed `npm run test:e2e` | PASS (154/154 passed) |
| Overall test suite execution | Executed `npm run test:all` | PASS (251/251 passed) |
| Code coverage > 70% | Executed `npm run test:coverage` | PASS (89.59% stmts, 71.56% branch, 96.51% funcs, 89.92% lines) |

### Coverage Gaps:
- None identified. All functional requirements for Milestone 2 have direct test and implementation coverage.

### Unverified Items:
- None. All claims have been independently reproduced and verified.

---

## 6. Verification Method

To independently verify these findings, run the following commands in the project root:

1. **Linting & Type-Checking**:
   ```powershell
   npm run lint
   ```
   *Expected result*: Exits with code 0 (clean TypeScript check).

2. **Unit Test Suite**:
   ```powershell
   npm test
   ```
   *Expected result*: Exits with code 0 (42/42 tests pass).

3. **E2E Test Suite**:
   ```powershell
   npm run test:e2e
   ```
   *Expected result*: Exits with code 0 (154/154 tests pass).

4. **All Tests**:
   ```powershell
   npm run test:all
   ```
   *Expected result*: Exits with code 0 (251/251 tests pass across 13 test files).

5. **Code Coverage**:
   ```powershell
   npm run test:coverage
   ```
   *Expected result*: Exits with code 0; all 4 metrics exceed the 70% threshold.
