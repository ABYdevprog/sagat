# Handoff Report: Specification Mining for i18n & Test Tooling

**Agent**: Spec Miner (Explorer 3)  
**Task**: In-depth investigation of i18n architecture, translation dictionaries, key parity, and verification test tooling  
**Deliverable**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_i18n\survey_i18n.md`  
**Timestamp**: 2026-10-29T13:40:00Z  

---

### 1. Observation
1. **Dictionary Locations & Metrics**:
   - `src/shared/i18n/en.json` (10,658 bytes, 247 leaf keys)
   - `src/shared/i18n/tk.json` (11,312 bytes, 247 leaf keys)
   - `src/shared/i18n/ru.json` (15,062 bytes, 247 leaf keys)
   - Discovered 13 top-level namespaces: `admin`, `auth`, `cart`, `catalog`, `checkout`, `common`, `errors`, `home`, `nav`, `orders`, `product`, `profile`, `reviews`.
   - Node deep comparison tool command:
     `Leaf count EN: 247, TK: 247, RU: 247; in EN but not TK: []; in TK but not EN: []; in EN but not RU: []; in RU but not EN: []`.
   - 6 keys contain variable interpolation `{var}`: `common.lowStock`, `common.itemsCount`, `common.page`, `cart.stockLimitReached`, `reviews.basedOnReviews`, `reviews.stars`.
2. **i18n Core Mechanism**:
   - `src/client/context/I18nContext.tsx`: exports `I18nProvider`, `useI18n()`, `I18nContextType`.
   - Key lookup ladder in `t(keyPath, vars)`:
     1. Active locale dict (`DICTIONARIES[locale]`).
     2. Fallback locale dict (`DICTIONARIES['en']`).
     3. Literal `keyPath` string fallback.
   - Persistence: `localStorage.getItem('sagat_locale')` / `localStorage.setItem('sagat_locale', locale)` and `document.documentElement.lang = locale;`.
   - Configuration in `src/shared/constants.ts`: `DEFAULT_LOCALE = 'tk'`, `FALLBACK_LOCALE = 'en'`, `SUPPORTED_LOCALES = ['tk', 'ru', 'en']`.
   - `src/client/components/LanguageSwitcher.tsx`: renders dropdown or pill switcher variants with native names and emoji flags.
3. **Hardcoded UI Strings Observed in Components**:
   - `Header.tsx` (lines 52–54): Top announcement banner bar: `Ashgabat, Turkmenistan`.
   - `Header.tsx` (lines 61–71): Logo contains `<Clock className="w-6 h-6 stroke-[2.5]" />` and `<span ...>Turkmenistan</span>`.
   - `HomePage.tsx` (line 97): Hardcoded English appended to hero subtitle: `. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in Turkmenistani Manat (TMT).`.
   - `HomePage.tsx` (lines 110–114): Secondary hero button `<Link ...>Explore Haute Horlogerie</Link>`.
   - `HomePage.tsx` (lines 117–130): Hero quick metrics: `"100%" / "Authentic Swiss & JP"`, `"TMT" / "Direct Pricing"`, `"5 Velayats" / "Free Door Delivery"`.
   - `Footer.tsx` (lines 20–42): Horological pillars: `"100% Certified Authentic"`, `"Nationwide Delivery"`, `"Official Warranty"`.
   - `Footer.tsx` (lines 54–67): Logo clock icon and hardcoded English brand description.
   - `Footer.tsx` (lines 154–156): Bordered Currency Notice box.
   - `Footer.tsx` (lines 163–167): Bottom-right line: `"TMT Currency Denominated • Trilingual Platform (TK / RU / EN)"`.
   - `CatalogPage.tsx`, `ProductDetailPage.tsx`, `CartPage.tsx`, `CheckoutPage.tsx`, `OrderConfirmationPage.tsx`, `WishlistPage.tsx`, `ProfilePage.tsx`: Multiple hardcoded English labels and placeholders identified and inventoried in `survey_i18n.md`.
4. **Verification Scripts & Test Tooling**:
   - `package.json` scripts: `lint` (`tsc --noEmit`), `build` (`tsc -p tsconfig.server.json && vite build`), `test:all` (`vitest run`).
   - `vitest.config.ts`: Vitest 5.0.5 with `globalSetup: './tests/e2e/global-setup.ts'`, `fileParallelism: false`.
   - Test execution results:
     - `npm run lint`: Exited 0 (0 errors).
     - `npm run build`: Exited 0 (dist/client and server artifacts built in 11.77s).
     - `npm run test:all`: Exited 0 (18 test files passed, 315/315 tests passed in 34.68s).
   - Automated Parity Suites: `tests/unit/i18n.test.ts`, `tests/unit/catalog-diversity-i18n-challenge.test.ts`, `tests/unit/challenger-m3-verification.test.ts`, `tests/unit/client.test.ts`, and `tests/e2e/tier1-catalog-localization.test.ts`.

---

### 2. Logic Chain
1. **Dictionary Integrity vs UI Coverage**:
   - Observations 1 & 2 show that the core i18n architecture and current 247 dictionary keys are robust, with 100% parity across `tk`, `ru`, and `en`.
   - Observation 3 shows that multiple storefront pages (`Header`, `HomePage`, `Footer`, `Catalog`, `PDP`, `Cart`, `Checkout`, `OrderConfirmation`, `Wishlist`, `Profile`) render hardcoded English strings directly, without calling `t(...)`.
   - Therefore, to satisfy R1–R4 from `ORIGINAL_REQUEST.md`, new keys must be introduced to translate these strings into Turkmen, Russian, and English.
2. **Strict Test Constraints**:
   - Observation 4 shows that 5 separate automated test suites enforce strict key equality (`tkKeys.toEqual(enKeys)` and `ruKeys.toEqual(enKeys)`), leaf string non-emptiness, and variable interpolation matching.
   - Therefore, any new key added to `en.json` must be synchronously added to `tk.json` and `ru.json` with matching variable names, or `npm run test:all` will fail.
3. **Execution Safety**:
   - Observation 4 confirms that the project currently builds cleanly and passes all 315 tests. Refactoring will have a deterministic green baseline.

---

### 3. Caveats
- No changes to source code or dictionary files were made during this turn (Spec Miner is strictly read-only).
- Future additions to `src/shared/i18n/` must strictly use UTF-8 without BOM to prevent JSON parse failures in Node.js.
- Database seeds contain watch descriptions in three separate columns (`descriptionTk`, `descriptionRu`, `descriptionEn`); these are separate from the UI localization dictionaries.

---

### 4. Conclusion
The i18n foundation and test verification tooling in Sagat are mature, robust, and operating at 100% test pass rate. The refactor required by `ORIGINAL_REQUEST.md` consists of:
1. Adding ~80 new dictionary keys symmetrically across `tk.json`, `ru.json`, and `en.json` (as mapped out in `survey_i18n.md`).
2. Cleaning up `Header.tsx` (remove announcement banner; brand wordmark "SAGAT" only).
3. Adjusting `HomePage.tsx` (remove secondary hero CTA button and appended English sentence; dynamically localize hero metrics via `t(...)`).
4. Cleaning up `Footer.tsx` (remove currency notice box and bottom-right tagline; brand wordmark "SAGAT" only; localize pillars and footer columns via `t(...)`).
5. Replacing all hardcoded English strings across storefront components with `t(...)` calls.
6. Verifying that `npm run lint`, `npm run build`, and `npm run test:all` all continue to pass with 0 errors.

---

### 5. Verification Method
To independently verify these findings:
1. **Inspect Survey Report**:
   `view_file C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\spec_miner_i18n\survey_i18n.md`
2. **Execute Static Linting**:
   `npm run lint` -> Observe 0 TypeScript errors.
3. **Execute Full Build**:
   `npm run build` -> Observe successful client and server build.
4. **Execute All Test Suites**:
   `npm run test:all` -> Observe 18 test files and 315 tests passing.
5. **Verify Key Parity**:
   `npm run test:unit` -> Observe `tests/unit/i18n.test.ts` and `catalog-diversity-i18n-challenge.test.ts` pass in <1s.
