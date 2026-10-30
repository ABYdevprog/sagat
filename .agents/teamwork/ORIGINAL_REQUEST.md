# Original User Request

## Approved Task Prompt — 2026-10-29T13:26:27Z

Refactor the Sagat watch boutique e-commerce application for production by removing unwanted header, logo, hero, and footer elements, and ensuring complete trilingual localization across all storefront pages and components so that the interface dynamically reflects the selected language (Turkmen, Russian, or English) without remaining English strings.

Working directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat
Integrity mode: development

## Requirements

### R1. Header and Navigation Cleanup
Remove the top announcement banner bar completely from the header. Update the brand logo in both the header and footer to display solely the plain text wordmark "SAGAT", removing the clock icon container and the "TURKMENISTAN" subtitle.

### R2. Hero Section Adjustments
Remove the secondary hero action button ("Explore Haute Horlogerie") and any hardcoded English description text appended to the hero subtitle. Update the hero quick metrics to dynamically translate their titles and subtitles according to the active language (Turkmen, Russian, or English).

### R3. Storefront UI Localization and Translation Key Parity
Replace all hardcoded English strings across all storefront pages and components—including HomePage, Catalog, Product Detail, Specs, Reviews, Cart, Checkout, Order Confirmation, Wishlist, Profile, and Authentication—with dynamic translation calls using `t(...)`. Maintain 100% translation key parity across the Turkmen (`tk.json`), Russian (`ru.json`), and English (`en.json`) dictionaries so that switching languages updates every UI element without defaulting to English.

### R4. Footer Cleanup and Localization
Remove the bordered "Currency Notice" box and the bottom-right text line ("TMT Currency Denominated • Trilingual Platform (TK / RU / EN)") from the footer. Localize all remaining footer content—including value proposition pillars, boutique details, customer care, and the copyright notice—to update dynamically with the active language.

## Acceptance Criteria

### Visual and Layout Adjustments
- [ ] Top announcement banner bar in `Header.tsx` is completely removed.
- [ ] Brand logo in both header and footer renders only the plain text wordmark "SAGAT" without an icon container or "TURKMENISTAN" subtitle.
- [ ] Secondary hero button ("Explore Haute Horlogerie") and hardcoded English sentence following the hero subtitle are removed.
- [ ] Bordered "Currency Notice" box in footer column 4 is removed.
- [ ] Bottom-right footer text ("TMT Currency Denominated • Trilingual Platform (TK / RU / EN)") is completely removed.

### Localization and Language Switching
- [ ] Hero metrics dynamically update when switching between Turkmen, Russian, and English.
- [ ] All storefront UI text displays in the active language (Turkmen when Turkmen is selected, Russian when Russian is selected, English when English is selected) without hardcoded English fallbacks.
- [ ] Translation dictionaries (`tk.json`, `ru.json`, `en.json`) maintain 100% key parity across all keys.
- [ ] Footer pillars, navigation, boutique info, and copyright notice update dynamically based on the selected language.

### Verification and Quality
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run build` completes successfully.
- [ ] `npm run test:all` passes all tests.

## Verification Resources
- Project test and build commands: `npm run lint`, `npm run build`, `npm run test:all`
- Translation dictionaries: `src/shared/i18n/{tk,ru,en}.json`
- Automated checks verifying translation key parity across all 3 language dictionaries and language switching functionality in UI components.
