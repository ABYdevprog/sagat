# Handoff Report: Layout, Navigation, Hero, and Footer Survey

**Agent**: Explorer 1 (`explorer_survey_1`)  
**Parent / Orchestrator**: `f33ade41-b62b-471b-8784-7c9ce81a20bc`  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_1\`  
**Target Milestone**: Layout, Navigation, Hero, and Footer Survey (Requirements R1, R2, R4)  
**Detailed Survey File**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_1\survey_layout.md`

---

## 1. Observation

Direct code observations from the codebase:

1. **Header & Announcement Banner**:
   - `src/client/components/Header.tsx` (lines 51–55): Contains top announcement banner:
     ```tsx
     <div className="bg-obsidian-900 border-b border-obsidian-800 text-[11px] text-stone-400 py-1 px-4 text-center">
       <span className="text-gold-400 font-semibold">{t('common.appName')}</span> — {t('common.tagline')} | <span className="text-stone-300 font-medium">Ashgabat, Turkmenistan</span>
     </div>
     ```
   - Re-exports exist in `src/client/components/layout/Header.tsx`, `src/client/components/Navbar.tsx`, and `src/client/components/layout/Navbar.tsx`.
   - `Header.tsx` lines 12–13 import unused/soon-to-be-unused icons `Clock` and `Compass` from `'lucide-react'`.

2. **Brand Logo (Header & Footer)**:
   - Header Logo (`src/client/components/Header.tsx`, lines 59–72): Renders a gradient container div with `<Clock className="w-6 h-6 stroke-[2.5]" />`, wordmark `<span className="font-serif text-2xl font-black tracking-widest text-white group-hover:text-gold-300 transition">SAGAT</span>`, and subtitle `<span className="text-[9px] uppercase tracking-widest text-gold-400 font-medium -mt-1">Turkmenistan</span>`.
   - Footer Logo (`src/client/components/Footer.tsx`, lines 54–61): Renders a container div with `<Clock className="w-5 h-5 stroke-[2.5]" />` and wordmark `<span className="font-serif text-xl font-bold tracking-widest text-white">SAGAT</span>`.

3. **Hero Section**:
   - Location: Embedded in `src/client/pages/HomePage.tsx` (lines 81–132).
   - Subtitle (`HomePage.tsx`, lines 96–98): Appends hardcoded English:
     `{t('home.heroSubtitle')}. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in <strong className="text-gold-400 font-mono">Turkmenistani Manat (TMT)</strong>.`
   - Secondary CTA Button (`HomePage.tsx`, lines 108–114): Hardcoded button linking to `/catalog?category=LUXURY` with text `"Explore Haute Horlogerie"`.
   - Hero Quick Metrics (`HomePage.tsx`, lines 117–130): 3 hardcoded metrics:
     - Metric 1: Title `"100%"`, Subtitle `"Authentic Swiss & JP"`
     - Metric 2: Title `"TMT"`, Subtitle `"Direct Pricing"`
     - Metric 3: Title `"5 Velayats"`, Subtitle `"Free Door Delivery"`
     None of these use `t(...)`.

4. **Footer**:
   - `src/client/components/Footer.tsx` (lines 153–156): Renders bordered Currency Notice box:
     ```tsx
     <div className="mt-4 p-3 rounded-lg border border-gold-500/20 bg-obsidian-900/60 text-[11px] text-stone-300">
       <span className="font-semibold text-gold-400">Currency Notice:</span> All prices and transactions on Sagat are denominated strictly in <strong className="text-white">Turkmenistani Manat (TMT)</strong>.
     </div>
     ```
   - `src/client/components/Footer.tsx` (lines 163–167): Bottom-right text line:
     ```tsx
     <div className="flex items-center gap-4">
       <span className="text-stone-300 font-mono">TMT Currency Denominated</span>
       <span>•</span>
       <span>Trilingual Platform (TK / RU / EN)</span>
     </div>
     ```
   - Content requiring localization: Value proposition pillars (lines 20, 21, 30, 31, 40, 41), brand about text (lines 62–64), motto (line 66), Customer Care title (line 107), Track Order (line 127), Boutique Location title (line 136), address (line 141), copyright all rights reserved (line 162).
   - Content already localized: Column 2 collection links (`t('nav.catalog')`, `t('nav.luxury')`, `t('nav.sports')`, `t('nav.dress')`, `t('nav.daily')`, `t('common.viewAll')`) and Customer Care standard links (`t('profile.title')`, `t('nav.wishlist')`, `t('nav.cart')`).

5. **Test & Parity Suite**:
   - `tests/unit/i18n.test.ts` and `tests/unit/client.test.ts` enforce 100% key parity and non-empty leaf values across `en.json`, `tk.json`, and `ru.json`.
   - Current baseline runs cleanly: `npm run lint` (0 errors) and `npm run test:unit` (75 passing tests).

---

## 2. Logic Chain

