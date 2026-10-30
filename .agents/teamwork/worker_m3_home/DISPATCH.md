## 2026-10-29T13:59:01Z
You are Worker M3 on the Sagat watch boutique refactor project.

Your Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m3_home\
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat

MANDATORY FIRST STEP:
Read the Original Request from:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Also read:
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\PROJECT.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_1\survey_layout.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_2\survey_storefront.md
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

File Ownership:
You EXCLUSIVELY own:
- `src/client/pages/HomePage.tsx`
DO NOT edit `Header.tsx`, `Footer.tsx`, or any dictionary files.

Task Description (Milestone 3: Hero Section & HomePage Localization - Requirements R2 & R3):
1. In `src/client/pages/HomePage.tsx`:
   - Hero Subtitle: Remove the hardcoded English description text appended to the hero subtitle (formerly `. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in Turkmenistani Manat (TMT).`). Keep solely `{t('home.heroSubtitle')}`.
   - Secondary Hero Action Button: Completely remove the secondary hero action button (`"Explore Haute Horlogerie"` / `category=LUXURY` link, formerly lines 108-114). The primary CTA button `{t('home.heroCta')}` ("Explore Collection") remains cleanly centered/arranged.
   - Hero Quick Metrics: Dynamically translate quick metrics titles and subtitles using `t(...)`:
     - Metric 1: Title `t('home.metric1Title')`, Subtitle `t('home.metric1Subtitle')`
     - Metric 2: Title `t('home.metric2Title')`, Subtitle `t('home.metric2Subtitle')`
     - Metric 3: Title `t('home.metric3Title')`, Subtitle `t('home.metric3Subtitle')`
   - Storefront HomePage Localization:
     - Hero badge: Replace hardcoded `Turkmenistan's Premier Horological Boutique` with `t('home.boutiqueBadge')`.
     - Curated Brands: Update origins and slogans to dynamic translations (`t('home.brandRolexOrigin')`, `t('home.brandRolexTagline')`, etc.) or appropriate keys in dictionary.
     - Category Tiers: Update category descriptions (`categoryLuxuryDesc`, `categorySportsDesc`, `categoryDressDesc`, `categoryDailyDesc`) to use `t(...)`.
     - Section headings: Replace `'Curated Selection'`, `'Horological Archetypes'`, `'Collections by Purpose'`, `'Explore'`, `'Maisons of Distinction'`, `'Curated Watchmakers'` with their respective `t('home.*')` keys.
2. Verification:
   - Run `npm run lint` (must pass with 0 errors).
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts -t "Hero"` (all Hero cleanup and metric localization tests must pass).
   - Run `npx vitest run tests/e2e/production-refactor-acceptance.test.ts` to see passing tests advance.
3. Write your handoff report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m3_home\handoff.md` and send a message upon completion.


## 2026-10-29T14:09:13Z
[Check-in from Parent]
Context: Milestone 3: Hero Section & HomePage Localization
Content: Checking in on your progress regarding HomePage.tsx refactoring (secondary CTA removal, hero subtitle suffix removal, hero metrics localization, and section translations).
Action: Please report your current step, any blockers, or estimated completion.
