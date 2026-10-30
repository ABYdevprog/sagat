# Storefront UI Localization Survey Handoff Report

**Agent**: Explorer 2  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_2\`  
**Milestone**: Phase 1 Discovery — Storefront i18n & Localization Survey (Requirement R3)  
**Date**: 2026-10-29  
**Output Document**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_2\survey_storefront.md`

---

## 1. Observation

Direct observations and evidence collected across the codebase:

1. **Existing Translation Dictionaries & Parity**:
   - `src/shared/i18n/en.json`, `tk.json`, and `ru.json` each contain exactly 247 leaf keys across 11 root namespaces:
     ```
     Total keys - EN: 247 TK: 247 RU: 247
     Missing in TK: []
     Missing in RU: []
     ```
   - Automated unit tests (`tests/unit/i18n.test.ts:27-33` and `tests/unit/challenger-m3-verification.test.ts:89-98`) strictly verify:
     ```ts
     expect(tkKeys).toEqual(enKeys);
     expect(ruKeys).toEqual(enKeys);
     ```
   - `tests/unit/catalog-diversity-i18n-challenge.test.ts:169-184` enforces identical template variables (e.g. `{count}`) across translations:
     ```ts
     expect(tkVars).toBe(enVars);
     expect(ruVars).toBe(enVars);
     ```

