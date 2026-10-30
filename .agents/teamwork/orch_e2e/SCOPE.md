# SCOPE: E2E Testing Track

## Objective
Build the comprehensive opaque-box E2E test suite for "Sagat" based on ORIGINAL_REQUEST.md and PROJECT.md:
1. Formulate `TEST_INFRA.md` at project root documenting test runner, architecture, and coverage thresholds.
2. Implement 4-tier systematic test suites in `tests/e2e/`:
   - Tier 1: Feature Coverage (>=5 test cases per feature across all inventoried features).
   - Tier 2: Boundary & Corner Cases (>=5 per feature).
   - Tier 3: Cross-Feature Combinations (pairwise interaction testing).
   - Tier 4: Real-World Application Scenarios (end-to-end shopping, checkout, admin workflows).
3. Ensure tests execute deterministically against the application entry points.
4. When complete, publish `TEST_READY.md` at the project root with runner command, tier breakdown, and feature checklist.
