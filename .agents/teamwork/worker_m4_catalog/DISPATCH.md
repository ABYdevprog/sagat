## 2026-10-29T14:11:46Z

You are Worker M4 on the Sagat watch boutique refactor project.

Your Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m4_catalog\
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat

MANDATORY FIRST STEP:
Read the Original Request from:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Also read:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\PROJECT.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_2\survey_storefront.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

File Ownership:
You EXCLUSIVELY own:
- `src/client/pages/CatalogPage.tsx`
- `src/client/components/FilterSidebar.tsx`
- `src/client/components/WatchCard.tsx`
- `src/client/pages/ProductDetailPage.tsx`
- `src/client/components/SpecsTable.tsx`
- `src/client/components/ReviewList.tsx`
- `src/client/components/ReviewForm.tsx`
DO NOT edit Cart, Checkout, Profile, Auth, Header, Footer, HomePage, or dictionary files.

Task Description (Milestone 4: Catalog, Product Detail, Specs & Reviews Localization - Requirement R3):
Replace all hardcoded English strings in your owned files with dynamic calls to `t(...)` using the dictionary keys established in M1:
1. `CatalogPage.tsx`:
   - Active filters chips: use `t('catalog.activeFilters')`, `t('catalog.categoryLabel')`, `t('catalog.movementLabel')`, `t('catalog.brandLabel')`, `t('catalog.strapLabel')`.
   - "In Stock Only" chip: use `t('catalog.filterStockOnly')`.
   - Pagination buttons: use `t('catalog.prevPage')` and `t('catalog.nextPage')`.
   - Breadcrumbs and category labels: localized dynamically.
2. `FilterSidebar.tsx`:
   - Placeholders: `t('catalog.minPricePlaceholder')`, `t('catalog.maxPricePlaceholder')`, `t('catalog.minCasePlaceholder')`, `t('catalog.maxCasePlaceholder')`.
   - Header/label: `t('catalog.filterOptions')`.
3. `WatchCard.tsx`:
   - Ensure badges, stock status, discount pills, and action labels use `t(...)`.
4. `ProductDetailPage.tsx`:
   - Watch Not Found 404 state: `t('product.watchNotFound')`, `t('product.watchNotFoundDesc')`, `t('product.returnToCatalog')`.
   - Review count: `t('product.reviewsCount', { count: watch.reviewCount || 0 })`.
   - Save discount: `t('product.saveDiscount', { percent: discountPercent })`.
   - Availability and vault allocation: `t('product.vaultCount', { count: watch.stockCount })`, `t('product.limitedStockNotice')`.
   - Quantity button aria labels: `t('product.decreaseQty')`, `t('product.increaseQty')`.
   - Assurances: `t('product.authenticCertificate')`, `t('product.insuredDelivery')`, `t('product.warrantyGuarantee', { years: watch.warrantyYears })`.
   - More from brand: `t('product.moreFromBrand', { brand: watch.brand })`.
5. `SpecsTable.tsx`:
   - Spec group titles: `t('product.specsMovement')`, `t('product.specsCase')`, `t('product.specsDial')`, `t('product.specsStrap')`, `t('product.specsFunctions')`.
   - Fallbacks and guarantee text: `t('product.materialFallback')`, `t('product.dialFallback')`, `t('product.officialGuarantee', { years: watch.warrantyYears })`.
6. `ReviewList.tsx` & `ReviewForm.tsx`:
   - Stars count: `t('reviews.starsCount', { stars: ... })` (or `t('reviews.stars', { count: ... })`).
   - Verified Collector: `t('reviews.verifiedCollector')`.
   - Guest sign-in prompt: `t('reviews.guestSignInPrompt')`.
   - Customer fallback: `t('reviews.customerFallback')`.
   - Already reviewed message: `t('reviews.alreadyReviewed')`.
   - Rating aria-label: `t('reviews.rateStarAria', { star: ... })`.
7. Verification:
   - Run `npm run lint` (0 errors).
   - Run `npm run test:unit` (all unit tests must pass).
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts` (all 32 tests must pass).
8. Write your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m4_catalog\handoff.md` and send a message upon completion.


## 2026-10-29T14:22:32Z
**Context**: Milestone 4: Catalog, Product Detail, Specs & Reviews Localization
**Content**: Checking in on your progress regarding localizing CatalogPage, FilterSidebar, WatchCard, ProductDetailPage, SpecsTable, ReviewList, and ReviewForm.
**Action**: Please report your current step, any blockers, or estimated completion.