2. **Hardcoded Strings in Storefront Pages**:
   - `src/client/pages/HomePage.tsx`:
     - Lines 36-43: `curatedBrands` array has hardcoded origins (`'Geneva, Switzerland'`, `'Tokyo, Japan'`) and slogans (`'Exquisite Heritage'`, `'Tough Solar Engineering'`).
     - Lines 50, 57, 64, 71: `categoryTiers` descriptions are hardcoded in English (e.g. `'Haute Horlogerie, precious metals, and intricate mechanical complications.'`).
     - Line 89: `<span>Turkmenistan&apos;s Premier Horological Boutique</span>`.
     - Line 97: Description appended to hero subtitle: `. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in Turkmenistani Manat (TMT).` (targeted for removal per R2).
     - Line 112: `Explore Haute Horlogerie` (targeted for removal per R2).
     - Lines 120, 124, 127, 128: Quick Metrics hardcoded text (`'Authentic Swiss & JP'`, `'Direct Pricing'`, `'5 Velayats'`, `'Free Door Delivery'`).
     - Lines 139, 176, 179, 200, 213, 216: Section headings and labels (`'Curated Selection'`, `'Horological Archetypes'`, `'Collections by Purpose'`, `'Explore'`, `'Maisons of Distinction'`, `'Curated Watchmakers'`).
   - `src/client/pages/CatalogPage.tsx`:
     - Line 154: Category breadcrumb renders raw `activeFilters.category.toLowerCase()`.
     - Lines 216, 219, 227, 235, 243: Active filter chips render hardcoded English prefixes (`Active filters:`, `Category:`, `Movement:`, `Brand:`, `Strap:`).
     - Line 251: `<span>In Stock Only</span>` is hardcoded despite `catalog.filterStockOnly` existing in dictionary.
     - Lines 325, 337: Pagination buttons render `<span>Previous</span>` and `<span>Next</span>`.
   - `src/client/pages/ProductDetailPage.tsx`:
     - Lines 101, 102-104, 109: 404 Watch Not Found state (`'Watch Not Found'`, `'The requested horological piece may have been moved...'`, `'Return to Catalog'`).
     - Line 194: Category badge displays unlocalized enum `{watch.category}`.
     - Line 225: `{watch.reviewCount || 0} reviews` hardcodes `'reviews'`.
     - Line 241: `Save {discountPercent}%` hardcodes `'Save'`.
     - Line 254: `<span ...>Availability:</span>`.
     - Line 263: `{t('common.inStock')} ({watch.stockCount} timepieces in vault)` hardcodes vault piece count text.
     - Line 269: `High demand model. Vault allocation is strictly limited.`.
     - Lines 284, 296: Hardcoded aria-labels (`"Decrease quantity"`, `"Increase quantity"`).
     - Lines 347, 350, 354: Assurances (`'100% Authentic Certificate'`, `'Insured Courier Delivery'`, `'{watch.warrantyYears} Years Guarantee'`).
     - Line 384: `More from {watch.brand} &rarr;`.
   - `src/client/pages/CartPage.tsx`:
     - Line 79-80: `{t('cart.freeShipping')} across Turkmenistan unlocked!`.
     - Line 83: `Add ... more to get free delivery`.
     - Line 128: `Unit Price:`.
     - Lines 231, 235: Assurances (`'Original Swiss & Japanese Timepieces with Certificate'`, `'Insured Door-to-Door Courier Delivery in Turkmenistan'`).
   - `src/client/pages/CheckoutPage.tsx`:
     - Lines 63, 67, 71: Validation messages (`'Full recipient name is required.'`, `'A valid Turkmenistan phone number is required...'`, `'Delivery address line is required.'`).
     - Lines 107-108, 110: Errors (`'One or more watches in your cart became unavailable...'`, `'Failed to place order. Please review your details and try again.'`).
     - Lines 129, 139: Conflict header and action (`'Inventory Conflict (409)'`, `'Update Cart'`).
     - Line 252: Placeholder `'Gate code, convenient delivery hour, landmark...'`.
     - Lines 288-289, 313-314: Payment method descriptions (`'Pay in Turkmenistani Manat cash...'`, `'Our courier will bring an Altyn Asyr bank card...'`).
     - Line 344: `Qty: {item.quantity}`.
     - Line 394: `Safe & Guaranteed Authentic Timepieces`.
   - `src/client/pages/OrderConfirmationPage.tsx`:
     - Lines 56-59: Step labels in status tracker (`'Order Confirmed'`, `'Processing & Assembly'`, `'Dispatched for Delivery'`, `'Successfully Delivered'`).
     - Line 88: `Reference:`.
     - Line 95: `title="Copy order reference"`.
     - Line 106: `Order Status Tracker`.
     - Line 111: `This order has been cancelled. Reserved watch stock was returned to inventory.`.
     - Lines 148, 152, 156, 160, 164, 168: Section headings and recipient field labels.
     - Line 169: Hardcoded `'Bank Card upon Delivery (Altyn Asyr POS)' : 'Cash on Delivery'`.
     - Line 177, 181, 187, 190, 197: Summary headings and labels (`'Financial Summary'`, `'Subtotal:'`, `'Delivery Fee:'`, `'FREE'`, `'Grand Total:'`).
     - Line 210: `Items in this Order ({order.items.length})`.
     - Line 251: `Continue Shopping`.
     - Line 259: `Print Receipt`.
   - `src/client/pages/WishlistPage.tsx`:
     - Line 25: `Your Saved Wishlist`.
     - Lines 26-28: `You haven't added any timepieces to your favorites list yet. Discover our master horology collection.`.
     - Lines 48-49: `{wishlistCount} saved timepiece...`.
     - Line 55: `Continue Browsing &rarr;`.
     - Line 112: `Move to Cart`.
     - Line 117: `title="Remove from favorites"`.
   - `src/client/pages/ProfilePage.tsx`:
     - Lines 55, 68: `alert(err.message || 'Failed to cancel order.');` and `alert(err.message || 'Failed to update profile.');`.
     - Lines 78, 84, 90, 96, 102: Status pill strings (`'Pending'`, `'Processing'`, `'Dispatched'`, `'Delivered'`, `'Cancelled'`).
     - Line 188: `Explore Collection`.
     - Line 228: `Total Amount:`.
     - Lines 240, 247: `Cancel Order` and `Track Details`.
     - Lines 331, 333-339, 352: Order cancellation confirmation modal (`'Confirm Order Cancellation'`, `'Are you sure you want to cancel order ...?'`, `'Yes, Cancel Order'`).
   - `src/client/pages/LoginPage.tsx` & `RegisterPage.tsx`:
     - `LoginPage.tsx:46`: Subtitle `'Timeless Elegance & Precision Timepieces in Turkmenistan'`.
     - `LoginPage.tsx:106, 114, 121`: `'Demo Test Credentials'`, `'Fill Customer'`, `'Fill Admin'`.
     - `RegisterPage.tsx:47`: `'Password must contain uppercase, lowercase, and numeric characters.'`.
     - `RegisterPage.tsx:79`: `'Join Sagat for Exclusive Horological Access in Turkmenistan'`.
     - `RegisterPage.tsx:157`: `placeholder="Min 8 chars, 1 uppercase, 1 number"`.

