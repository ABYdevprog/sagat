# Survey Report: Layout, Navigation, Hero, and Footer Architecture

**Date**: 2026-10-29  
**Agent**: Explorer 1 (`explorer_survey_1`)  
**Project**: Sagat Watch Boutique E-Commerce Refactor  
**Integrity Mode**: Development (Read-Only Survey)  
**Target File**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_survey_1\survey_layout.md`

---

## Executive Summary

This survey provides a comprehensive audit of the storefront visual components slated for refactoring under requirements **R1 (Header & Navigation)**, **R2 (Hero Section)**, and **R4 (Footer Cleanup and Localization)**.

All relevant source components, line numbers, verbatim code blocks, proposed code modifications, translation dictionary extensions (`en.json`, `tk.json`, `ru.json`), and parity constraints have been documented.

---

## 1. Header & Navigation Architecture (Requirement R1)

### 1.1 Component Inventory & File Map
- **Primary Header Component**:  
  `src/client/components/Header.tsx` (276 lines)  
  *Contains the top announcement banner, brand logo, desktop navigation, search bar, language switcher, cart/wishlist counters, auth dropdown, and mobile navigation drawer.*
- **Re-export / Alias Wrappers**:  
  - `src/client/components/layout/Header.tsx`: `export { Header, Navbar, default } from '../Header';`
  - `src/client/components/Navbar.tsx`: `export { Header, Navbar, default } from './Header';`
  - `src/client/components/layout/Navbar.tsx`: `export { Header, Navbar, default } from '../Header';`
- **Application Root Mount**:  
  `src/client/App.tsx`:
  - Line 8: `import Header from './components/Header';`
  - Line 36: `<Header />`

---

### 1.2 Top Announcement Banner Bar
#### Location & Current Code
- **File**: `src/client/components/Header.tsx`
- **Lines**: 51–55
```tsx
      {/* Top Banner Notice */}
      <div className="bg-obsidian-900 border-b border-obsidian-800 text-[11px] text-stone-400 py-1 px-4 text-center">
        <span className="text-gold-400 font-semibold">{t('common.appName')}</span> — {t('common.tagline')} | <span className="text-stone-300 font-medium">Ashgabat, Turkmenistan</span>
      </div>
```

#### Removal Specification
- **Action**: Completely delete lines 51–55 from `src/client/components/Header.tsx`.
- **Layout Impact**:
  - The sticky `<header className="sticky top-0 z-40 w-full border-b border-gold-500/15 bg-obsidian-950/90 backdrop-blur-md transition-all">` has an inner container `h-20` (line 57).
  - Removing the announcement banner cleanly removes unnecessary vertical overhead, improving viewport visibility without breaking any CSS layout or mobile responsive drawer styling.

---

### 1.3 Brand Logo Wordmark Modernization (Header & Footer)
The requirement specifies removing the clock icon container and the `"TURKMENISTAN"` subtitle, rendering solely the plain text wordmark `"SAGAT"`.

#### A. Header Brand Logo
- **File**: `src/client/components/Header.tsx`
- **Lines**: 59–72
```tsx
          {/* 1. Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group flex-shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center text-obsidian-950 shadow-lg shadow-gold-500/20 group-hover:scale-105 transition">
              <Clock className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-black tracking-widest text-white group-hover:text-gold-300 transition">
                SAGAT
              </span>
              <span className="text-[9px] uppercase tracking-widest text-gold-400 font-medium -mt-1">
                Turkmenistan
              </span>
            </div>
          </Link>
```

- **Replacement (Solely Plain Text Wordmark "SAGAT")**:
```tsx
          {/* 1. Brand Logo */}
          <Link
            to="/"
            className="font-serif text-2xl font-black tracking-widest text-white hover:text-gold-300 transition flex-shrink-0"
          >
            SAGAT
          </Link>
```

#### B. Footer Brand Logo
- **File**: `src/client/components/Footer.tsx`
- **Lines**: 54–61
```tsx
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gold-500 flex items-center justify-center text-obsidian-950 font-bold shadow-lg">
                <Clock className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="font-serif text-xl font-bold tracking-widest text-white">
                SAGAT
              </span>
            </Link>
