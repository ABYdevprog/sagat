## 2026-10-28T21:25:20Z
[Message] timestamp=2026-10-28T21:25:20Z sender=53a33f42-00c7-4451-b5f4-55067c34f6b1 priority=MESSAGE_PRIORITY_HIGH content=You are worker_m2, the Worker Agent for Milestone 2: Core REST API & Business Logic.
Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m2
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat
Original Request Path: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Master Project Specification: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md
API Specification: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_2\report.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

You MUST read C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md and C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md before starting work.
Also inspect `tests/e2e/test-client.ts` and `tests/e2e/tier1-*.test.ts` to ensure exact route paths, request payloads, and response structures match.

Your implementation tasks:
1. `src/server/middleware/auth.ts`:
   - `authenticateToken`: extracts Bearer token, verifies JWT with `JWT_SECRET`, attaches `req.user` (`{ id, email, role }`). Returns HTTP 401 if missing or invalid.
   - `requireAdmin`: checks `req.user && req.user.role === 'ADMIN'`. Returns HTTP 401 if not authenticated, HTTP 403 if authenticated but not admin.
   - `optionalAuth`: attaches user if valid token present, otherwise continues as guest.
2. `src/server/middleware/error.ts`:
   - Central error handler returning `{ error: message }` with appropriate status code.
3. `src/server/routes/auth.ts` (/api/auth):
   - POST `/register`: validates inputs, checks email uniqueness (collated nocase), hashes password with bcrypt, creates user, issues JWT.
   - POST `/login`: validates credentials with bcrypt, issues JWT, returns user info.
   - GET `/me` / `/profile`: returns current user profile.
   - PUT `/profile`: updates customer profile (name, phone, address).
4. `src/server/routes/watches.ts` (/api/watches):
   - GET `/`: multi-faceted catalog query:
     - Filters: `movement`, `caseDiameterMin`, `caseDiameterMax`, `waterResistanceMin`, `strapMaterial`, `brand`, `category`, `priceMin`, `priceMax`, `inStockOnly`, `search`.
     - Sorting: `price_asc`, `price_desc`, `rating`, `newest`.
     - Returns `{ watches, total, page, totalPages, facets }` where facets computes dynamic counts per brand, movement, category, strap matching the current filtered scope.
   - GET `/:id`: returns single watch by id or referenceNumber, with full technical specs, multi-angle imageUrls, trilingual descriptions, stock status, averageRating, reviewCount, and related watches.
5. `src/server/routes/wishlist.ts` (/api/wishlist):
   - GET `/`: returns current user's saved watches.
   - POST `/:watchId`: adds watch to favorites (guarded against duplicates).
   - DELETE `/:watchId`: removes watch from favorites.
6. `src/server/routes/cart.ts` (/api/cart):
   - Supports both authenticated users (`req.user.id`) and guest sessions (`x-guest-session-id` header or body).
   - GET `/`: returns items, quantities, subtotal, shipping fee, total in TMT (using `calculateCartTotals`).
   - POST `/`: adds watch to cart. Validates quantity against `watch.stockCount`.
   - PUT `/:itemId` / `/:watchId`: updates quantity (validating available stock).
   - DELETE `/:itemId`: removes item.
   - DELETE `/`: clears cart.
7. `src/server/routes/orders.ts` (/api/orders):
   - POST `/checkout`: creates order inside atomic transaction (`runTransaction`).
     - Validates stock for all items. If any item exceeds stock, aborts with HTTP 409 Conflict `{ error: 'Insufficient stock...' }`.
     - Decrements inventory atomically (`UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?`).
     - Generates unique reference e.g. `SAGAT-XXXXXX`.
     - Inserts order record with customer delivery details and payment method (e.g. `CASH_ON_DELIVERY`, `CARD_ON_DELIVERY`).
     - Clears user/guest cart.
     - Returns `{ order, reference, totalTMT }`.
   - GET `/my-orders`: returns logged-in customer's order history.
   - GET `/:reference`: returns order details by reference number.
8. `src/server/routes/reviews.ts` (/api/reviews):
   - POST `/`: authenticated customer submits 1-5 star rating and written review.
     - Compound unique constraint `(userId, watchId)` prevents duplicate review bombing.
     - Recalculates watch `averageRating` (rounded to 1 decimal place) and `reviewCount` atomically inside a transaction.
   - GET `/watch/:watchId`: returns list of approved reviews for the watch.
9. `src/server/routes/admin.ts` (/api/admin):
   - All endpoints protected by `requireAdmin`.
   - POST `/watches`: creates new watch with full technical specs.
   - PUT `/watches/:id`: updates watch details, stock count, and TMT price.
   - DELETE `/watches/:id`: deletes watch (or soft-deletes if order history exists).
   - GET `/orders`: lists all orders with status filter.
   - PATCH `/orders/:id/status`: updates order status (PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELLED).
     - CRITICAL: If new status is CANCELLED, atomically restore product stock!
   - GET `/reviews`: lists all customer reviews for moderation.
   - DELETE `/reviews/:id`: deletes customer review and atomically recalculates watch averageRating and reviewCount.
   - GET `/analytics`: returns `{ totalRevenueTmt, totalOrders, statusCounts, lowStockWatches, topSellingWatches }` in TMT.
10. `src/server/app.ts` & `src/server/index.ts`:
    - Express app with CORS, JSON body parser, route mounting at `/api/*`.
    - Server listener starting on port 5000 (or `process.env.PORT`).
11. Integration Testing:
    - Author integration tests in `tests/integration/api.test.ts` using Supertest against `app.ts` with test database.
    - Run `npm test` and `npm run test:coverage` (ensuring >70% coverage on business logic).
    - Run `npm run lint` and `npm run build:server`.
    - Run `npm run test:e2e` (or vitest run tests/e2e) to verify E2E test suites pass against the API!

Report all executed commands, terminal outputs, and test results in `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m2\handoff.md`. Send a message when complete.