3. **Hardcoded Strings in Storefront Components**:
   - `src/client/components/Header.tsx`:
     - Lines 52-54: Announcement bar with `'Ashgabat, Turkmenistan'` (R1 requires complete removal).
     - Lines 60-71: Clock icon container and `'Turkmenistan'` subtitle (R1 requires wordmark `"SAGAT"` only).
     - Line 126: `aria-label="Open Cart"`.
   - `src/client/components/Footer.tsx`:
     - Lines 20, 21, 30, 31, 40, 41: Horological pillars (`'100% Certified Authentic'`, `'Nationwide Delivery'`, `'Official Warranty'` and descriptions).
     - Lines 62-64: Boutique description `'Turkmenistan's premier destination for luxury...'`.
     - Line 66: Motto `'Wagtyň dowamynda öçmejek gözellik'` is statically in Turkmen and does not adapt when locale is `ru` or `en`.
     - Lines 107, 127, 136, 141: `'Customer Care'`, `'Track Order'`, `'Boutique Location'`, address line.
     - Lines 154-156: Bordered `'Currency Notice'` box (R4 requires removal).
     - Line 162: `© ... Sagat Watch Boutique. All rights reserved.`.
     - Lines 164-167: `'TMT Currency Denominated • Trilingual Platform (TK / RU / EN)'` (R4 requires removal).
   - `src/client/components/SpecsTable.tsx`:
     - Lines 14, 23, 35, 42, 50: Group titles (`'Movement & Caliber'`, `'Case & Dimensions'`, `'Dial & Crystal'`, `'Strap & Clasp'`, `'Performance & Functions'`).
     - Lines 25, 58, 62: Fallbacks and templates (`'Stainless Steel'`, `'Timekeeping'`, `${watch.warrantyYears} Years Official Guarantee`).
   - `src/client/components/ReviewList.tsx` & `ReviewForm.tsx`:
     - `ReviewList.tsx:73`: `{stars} stars`.
     - `ReviewList.tsx:110`: Fallback `'Verified Collector'`.
     - `ReviewForm.tsx:34`: Guest sign-in prompt.
     - `ReviewForm.tsx:67`: Fallback `'Customer'`.
     - `ReviewForm.tsx:78`: Conflict error `'You have already submitted a review for this watch.'`.
     - `ReviewForm.tsx:131`: `aria-label={\`Rate ${star} stars\`}`.
   - `src/client/components/CartDrawer.tsx`:
     - Line 93: `Add ... for free delivery`.
     - Line 247: Button label `{t('cart.title')}` ("Your Shopping Cart") instead of "View Cart".
     - Line 253: `100% Authentic Watches & Official Warranty`.
   - `src/client/components/FilterSidebar.tsx`:
     - Lines 204, 218: `Min TMT`, `Max TMT` (existing keys `catalog.minPrice` and `catalog.maxPrice` bypassed).
     - Lines 241, 255: `Min (mm)`, `Max (mm)`.
     - Line 368: `Filter Options`.
   - `src/client/components/LanguageSwitcher.tsx`:
     - Line 56: `aria-label="Select Language"`.

---

## 2. Logic Chain

