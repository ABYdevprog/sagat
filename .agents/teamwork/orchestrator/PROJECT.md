# Project: Sagat Watch Boutique Production Refactor

## Architecture
- Client: React 18 + Vite + TailwindCSS + Lucide Icons + React Router DOM
- i18n Core: `src/client/context/I18nContext.tsx` with `useI18n()` hook, `t(key, vars)`
- Dictionaries: `src/shared/i18n/{tk,ru,en}.json` (JSON UTF-8, flat/nested keys, strict mutual parity: 446 keys each)
- Testing: Vitest (`npm run test:all`, `npm run test:unit`, `tests/unit/*`, `tests/e2e/*`: 411 tests passing)
- Verification: TypeScript check (`npm run lint`), build (`npm run build`)

## Feature Inventory
| # | Feature | Description | Milestone | Source | Status |
|---|---------|-------------|-----------|--------|--------|
| 1 | Header Announcement Banner Removal | Remove top announcement banner bar from Header.tsx | M2 | ORIGINAL_REQUEST §R1 | DONE |
| 2 | Header Brand Logo Update | Display solely plain text wordmark "SAGAT", remove Clock icon container & "TURKMENISTAN" subtitle | M2 | ORIGINAL_REQUEST §R1 | DONE |
| 3 | Footer Brand Logo Update | Display solely plain text wordmark "SAGAT", remove Clock icon container | M2 | ORIGINAL_REQUEST §R1 | DONE |
| 4 | Hero Subtitle Suffix Removal | Remove hardcoded English sentence appended to hero subtitle | M3 | ORIGINAL_REQUEST §R2 | DONE |
| 5 | Hero Secondary Button Removal | Remove secondary hero action button ("Explore Haute Horlogerie") | M3 | ORIGINAL_REQUEST §R2 | DONE |
| 6 | Hero Quick Metrics Dynamic Localization | Dynamically translate quick metrics titles & subtitles across TK, RU, EN | M3 | ORIGINAL_REQUEST §R2 | DONE |
| 7 | Footer Currency Notice Removal | Remove bordered "Currency Notice" box in column 4 of Footer.tsx | M2 | ORIGINAL_REQUEST §R4 | DONE |
| 8 | Footer Tagline Removal | Remove bottom-right text line ("TMT Currency Denominated • Trilingual Platform (TK / RU / EN)") | M2 | ORIGINAL_REQUEST §R4 | DONE |
| 9 | Footer Dynamic Localization | Localize value proposition pillars, boutique details, customer care, and copyright notice | M2 | ORIGINAL_REQUEST §R4 | DONE |
| 10 | Translation Dictionaries Parity | Add all required keys across all namespaces with 100% mutual parity and variable alignment across tk, ru, en | M1 | ORIGINAL_REQUEST §R3 | DONE |
| 11 | HomePage Sections Localization | Localize curated brands, category tier descriptions, badge, and section headers in HomePage.tsx | M3 | ORIGINAL_REQUEST §R3 | DONE |
| 12 | Catalog & Filter Localization | Localize active filter chips, stock status, pagination, min/max placeholders, badges | M4 | ORIGINAL_REQUEST §R3 | DONE |
| 13 | Product Detail & Specs Localization | Localize 404 state, category badge, reviews count, save discount, availability, vault stock text, assurances, specs table groups and labels | M4 | ORIGINAL_REQUEST §R3 | DONE |
| 14 | Reviews Component Localization | Localize review stars, verified collector fallback, guest prompt, conflict errors, form labels | M4 | ORIGINAL_REQUEST §R3 | DONE |
| 15 | Cart Page & Drawer Localization | Localize free shipping banner, unit price, assurances, empty states, action buttons | M5 | ORIGINAL_REQUEST §R3 | DONE |
| 16 | Checkout & Order Confirmation Localization | Localize validation errors, inventory conflicts, delivery instructions, payment method descriptions, order status tracker steps, financial summary | M5 | ORIGINAL_REQUEST §R3 | DONE |
| 17 | Wishlist, Profile & Auth Localization | Localize wishlist empty/action labels, profile order status pills, cancel modals, login/register subtitles, demo credentials, aria labels | M5 | ORIGINAL_REQUEST §R3 | DONE |
| 18 | Quality Assurance & Build Verification | Pass npm run lint, npm run build, npm run test:all with 0 errors | M6 | ORIGINAL_REQUEST §Verification | DONE |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Translation Dictionaries Parity | Symmetrically add keys to `src/shared/i18n/{tk,ru,en}.json` (446 keys) | Survey done | DONE |
| M2 | Header, Footer & Navigation Cleanup | Refactor `Header.tsx`, `Footer.tsx`, and `LanguageSwitcher.tsx` (R1 & R4) | M1 | DONE |
| M3 | Hero Section & HomePage Localization | Refactor `HomePage.tsx` (R2 & R3 home section) | M1 | DONE |
| M4 | Catalog, Product Detail, Specs & Reviews | Localize Catalog, FilterSidebar, PDP, SpecsTable, Reviews (R3) | M1 | DONE |
| M5 | Cart, Checkout, Orders, Wishlist, Profile & Auth | Localize Cart, Checkout, OrderConfirmation, Wishlist, Profile, Auth (R3) | M1 | DONE |
| M6 | Final Verification, E2E Testing & Audit | Run E2E tests, lint, build, full test suite, independent review, challenger, forensic audit | M2, M3, M4, M5 | DONE |

## Interface Contracts
### Dictionaries ↔ Components
- Key access through `t(keyPath, vars?)`
- Key paths exist in all three JSON files: `src/shared/i18n/{tk,ru,en}.json`
- Variable replacement syntax `{variableName}` matches identically across `tk`, `ru`, `en`
- No component may render raw English text for user-facing copy

## Code Layout
- `src/shared/i18n/`: `tk.json`, `ru.json`, `en.json` (446 leaf keys each)
- `src/client/components/`: `Header.tsx`, `Footer.tsx`, `LanguageSwitcher.tsx`, `FilterSidebar.tsx`, `WatchCard.tsx`, `CartDrawer.tsx`, `SpecsTable.tsx`, `ReviewList.tsx`, `ReviewForm.tsx`
- `src/client/pages/`: `HomePage.tsx`, `CatalogPage.tsx`, `ProductDetailPage.tsx`, `CartPage.tsx`, `CheckoutPage.tsx`, `OrderConfirmationPage.tsx`, `WishlistPage.tsx`, `ProfilePage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`
- `tests/`: `tests/unit/`, `tests/integration/`, `tests/e2e/`