1. **Header & Announcement Banner (R1)**:
   - Observation: Banner in `Header.tsx` (lines 51–55) contains static Ashgabat text and adds vertical height.
   - Inference: Deleting lines 51–55 completely removes the banner without layout breakage since the main header flex container has explicit `h-20` sizing.
   - Logo simplification: Stripping the `w-10 h-10` container, `<Clock />`, and `Turkmenistan` subtitle in `Header.tsx` (lines 59–72) leaves a clean, responsive plain-text wordmark `<Link to="/" className="font-serif text-2xl font-black tracking-widest text-white hover:text-gold-300 transition flex-shrink-0">SAGAT</Link>`.
   - Removing `Clock` and `Compass` from imports prevents TypeScript/linter warnings for unused identifiers.

2. **Footer Brand Logo (R1)**:
   - Observation: `Footer.tsx` (lines 54–61) wraps `SAGAT` with a gold clock icon container.
   - Inference: Replacing with `<Link to="/" className="inline-block font-serif text-xl font-bold tracking-widest text-white hover:text-gold-300 transition">SAGAT</Link>` and pruning `Clock` from imports satisfies R1 and maintains strict lint compliance.

3. **Hero Section Adjustments (R2)**:
   - Observation: Subtitle in `HomePage.tsx` (lines 96–98) concatenates an English sentence to `{t('home.heroSubtitle')}`.
   - Inference: In `en.json`, `tk.json`, and `ru.json`, `home.heroSubtitle` is already an independent, complete localized sentence. Truncating the appended English text immediately enables proper trilingual display.
   - Observation: Secondary button (lines 108–114) hardcodes "Explore Haute Horlogerie". Removing lines 108–114 leaves the primary CTA "Explore Collection" centered in the action button container.
   - Observation: Quick metrics (lines 117–130) are static English text.
   - Inference: Adding `metric1Title`, `metric1Subtitle`, `metric2Title`, `metric2Subtitle`, `metric3Title`, and `metric3Subtitle` to `en.json`, `tk.json`, and `ru.json` ensures full localization and preserves dictionary key parity.

4. **Footer Cleanup and Localization (R4)**:
   - Observation: Bordered Currency Notice (lines 153–156) and bottom-right platform string (lines 163–167) are isolated DOM blocks.
   - Inference: Deleting lines 153–156 removes the redundant box from column 4. Deleting lines 163–167 leaves the bottom bar with only the copyright notice.
   - Adding a dedicated `footer` namespace with 13 keys to all 3 dictionary files allows every remaining element (pillars, boutique details, customer care, copyright) to update dynamically when switching languages.

---

## 3. Caveats

1. **Storefront Page Exploration Boundary**:
   - This survey focused specifically on Layout, Navigation, Header, Hero, and Footer (R1, R2, R4).
   - Storefront catalog, product details, specs, cart, checkout, profile, and admin pages (R3) were not deeply audited in this pass, as they belong to Explorer 2 / subsequent tasks.
2. **Hero Badge Observation**:
   - In `HomePage.tsx` line 89, the top badge `Turkmenistan's Premier Horological Boutique` is in English. While not explicitly called out in R2 prompt, it should be translated during R3 localization.
3. **No Project Source Modification**:
   - As an explorer agent, no project source code files were edited. All proposals are documented in `survey_layout.md`.

---

## 4. Conclusion

The layout, header, hero, and footer refactor requirements are straightforward, localized, and well-isolated:
- **Header (`Header.tsx`)**: Delete lines 51–55 (announcement banner), replace lines 59–72 with plain-text `SAGAT` wordmark, and prune unused imports (`Clock`, `Compass`).
- **Footer Logo & Notices (`Footer.tsx`)**: Replace lines 54–61 with plain-text `SAGAT` wordmark, prune `Clock` import, delete lines 153–156 (Currency Notice), and delete lines 163–167 (bottom-right platform text).
- **Hero (`HomePage.tsx`)**: Remove appended English text from subtitle (lines 96–98), delete secondary button (lines 108–114), and bind quick metrics to `t('home.metric*')`.
- **Translations (`i18n/*.json`)**: Add 6 keys under `"home"` and 13 keys under `"footer"` synchronously to `en.json`, `tk.json`, and `ru.json` to maintain 100% test parity.

---

## 5. Verification Method

To verify the survey findings and subsequent implementation independently:

1. **Verify File Locations & Line Offsets**:
   - Inspect `src/client/components/Header.tsx` lines 50–75.
   - Inspect `src/client/pages/HomePage.tsx` lines 80–135.
   - Inspect `src/client/components/Footer.tsx` lines 50–65 and lines 150–170.

2. **Verify Dictionary Key Parity**:
   Run Vitest unit tests:
   ```powershell
   cd "C:\Users\User\OneDrive\Masaüstü\Projeler\sagat"
   npm run test:unit
   ```
   Both `tests/unit/i18n.test.ts` and `tests/unit/client.test.ts` test dictionary key equality across `en`, `tk`, and `ru`.

3. **Verify Lint & Build**:
   ```powershell
   cd "C:\Users\User\OneDrive\Masaüstü\Projeler\sagat"
   npm run lint
   npm run build
   ```

4. **Invalidation Conditions**:
   - If `tests/unit/i18n.test.ts` fails, key parity across `en.json`, `tk.json`, or `ru.json` was violated.
   - If `npm run lint` fails, unused imports (`Clock` or `Compass`) were left in `Header.tsx` or `Footer.tsx`.
