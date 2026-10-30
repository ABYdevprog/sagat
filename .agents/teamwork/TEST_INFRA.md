# TEST_INFRA.md — Sagat Horological Boutique Production Refactor Test Infrastructure

## 1. Overview & Testing Philosophy

This document defines the E2E and acceptance testing infrastructure for the **Sagat Watch Boutique Production Refactor**. The test architecture is strictly **opaque-box**, **specification-driven**, and **deterministic**:

- **Authoritative Requirements**: Derived directly from `.agents/teamwork/ORIGINAL_REQUEST.md` (Requirements R1, R2, R3, R4) and `.agents/teamwork/PROJECT.md` (Milestones M1–M6).
- **Zero False Facades**: Tests execute real component rendering (`renderToString` with full context tree: `MemoryRouter`, `I18nProvider`, `AuthProvider`, `CartProvider`, `WishlistProvider`) alongside structural source code contract inspections.
- **TDD / Acceptance Gates**: Acceptance tests fail against the unrefactored baseline and turn green as each refactoring milestone (M1 through M5) completes.
- **Adversarial Hardening**: Verifies UTF-8 encoding fidelity for Turkmen diacritics (`ä, ç, ž, ň, ö, ş, ü, ý`) and Russian Cyrillic, variable token interpolation edge cases (`0`, empty strings, missing tokens), and graceful degradation on unknown keys.

---

## 2. Test Runner & Environment Stack

- **Runner**: Vitest v5.0.5 (`vitest run`)
- **Language & Compiler**: TypeScript 5.7.2 (`tsc --noEmit`)
- **SSR Engine**: `react-dom/server` (`renderToString`) inside Node.js 22.x/24.x
- **Routing & State**: `react-router-dom` v6 (`MemoryRouter`), React 18 Context (`I18nContext`, `AuthContext`, `CartContext`, `WishlistContext`)
- **Execution Target**: `tests/e2e/production-refactor-acceptance.test.ts`

### Test Execution Commands
```bash
# 1. Run the Production Refactor Acceptance Suite
npx vitest run tests/e2e/production-refactor-acceptance.test.ts

# 2. Run TypeScript check (0 errors required)
npm run lint

# 3. Run all existing E2E and Unit test suites
npm run test:e2e
npm run test:all
```

---

## 3. Systematic Test Suite Inventory

The acceptance suite in `tests/e2e/production-refactor-acceptance.test.ts` comprises **32 distinct test cases** organized into 3 major functional sections:

### Section 1: Visual & Layout Adjustments (14 Tests)
| Test ID | Target Component | Requirement | Assertion Description |
|---|---|---|---|
| `AC-VL-01` | `Header.tsx` | ORIGINAL_REQUEST §R1 | Source code does not contain announcement banner bar text or container classes |
| `AC-VL-02` | `Header.tsx` | ORIGINAL_REQUEST §R1 | Rendered `<Header />` markup does not output announcement banner bar |
| `AC-VL-03` | `Header.tsx` | ORIGINAL_REQUEST §R1 | Source code renders solely wordmark "SAGAT" (no Clock icon container, no "Turkmenistan" subtitle) |
| `AC-VL-04` | `Header.tsx` | ORIGINAL_REQUEST §R1 | Rendered Header brand logo outputs plain text "SAGAT" without Clock icon SVG or subtitle |
| `AC-VL-05` | `Footer.tsx` | ORIGINAL_REQUEST §R1 | Source code renders solely wordmark "SAGAT" (no Clock icon container) |
| `AC-VL-06` | `Footer.tsx` | ORIGINAL_REQUEST §R1 | Rendered Footer brand logo outputs plain text "SAGAT" without Clock icon |
| `AC-VL-07` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Source code does not contain secondary CTA "Explore Haute Horlogerie" |
| `AC-VL-08` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Rendered `<HomePage />` does not contain secondary CTA button |
| `AC-VL-09` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Source code does not append hardcoded English description sentence to hero subtitle |
| `AC-VL-10` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Rendered HomePage hero section does not display hardcoded English description suffix |
| `AC-VL-11` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Source code does not contain bordered "Currency Notice" box |
| `AC-VL-12` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Rendered Footer does not contain bordered "Currency Notice" box |
| `AC-VL-13` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Source code does not contain bottom-right platform string |
| `AC-VL-14` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Rendered Footer does not contain bottom-right platform string |

