# Orchestration Plan: Sagat Watch Boutique Production Refactor

## Objectives
1. Header & Navigation Cleanup:
   - Remove top announcement banner bar from Header.tsx.
   - Update brand logo in Header and Footer to plain text "SAGAT" (remove clock icon container and "TURKMENISTAN" subtitle).
2. Hero Section Adjustments:
   - Remove secondary hero button ("Explore Haute Horlogerie").
   - Remove hardcoded English description text following hero subtitle.
   - Make hero quick metrics titles & subtitles translate dynamically based on active language.
3. Storefront UI Localization & Parity:
   - Replace all hardcoded English strings across all pages and components with `t(...)`.
   - Maintain 100% key parity across `tk.json`, `ru.json`, and `en.json`.
4. Footer Cleanup & Localization:
   - Remove bordered "Currency Notice" box in column 4.
   - Remove bottom-right text "TMT Currency Denominated • Trilingual Platform (TK / RU / EN)".
   - Localize all remaining footer content.
5. Verification:
   - `npm run lint` passes (0 errors).
   - `npm run build` passes.
   - `npm run test:all` passes.

## Execution Strategy
- Top-Level Orchestrator pattern:
  - Step 0: Parallel Survey via 3 Explorers / Spec Miners.
  - Step 1: Synthesize into PROJECT.md with full Feature Inventory.
  - Step 2: Milestone Decomposition and Implementation & Testing tracks.
  - Step 3: Strict Quality Gate (Worker -> Reviewers -> Challengers -> Forensic Auditor).
  - Step 4: Final verification and handoff to Sentinel.