```

- **Replacement (Solely Plain Text Wordmark "SAGAT")**:
```tsx
            <Link
              to="/"
              className="inline-block font-serif text-xl font-bold tracking-widest text-white hover:text-gold-300 transition"
            >
              SAGAT
            </Link>
```

#### C. Unused Import Cleanup for Zero Lint Errors
- In `src/client/components/Header.tsx`:
  - Line 12: `Clock` is only used in the removed logo icon container.
  - Line 13: `Compass` is imported but unused throughout the file.
  - Remove `Clock` and `Compass` from `lucide-react` import.
- In `src/client/components/Footer.tsx`:
  - Line 3: `Clock` is only used in line 56.
  - Remove `Clock` from `lucide-react` import.

---

## 2. Hero Section Architecture (Requirement R2)

### 2.1 Component Inventory & File Map
- **Primary Hero Section Location**:  
  Embedded inside `src/client/pages/HomePage.tsx` (Lines 81–132)  
  *No standalone `Hero.tsx` component exists; HomePage directly houses the hero section.*

---

### 2.2 Secondary Hero Action Button Removal
#### Location & Current Code
- **File**: `src/client/pages/HomePage.tsx`
- **Lines**: 108–114
```tsx
            <Link
              to="/catalog?category=LUXURY"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl border border-gold-500/30 hover:border-gold-500/60 bg-obsidian-900/60 text-stone-200 text-sm font-semibold transition hover:bg-obsidian-800"
            >
              Explore Haute Horlogerie
            </Link>
```

#### Removal Specification
- **Action**: Completely delete lines 108–114 from `src/client/pages/HomePage.tsx`.
- **Resulting Action Button Container (lines 100–107)**:
```tsx
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/catalog"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold text-sm tracking-wide transition shadow-xl shadow-gold-500/20 flex items-center justify-center gap-2 group"
            >
              <span>{t('home.shopNow')}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
```

---

### 2.3 Hero Subtitle Hardcoded English Sentence Removal
#### Location & Current Code
- **File**: `src/client/pages/HomePage.tsx`
- **Lines**: 96–98
```tsx
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-stone-300 leading-relaxed">
            {t('home.heroSubtitle')}. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in <strong className="text-gold-400 font-mono">Turkmenistani Manat (TMT)</strong>.
          </p>
```

#### Root Cause Analysis
The trailing clause `. Experience timeless Swiss precision and Japanese craftsmanship denominated strictly in <strong className="text-gold-400 font-mono">Turkmenistani Manat (TMT)</strong>.` was hardcoded in JSX, preventing localization when users switched to Turkmen or Russian.

The dictionary key `home.heroSubtitle` already contains a complete, professionally translated sentence in all three language files:
- `en.json`: `"Discover precision craftsmanship and timeless luxury timepieces in Turkmenistan"`
- `tk.json`: `"Türkmenistanda kämil mehanizmli we ebedi kaşaň sagatlary kazyň"`
- `ru.json`: `"Откройте для себя точность и роскошь элитных часов в Туркменистане"`

#### Replacement Specification
```tsx
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-stone-300 leading-relaxed">
            {t('home.heroSubtitle')}
          </p>
```

*(Note for R3: Lines 87–90 contain an English badge `<span>Turkmenistan&apos;s Premier Horological Boutique</span>`. Recommend keying this as `home.badge` / `home.heroBadge` during R3 localization).*

---

### 2.4 Hero Quick Metrics Dynamic Localization
#### Location & Current Code
- **File**: `src/client/pages/HomePage.tsx`
- **Lines**: 116–130
```tsx
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 max-w-lg mx-auto pt-8 border-t border-obsidian-800 text-center">
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">100%</span>
              <p className="text-[11px] text-stone-400">Authentic Swiss &amp; JP</p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">TMT</span>
              <p className="text-[11px] text-stone-400">Direct Pricing</p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">5 Velayats</span>
              <p className="text-[11px] text-stone-400">Free Door Delivery</p>
            </div>
          </div>
