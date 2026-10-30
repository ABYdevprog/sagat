## 2026-10-29T13:58:37Z
You are Worker M2 on the Sagat watch boutique refactor project.

Your Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m2_layout\
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat

MANDATORY FIRST STEP:
Read the Original Request from:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Also read:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\PROJECT.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_1\survey_layout.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

File Ownership:
You EXCLUSIVELY own:
- `src/client/components/Header.tsx`
- `src/client/components/Footer.tsx`
- `src/client/components/LanguageSwitcher.tsx`
DO NOT edit `src/client/pages/HomePage.tsx` or any dictionary files.

Task Description (Milestone 2: Header, Footer & Navigation Cleanup - Requirements R1 & R4):
1. In `src/client/components/Header.tsx`:
   - Completely remove the top announcement banner bar (formerly lines 51-55).
   - Update the brand logo to render solely the plain text wordmark "SAGAT" (without the clock icon container and without the "TURKMENISTAN" subtitle).
   - Ensure clean styling (e.g. `<Link to="/" className="font-serif text-2xl font-black tracking-widest text-white hover:text-gold-300 transition flex-shrink-0">SAGAT</Link>`).
   - Remove unused imports (such as `Clock`, `Compass` from `'lucide-react'`).
   - Ensure any remaining hardcoded strings (e.g. `aria-label="Open Cart"`) use `t(...)`.
2. In `src/client/components/Footer.tsx`:
   - Update the brand logo to render solely the plain text wordmark "SAGAT" (without the clock icon container).
   - Remove unused icon imports (such as `Clock` from `'lucide-react'`).
   - Completely remove the bordered "Currency Notice" box in column 4 (formerly lines 153-156).
   - Completely remove the bottom-right text line ("TMT Currency Denominated • Trilingual Platform (TK / RU / EN)") (formerly lines 163-167).
   - Localize all remaining footer content using dynamic translation calls with `t(...)`:
     - Value proposition pillars: `t('footer.pillar1Title')`, `t('footer.pillar1Desc')`, `t('footer.pillar2Title')`, `t('footer.pillar2Desc')`, `t('footer.pillar3Title')`, `t('footer.pillar3Desc')`.
     - Brand description and motto: `t('footer.brandAbout')`, `t('footer.brandMotto')`.
     - Customer care title: `t('footer.careTitle')` and track order: `t('footer.trackOrder')`.
     - Boutique location title and address: `t('footer.boutiqueTitle')`, `t('footer.addressLine')`.
     - Copyright notice: `t('footer.allRightsReserved')` or `{new Date().getFullYear()} Sagat Watch Boutique. {t('footer.allRightsReserved')}`.
3. In `src/client/components/LanguageSwitcher.tsx`:
   - Ensure `aria-label` is localized (e.g. `t('common.selectLanguage', 'Select Language')`).
4. Verification:
   - Run `npm run lint` (must pass with 0 errors).
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts -t "Layout"` (all Visual & Layout cleanup tests must pass).
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts -t "Footer"` (footer localization tests must pass).
5. Write your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m2_layout\handoff.md` and send a message upon completion.