1. **Premise 1 (R3 Requirement)**: Requirement R3 mandates that all hardcoded English strings across all storefront pages and components must be replaced with dynamic `t(...)` calls, and that `en.json`, `tk.json`, and `ru.json` maintain 100% key parity so switching languages reflects immediately in the UI.
2. **Premise 2 (Empirical Findings)**: As documented in Section 1, over 65 visible user-facing strings and fallbacks across 10 pages and 11 components are currently hardcoded in English, completely bypassing language switching.
3. **Premise 3 (Test Suite Constraints)**: `tests/unit/i18n.test.ts` and `tests/unit/challenger-m3-verification.test.ts` test that `enKeys.length === tkKeys.length === ruKeys.length` and that every key path resolves to a valid non-empty string in all 3 languages. In addition, `tests/unit/catalog-diversity-i18n-challenge.test.ts` validates that parameter placeholder signatures match identically across all 3 languages.
4. **Deduction**: Therefore, achieving full localization compliance without introducing build or test regressions requires:
   - Defining consistent, namespaced translation keys for each identified string.
   - Populating matching translation entries simultaneously across `en.json`, `tk.json`, and `ru.json` with identical parameter variable names.
   - Updating storefront components to replace raw English text with `t(...)` calls.
   - Concurrently executing the layout cleanups required by R1, R2, and R4 (removing header announcement bar, removing hero secondary button and subtitle suffix text, removing footer currency notice box and bottom-right platform string, and updating logos to plain-text "SAGAT").

---

## 3. Caveats

- **Admin Pages Scope**: Admin pages (`src/client/pages/admin/*`) were not in the scope of this storefront survey, as dispatch specifically scoped the task to Storefront Pages and Components.
- **Backend-Driven Data**: Product model names (`watch.modelName`), brand names (`watch.brand`), and caliber references (`watch.caliber`) are international horological proper nouns and are stored once in the database, whereas watch descriptions have trilingual column support (`descriptionEn`, `descriptionTk`, `descriptionRu`) which `ProductDetailPage.tsx:124-130` correctly selects based on `locale`.
- **Database Seed Content**: No schema alterations are needed for storefront UI localization since all UI labels and messages reside in client/shared i18n JSON files.

---

## 4. Conclusion

The storefront currently contains over 65 hardcoded English strings spanning critical customer flows (catalog filtering, PDP details, specs table, cart drawers, checkout validation, order confirmation, profile settings, and footer). 

A comprehensive, itemized catalogue has been compiled with exact file paths, line numbers, and proposed translation keys in all three supported languages (English, Turkmen, Russian) in:
`C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_2\survey_storefront.md`

Implementing these proposed dictionary additions and component replacements will achieve 100% language switching parity and satisfy Acceptance Criteria for R3.

---

## 5. Verification Method

To independently verify the survey observations and subsequent refactoring:

1. **Verify Key Parity**:
   ```bash
   npx vitest run tests/unit/i18n.test.ts
   npx vitest run tests/unit/challenger-m3-verification.test.ts
   ```
   *Expected result*: All dictionary parity and key resolution tests pass with 0 errors.

2. **Verify TypeScript & Linting**:
   ```bash
   npm run lint
   ```
   *Expected result*: `tsc --noEmit` exits with 0 errors.

3. **Verify Production Build**:
   ```bash
   npm run build
   ```
   *Expected result*: `tsc -p tsconfig.server.json && vite build` completes successfully.

4. **Verify Full Test Suite**:
   ```bash
   npm run test:all
   ```
   *Expected result*: All unit, integration, and e2e test suites pass.

5. **Invalidation Conditions**:
   - If any new key is added to `en.json` but omitted from `tk.json` or `ru.json`, `tests/unit/i18n.test.ts` will fail immediately with `AssertionError: expected tkKeys to deeply equal enKeys`.
   - If parameter names differ (e.g. `{count}` in EN vs `{sany}` in TK), `tests/unit/catalog-diversity-i18n-challenge.test.ts` will fail on `expect(tkVars).toBe(enVars)`.