```

#### Proposed Localization Schema
Hero metrics should be localized under the `"home"` namespace to maintain parity with `home.heroTitle`, `home.heroSubtitle`, and `home.shopNow`.

##### Translation Dictionary Keys:
| Key | English (`en.json`) | Turkmen (`tk.json`) | Russian (`ru.json`) |
|-----|---------------------|---------------------|---------------------|
| `home.metric1Title` | `"100%"` | `"100%"` | `"100%"` |
| `home.metric1Subtitle` | `"Authentic Swiss & JP"` | `"Hakyky Şweýsar we Ýapon"` | `"Оригинал: Швейцария и Япония"` |
| `home.metric2Title` | `"TMT"` | `"TMT"` | `"TMT"` |
| `home.metric2Subtitle` | `"Direct Pricing"` | `"Göni Bahalar"` | `"Прямые цены"` |
| `home.metric3Title` | `"5 Velayats"` | `"5 Welaýat"` | `"5 велаятов"` |
| `home.metric3Subtitle` | `"Free Door Delivery"` | `"Mugt Eltip Bermek"` | `"Бесплатная доставка"` |

##### Replacement JSX in `HomePage.tsx`:
```tsx
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 max-w-lg mx-auto pt-8 border-t border-obsidian-800 text-center">
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric1Title')}
              </span>
              <p className="text-[11px] text-stone-400">{t('home.metric1Subtitle')}</p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric2Title')}
              </span>
              <p className="text-[11px] text-stone-400">{t('home.metric2Subtitle')}</p>
            </div>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold text-gold-400">
                {t('home.metric3Title')}
              </span>
              <p className="text-[11px] text-stone-400">{t('home.metric3Subtitle')}</p>
            </div>
          </div>
```

---

## 3. Footer Architecture (Requirement R4)

### 3.1 Component Inventory & File Map
- **Primary Footer Component**:  
  `src/client/components/Footer.tsx` (175 lines)
- **Re-export Wrapper**:  
  `src/client/components/layout/Footer.tsx`: `export { Footer, default } from '../Footer';`
- **Application Root Mount**:  
  `src/client/App.tsx`:
  - Line 9: `import Footer from './components/Footer';`
  - Line 61: `<Footer />`

---

### 3.2 Bordered "Currency Notice" Box Removal
#### Location & Current Code
- **File**: `src/client/components/Footer.tsx`
- **Lines**: 153–156
```tsx
            {/* Currency Notice */}
            <div className="mt-4 p-3 rounded-lg border border-gold-500/20 bg-obsidian-900/60 text-[11px] text-stone-300">
              <span className="font-semibold text-gold-400">Currency Notice:</span> All prices and transactions on Sagat are denominated strictly in <strong className="text-white">Turkmenistani Manat (TMT)</strong>.
            </div>
```

#### Removal Specification
- **Action**: Completely delete lines 153–156.
- **Column 4 Structure**:
  Column 4 (`<div className="space-y-3">`, lines 134–157) cleanly displays the Boutique Location header and contact lines (`MapPin`, `Phone`, `Mail`) without redundant currency callouts.

---

### 3.3 Bottom-Right Platform Details Text Removal
#### Location & Current Code
- **File**: `src/client/components/Footer.tsx`
- **Lines**: 163–167
```tsx
          <div className="flex items-center gap-4">
            <span className="text-stone-300 font-mono">TMT Currency Denominated</span>
            <span>•</span>
            <span>Trilingual Platform (TK / RU / EN)</span>
          </div>
```

#### Removal & Realignment Specification
- **Action**: Completely delete lines 163–167.
- **Parent Container Realignment (lines 161–168)**:
```tsx
        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-obsidian-800 text-center sm:text-left text-xs text-stone-400">
          <p>© {new Date().getFullYear()} Sagat Watch Boutique. {t('footer.allRightsReserved')}</p>
        </div>