### Section 2: Localization & Language Switching (15 Tests)
| Test ID | Target Domain | Requirement | Assertion Description |
|---|---|---|---|
| `AC-LOC-01` | `src/shared/i18n` | ORIGINAL_REQUEST §R3 | 100% mutual deep key parity between English and Turkmen dictionaries (`en.json` vs `tk.json`) |
| `AC-LOC-02` | `src/shared/i18n` | ORIGINAL_REQUEST §R3 | 100% mutual deep key parity between English and Russian dictionaries (`en.json` vs `ru.json`) |
| `AC-LOC-03` | `src/shared/i18n` | ORIGINAL_REQUEST §R3 | All translation leaf values across all 3 dictionaries are non-empty strings |
| `AC-LOC-04` | `src/shared/i18n` | ORIGINAL_REQUEST §R3 | Variable interpolation placeholders (`{var}`) match symmetrically across EN, TK, RU |
| `AC-LOC-05` | `src/shared/i18n` | ORIGINAL_REQUEST §R2 | Dictionaries contain dynamic translation keys for hero quick metrics titles & subtitles |
| `AC-LOC-06` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Source code does not contain hardcoded English hero metric strings |
| `AC-LOC-07` | `HomePage.tsx` | ORIGINAL_REQUEST §R2 | Rendered `<HomePage />` dynamically updates hero metrics across TK, RU, and EN |
| `AC-LOC-08` | `src/shared/i18n` | ORIGINAL_REQUEST §R4 | Dictionaries contain dynamic translation keys for footer pillars, boutique details, customer care, copyright |
| `AC-LOC-09` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Source code does not contain hardcoded English pillar and customer care strings |
| `AC-LOC-10` | `Footer.tsx` | ORIGINAL_REQUEST §R4 | Rendered `<Footer />` dynamically updates pillars, boutique details, and copyright across TK, RU, EN |
| `AC-LOC-11` | `LanguageSwitcher.tsx` | ORIGINAL_REQUEST §R3 | Component renders all 3 supported locales (TK, RU, EN) |
| `AC-LOC-12` | `I18nContext.tsx` | ORIGINAL_REQUEST §R3 | `t(...)` dynamically resolves translations across TK, RU, EN without English fallback |
| `AC-LOC-13` | `I18nContext.tsx` | ORIGINAL_REQUEST §R3 | Variable interpolation functions deterministically with numbers and strings |
| `AC-LOC-14` | `I18nContext.tsx` | ORIGINAL_REQUEST §R3 | Unknown key returns keyPath string gracefully without throwing exceptions |
| `AC-LOC-15` | Storefront Components | ORIGINAL_REQUEST §R3 | Storefront UI components (`FilterSidebar`, `WatchCard`, `CartDrawer`, `SpecsTable`) invoke `useI18n` |

### Section 3: Adversarial Edge Cases & Format Integrity (3 Tests)
| Test ID | Target Domain | Requirement | Assertion Description |
|---|---|---|---|
| `AC-ADV-01` | Unicode / Charset | PROJECT §Architecture | Turkmen diacritics (`ä, ç, ž, ň, ö, ş, ü, ý`) and Cyrillic preserve encoding fidelity |
| `AC-ADV-02` | i18n Interpolation | PROJECT §Contracts | Variable interpolation handles numeric `0` and falsy values without omitting them |
| `AC-ADV-03` | i18n Fallback | PROJECT §Contracts | Handles missing variable gracefully leaving placeholder token intact without crash |

---

## 4. Acceptance Gates for Milestone Workers

Implementing agents should use this acceptance suite as their verification milestone gate:
- **Milestone M1 (Dictionaries Parity)**: Resolves `AC-LOC-05` and `AC-LOC-08` while preserving `AC-LOC-01`–`AC-LOC-04`.
- **Milestone M2 (Header & Footer Cleanup)**: Resolves `AC-VL-01` through `AC-VL-06`, `AC-VL-11` through `AC-VL-14`, and `AC-LOC-09`, `AC-LOC-10`.
- **Milestone M3 (Hero & HomePage Localization)**: Resolves `AC-VL-07` through `AC-VL-10` and `AC-LOC-06`, `AC-LOC-07`.
- **Milestone M4 & M5 (Storefront UI Localization)**: Validates `AC-LOC-15` and ensures zero remaining hardcoded strings.
- **Milestone M6 (Final Verification)**: All 32 tests pass with 0 failures, `npm run lint` passes with 0 errors, `npm run build` completes cleanly.
