# TEST_READY.md — Sagat Horological Boutique Production Refactor E2E Suite

## Status: READY (Acceptance Test Suite Established)

The acceptance test suite for the **Sagat Watch Boutique Production Refactor** has been fully established, verified against TypeScript types (`tsc --noEmit`), and executed with Vitest.

---

## 1. Test Execution Command

```bash
# Execute the production refactor acceptance test suite
npx vitest run tests/e2e/production-refactor-acceptance.test.ts

# Execute TypeScript typecheck
npm run lint
```

---

## 2. Test Execution Summary

- **Total Test Cases**: 32
- **Passing Tests**: 12 (verifying existing dictionary parity, i18n context resolution, LanguageSwitcher UI, interpolation handling, and UTF-8 diacritic encoding fidelity)
- **Failing Tests (Acceptance Criteria Gates)**: 20 (precisely isolating the pre-refactor code targets to be addressed by Milestones M1, M2, and M3)

---

## 3. Pre-Refactor Implementation Bugs & Gaps Discovered (Escalation Log)

The 20 failing acceptance tests identify the exact implementation items requiring refactoring:

### Group A: Visual & Layout Cleanup Defects (Milestone M2 & M3 Scope)
1. **Header Announcement Banner**: `Header.tsx` still renders top announcement banner bar with text `"Ashgabat, Turkmenistan"` (`AC-VL-01`, `AC-VL-02`).
2. **Header Logo Icon & Subtitle**: `Header.tsx` brand logo contains `<Clock />` icon container and `"Turkmenistan"` subtitle beneath "SAGAT" (`AC-VL-03`, `AC-VL-04`).
3. **Footer Logo Icon**: `Footer.tsx` brand logo contains `<Clock />` icon container (`AC-VL-05`, `AC-VL-06`).
4. **HomePage Secondary CTA**: `HomePage.tsx` hero section contains secondary CTA button `"Explore Haute Horlogerie"` (`AC-VL-07`, `AC-VL-08`).
5. **HomePage Hero Description Suffix**: `HomePage.tsx` appends hardcoded English sentence `"Experience timeless Swiss precision..."` after `{t('home.heroSubtitle')}` (`AC-VL-09`, `AC-VL-10`).
6. **Footer Currency Notice Box**: `Footer.tsx` column 4 renders bordered `"Currency Notice: All prices and transactions on Sagat are denominated strictly in Turkmenistani Manat (TMT)"` box (`AC-VL-11`, `AC-VL-12`).
7. **Footer Platform Tagline**: `Footer.tsx` bottom bar renders `"TMT Currency Denominated • Trilingual Platform (TK / RU / EN)"` (`AC-VL-13`, `AC-VL-14`).

### Group B: Localization & Dictionary Key Gaps (Milestone M1 Scope)
8. **Hero Metrics Dictionary Keys**: Dictionaries `tk.json`, `ru.json`, and `en.json` lack localized keys for hero quick metrics (`AC-LOC-05`).
9. **Hardcoded Hero Metrics in HomePage**: `HomePage.tsx` hardcodes `"Authentic Swiss & JP"`, `"Direct Pricing"`, and `"Free Door Delivery"` instead of dynamic `t(...)` calls (`AC-LOC-06`, `AC-LOC-07`).
10. **Footer Pillars & Details Dictionary Keys**: Dictionaries lack translation keys for value proposition pillars (Authentic, Delivery, Warranty) and boutique/care details (`AC-LOC-08`).
11. **Hardcoded Strings in Footer**: `Footer.tsx` contains hardcoded English strings for all 3 pillars, `"Customer Care"`, `"Track Order"`, and `"Boutique Location"` (`AC-LOC-09`, `AC-LOC-10`).

---

## 4. Acceptance Criteria Verification Checklist

| # | Acceptance Criterion | Test ID(s) | Baseline Status | Target Milestone |
|:---:|---|---|:---:|:---:|
| 1 | Header announcement banner completely removed | `AC-VL-01`, `AC-VL-02` | FAILING | M2 |
| 2 | Header logo renders only wordmark "SAGAT" | `AC-VL-03`, `AC-VL-04` | FAILING | M2 |
| 3 | Footer logo renders only wordmark "SAGAT" | `AC-VL-05`, `AC-VL-06` | FAILING | M2 |
| 4 | Hero secondary CTA "Explore Haute Horlogerie" removed | `AC-VL-07`, `AC-VL-08` | FAILING | M3 |
| 5 | Hero subtitle hardcoded English suffix removed | `AC-VL-09`, `AC-VL-10` | FAILING | M3 |
| 6 | Footer bordered "Currency Notice" box removed | `AC-VL-11`, `AC-VL-12` | FAILING | M2 |
| 7 | Footer platform tagline string removed | `AC-VL-13`, `AC-VL-14` | FAILING | M2 |
| 8 | 100% mutual key parity across `tk.json`, `ru.json`, `en.json` | `AC-LOC-01`–`AC-LOC-04` | PASSING (247 keys) | M1 (must maintain parity as keys are added) |
| 9 | Hero metrics dynamic localization | `AC-LOC-05`–`AC-LOC-07` | FAILING | M1 & M3 |
| 10 | Footer content dynamic localization | `AC-LOC-08`–`AC-LOC-10` | FAILING | M1 & M2 |
| 11 | Storefront UI dynamic language switching | `AC-LOC-11`–`AC-LOC-15` | PASSING | M4 & M5 |
| 12 | Adversarial edge cases & diacritic integrity | `AC-ADV-01`–`AC-ADV-03` | PASSING | Ongoing |
