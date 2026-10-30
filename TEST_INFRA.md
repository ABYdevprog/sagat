# TEST_INFRA.md: Sagat Horological Platform E2E Test Infrastructure

## 1. Test Philosophy: Opaque-Box & Requirement-Driven

The test architecture for **Sagat** is strictly **opaque-box** and **requirement-driven**:
- **Zero Internal Coupling**: Tests interact strictly via public HTTP REST API endpoints, standard JSON payloads, CLI commands, and public contract interfaces as specified in `PROJECT.md` and `ORIGINAL_REQUEST.md`. No internal private methods, in-memory state monkey-patching, or database internals are coupled to test logic.
- **Authoritative Output Derivation**: Every test expectation is derived directly from the normative requirements in `PROJECT.md` and `ORIGINAL_REQUEST.md`.
- **Determinism & Self-Containment**: Each test case sets up its required state (or uses isolated test fixtures with unique identifiers), executes actions via HTTP/REST, asserts responses, and does not depend on side-effects of test ordering.
- **Portability**: Tests run seamlessly against either a live running server (`http://localhost:5000/api`) or an ephemeral test instance via standard Node.js `fetch` or Supertest.

---

## 2. Feature Inventory & 4-Tier Test Mapping

All 41 features defined in `PROJECT.md` are systematically covered across four verification tiers:

| Feature # | Feature Name | Tier 1 (Feature Coverage) | Tier 2 (Boundaries) | Tier 3 (Pairwise Interactions) | Tier 4 (E2E Scenarios) |
|:---:|---|---|---|---|---|
| **1** | Horological Watch Schema | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **2** | 16+ Pre-seeded Watches | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **3** | Trilingual Dictionaries (`tk`,`ru`,`en`) | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **4** | Database DDL & Relational Schema | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **5** | TMT Currency Engine | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **6** | Seed Script Execution | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **7** | User Registration & Login | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **8** | Customer Profile & Orders | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **9** | Role-Based Access Control (RBAC) | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **10** | Multi-Faceted Catalog Query | `tier1-filters.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **11** | Catalog Sorting & Search | `tier1-filters.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **12** | Dynamic Filter Facets | `tier1-filters.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **13** | Single Watch Detail API | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **14** | Wishlist API | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **15** | Customer Reviews & Ratings | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **16** | Persistent Cart API | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **17** | Atomic Checkout API | `tier1-checkout.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **18** | Order Lifecycle Management | `tier1-checkout.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **19** | Inventory Restock on Cancel | `tier1-checkout.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **20** | Admin Watch Management API | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **21** | Admin Order Management API | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **22** | Admin Review Moderation API | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **23** | Admin Sales Analytics API | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **24** | Storefront Layout & Header Contract | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **25** | Interactive Catalog & Filters Contract | `tier1-filters.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **26** | Watch Card & Quick Info Contract | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **27** | Product Detail Page (PDP) Contract | `tier1-catalog-localization.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **28** | Customer Wishlist Page Contract | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **29** | Cart Drawer & Cart Page Contract | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **30** | Checkout Flow Page Contract | `tier1-checkout.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **31** | Order Confirmation & History Contract | `tier1-checkout.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **32** | Customer Auth Pages Contract | `tier1-customer-workflows.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **33** | Admin Dashboard UI Contract | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **34** | Admin Watch Management UI Contract | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **35** | Admin Order Management UI Contract | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **36** | Admin Review Moderation UI Contract | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **37** | Admin Route Protection Contract | `tier1-admin.test.ts` | `tier2-boundaries.test.ts` | `tier3-combinations.test.ts` | `tier4-scenarios.test.ts` |
| **38** | E2E Test Suite (Tiers 1-4) | Overall Test Harness | Overall Test Harness | Overall Test Harness | Overall Test Harness |
| **39** | Unit & Integration Verification | Vitest runner integration | Boundary checks | Concurrency checks | Scenario validations |
| **40** | Adversarial Coverage Hardening | Validated via T2/T3/T4 | Extreme edge stress | Race conditions | End-to-end resilience |
| **41** | English Documentation & Docs | Verified via test report | Documentation check | Documentation check | Documentation check |

---

## 3. Test Runner & Architecture

### Configuration & Runner Stack
- **Framework**: Vitest (or Node.js native test runner via `tsx` / `ts-node`).
- **HTTP Transport**: Standard native `fetch` (built into Node.js 18+) with configured timeouts and typed response parsing.
- **Environment Configuration**:
  - `TEST_API_URL`: Base URL for the running API (defaults to `http://localhost:5000/api`).
  - `SAGAT_DB_PATH`: Database path for backend instances (supports `:memory:` or `data/sagat.db`).
  - `NODE_ENV`: Set to `test`.

### Commands
```bash
# Run all E2E test suites (Tiers 1-4)
npm run test:e2e

# Run individual tiers
npx vitest run tests/e2e/tier1-catalog-localization.test.ts
npx vitest run tests/e2e/tier1-filters.test.ts
npx vitest run tests/e2e/tier1-customer-workflows.test.ts
npx vitest run tests/e2e/tier1-checkout.test.ts
npx vitest run tests/e2e/tier1-admin.test.ts
npx vitest run tests/e2e/tier2-boundaries.test.ts
npx vitest run tests/e2e/tier3-combinations.test.ts
npx vitest run tests/e2e/tier4-scenarios.test.ts

# Run with coverage
npm run test:coverage
```

---

## 4. Coverage Thresholds & Assertions

1. **Tier 1 (Feature Coverage)**:
   - Minimum **>=5 distinct test cases / deep assertion blocks** per feature.
   - Verifies the canonical happy paths, input/output contracts, and HTTP status codes (200, 201, 400, 401, 403, 404, 409).
2. **Tier 2 (Boundary & Corner Cases)**:
   - Minimum **>=5 test cases** per feature domain.
   - Tests zeroes, max integers, boundary millimeters for watch diameters, zero-stock ordering, 1 vs 5 star ratings, decimal rounding in TMT, extreme string lengths, and Turkmen unicode characters (`ç`, `ä`, `ž`, `ň`, `ö`, `ş`, `ü`, `ý`).
3. **Tier 3 (Pairwise Interactions)**:
   - Multi-dimensional matrix testing: multiple simultaneous filter criteria (Movement × Strap × Diameter × Price), search + sorting combinations, multi-item cart operations with mixed inventory availability, and order status transitions triggering inventory side-effects.
4. **Tier 4 (Real-World Application Scenarios)**:
   - Full end-to-end multi-step flows simulating real customer journeys and store administration:
     - Trilingual browsing, filtering, wishlist, cart, registration, checkout with `SAGAT-XXXXXX` order reference.
     - Review submission and admin moderation lifecycle.
     - Low-stock inventory alert triggering, stock replenishment, and order fulfillment.
     - Order cancellation and atomic inventory reclaim.