```

---

### 3.4 Remaining Footer Content & Complete Localization Audit

#### Current State of Elements in `Footer.tsx`
1. **Value Proposition Pillars (Lines 11–46)**:
   - Pillar 1 Title & Description (Lines 20–21): Hardcoded English (`"100% Certified Authentic"`, `"Original Swiss & Japanese timepieces with factory certificates"`)
   - Pillar 2 Title & Description (Lines 30–31): Hardcoded English (`"Nationwide Delivery"`, `"Insured door-to-door courier service across all Turkmenistan velayats"`)
   - Pillar 3 Title & Description (Lines 40–41): Hardcoded English (`"Official Warranty"`, `"Up to 5 years comprehensive manufacturer warranty coverage"`)
2. **Brand Column (Lines 52–68)**:
   - Wordmark: Plain text `"SAGAT"` (after removing icon per R1)
   - Brand Description (Lines 62–64): Hardcoded English (`"Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors."`)
   - Motto (Lines 65–67): Hardcoded Turkmen text (`"Wagtyň dowamynda öçmejek gözellik"`)
3. **Collections Column (Lines 70–102)**:
   - Uses `{t('nav.catalog')}`, `{t('nav.luxury')}`, `{t('nav.sports')}`, `{t('nav.dress')}`, `{t('nav.daily')}`, `{t('common.viewAll')}`. **Already 100% localized!**
4. **Customer Care Column (Lines 104–131)**:
   - Column Header (Line 107): Hardcoded English (`"Customer Care"`)
   - Profile Link (Line 112): `{t('profile.title')}` (Already localized)
   - Wishlist Link (Line 117): `{t('nav.wishlist')}` (Already localized)
   - Cart Link (Line 122): `{t('nav.cart')}` (Already localized)
   - Track Order Link (Line 127): Hardcoded English (`"Track Order"`)
5. **Boutique Location Column (Lines 133–152)**:
   - Column Header (Line 136): Hardcoded English (`"Boutique Location"`)
   - Address (Line 141): Hardcoded (`"10 ýyl Abadançylyk şaýoly, Aşgabat, Türkmenistan"`)
   - Phone & Mail: Standard contact tokens.
6. **Copyright Notice (Line 162)**:
   - Copyright text includes hardcoded English `"All rights reserved."`.

---

### 3.5 Proposed Translation Schema for `footer` Namespace

To satisfy 100% dictionary key parity across `en.json`, `tk.json`, and `ru.json` (as tested by `tests/unit/i18n.test.ts` and `tests/unit/client.test.ts`), the following schema is recommended:

```json
  "footer": {
    "pillar1Title": "...",
    "pillar1Desc": "...",
    "pillar2Title": "...",
    "pillar2Desc": "...",
    "pillar3Title": "...",
    "pillar3Desc": "...",
    "aboutText": "...",
    "motto": "...",
    "customerCare": "...",
    "trackOrder": "...",
    "boutiqueLocation": "...",
    "address": "...",
    "allRightsReserved": "..."
  }
```

#### Dictionary Values

##### 1. English (`src/shared/i18n/en.json`):
```json
  "footer": {
    "pillar1Title": "100% Certified Authentic",
    "pillar1Desc": "Original Swiss & Japanese timepieces with factory certificates",
    "pillar2Title": "Nationwide Delivery",
    "pillar2Desc": "Insured door-to-door courier service across all Turkmenistan velayats",
    "pillar3Title": "Official Warranty",
    "pillar3Desc": "Up to 5 years comprehensive manufacturer warranty coverage",
    "aboutText": "Turkmenistan's premier destination for luxury, sports, and classic horology. Curating prestigious timepieces for discerning collectors.",
    "motto": "Timeless beauty that never fades",
    "customerCare": "Customer Care",
    "trackOrder": "Track Order",
    "boutiqueLocation": "Boutique Location",
    "address": "10 ýyl Abadançylyk Avenue, Ashgabat, Turkmenistan",
    "allRightsReserved": "All rights reserved."
  }
```

##### 2. Turkmen (`src/shared/i18n/tk.json`):
```json
  "footer": {
    "pillar1Title": "100% Kepillendirilen Asyllyk",
    "pillar1Desc": "Zawod şahadatnamalary bolan asyl şweýsar we ýapon sagatlary",
    "pillar2Title": "Bütin Ýurt Boýunça Eltip Bermek",
    "pillar2Desc": "Türkmenistanyň ähli welaýatlaryna ätiýaçlandyrylan gapydan eltip bermek",
    "pillar3Title": "Resmi Kepillik",
    "pillar3Desc": "Öndürijiden 5 ýyla çenli hemmetaraplaýyn kepillik goldawy",
    "aboutText": "Kaşaň, sport we nusgawy sagatlar boýunça Türkmenistanyň esasy duralgasy. Kolleksionerler üçin abraýly sagatlar.",
    "motto": "Wagtyň dowamynda öçmejek gözellik",
    "customerCare": "Müşderi Hyzmaty",
    "trackOrder": "Sargydy Yzarlamak",
    "boutiqueLocation": "Butik Salgysy",
    "address": "10 ýyl Abadançylyk şaýoly, Aşgabat, Türkmenistan",
    "allRightsReserved": "Ähli hukuklar goralan."
  }
```

##### 3. Russian (`src/shared/i18n/ru.json`):
```json
  "footer": {
    "pillar1Title": "100% подлинность",
    "pillar1Desc": "Оригинальные швейцарские и японские часы с заводскими сертификатами",
    "pillar2Title": "Доставка по всей стране",
    "pillar2Desc": "Застрахованная курьерская доставка до двери по всем велаятам Туркменистана",
    "pillar3Title": "Официальная гарантия",
    "pillar3Desc": "До 5 лет полной гарантии от производителя",
    "aboutText": "Главное направление Туркменистана для ценителей люксовых, спортивных и классических часов.",
    "motto": "Красота, неподвластная времени",
    "customerCare": "Служба поддержки",
    "trackOrder": "Отследить заказ",
    "boutiqueLocation": "Адрес бутика",
    "address": "пр-т 10 йыл Абаданчылык, Ашхабад, Туркменистан",
    "allRightsReserved": "Все права защищены."
  }
```

---

## 4. Verification Checkpoint & Impact Analysis

| Component | Target File | Impact on Build / Test |
|-----------|-------------|------------------------|
| Header Announcement Bar | `src/client/components/Header.tsx` | Pure JSX removal; zero test regressions. |
| Header Brand Logo | `src/client/components/Header.tsx` | Replaces icon+subtext with text wordmark; requires removing unused `Clock`, `Compass` imports. |
| Footer Brand Logo | `src/client/components/Footer.tsx` | Replaces icon with text wordmark; requires removing unused `Clock` import. |
| Hero Secondary Button | `src/client/pages/HomePage.tsx` | Pure JSX button deletion; zero test regressions. |
| Hero Subtitle English Suffix | `src/client/pages/HomePage.tsx` | Restores standard `{t('home.heroSubtitle')}`. |
| Hero Metrics Localization | `src/client/pages/HomePage.tsx` + `i18n/*.json` | Adds 6 keys under `"home"` to all 3 dictionaries with 100% parity. |
| Footer Currency Notice | `src/client/components/Footer.tsx` | Pure JSX removal; zero test regressions. |
| Footer Bottom-Right Line | `src/client/components/Footer.tsx` | Pure JSX removal; zero test regressions. |
| Footer Localization | `src/client/components/Footer.tsx` + `i18n/*.json` | Adds `"footer"` namespace (13 keys) to all 3 dictionaries with 100% parity. |

---

## 5. Summary Recommendation for Implementation Phase

1. **Phase 1 (Layout Deletions)**:
   - In `Header.tsx`: Delete announcement bar (lines 51–55). Replace logo with plain text `SAGAT` wordmark (lines 59–72). Remove unused `Clock` & `Compass` imports.
   - In `Footer.tsx`: Replace logo with plain text `SAGAT` wordmark (lines 54–61). Remove Currency Notice (lines 153–156). Remove bottom-right platform string (lines 163–167).
   - In `HomePage.tsx`: Remove secondary button (lines 108–114). Remove English suffix from subtitle (lines 96–98).

2. **Phase 2 (Localization Key Additions & Parity)**:
   - Add hero metric keys under `home` namespace in `en.json`, `tk.json`, and `ru.json`.
   - Add `footer` namespace in `en.json`, `tk.json`, and `ru.json`.
   - Run `npm run test:unit` to ensure `tests/unit/i18n.test.ts` and `tests/unit/client.test.ts` pass with 100% key parity.

3. **Phase 3 (Component Integration & Verification)**:
   - Bind `t('home.metric...')` in `HomePage.tsx`.
   - Bind `t('footer...')` in `Footer.tsx`.
   - Run `npm run lint` (`tsc --noEmit`), `npm run build`, and `npm run test:all`.
