/**
 * Challenger 1: Empirical Adversarial Verification & Stress Test Harness
 * 
 * Scope & Verifications:
 * 1. Dictionary Parity & Resolution (445+ keys):
 *    - All keys in en.json, tk.json, and ru.json have 100% mutual parity.
 *    - Total leaf count >= 445 keys.
 *    - Every leaf value is a non-empty string.
 *    - Parameter substitutions symmetrically match across all 3 languages.
 * 2. Parameter Substitution Fidelity:
 *    - All interpolation tokens ({count}, {percent}, {years}, {brand}, {stars}, {amount}, {orderRef}, etc.)
 *    - Numerical zero, falsy values, string replacements, edge cases.
 * 3. Dynamic Locale Switching & Absence of English Fallbacks:
 *    - Switching between tk, ru, en updates rendered components dynamically.
 *    - No raw English text remains in localized tk or ru renders.
 * 4. Layout Cleanup Complete Absence:
 *    - Top announcement banner bar removed from Header
 *    - Clock icon containers removed from Header and Footer
 *    - "Turkmenistan" logo subtitle removed from Header and Footer
 *    - Secondary hero CTA ("Explore Haute Horlogerie") removed from HomePage
 *    - Appended subtitle description suffix removed from HomePage
 *    - Bordered Currency Notice box removed from Footer
 *    - Platform tagline string removed from Footer
 * 5. Codebase Translation Key Coverage:
 *    - Verifies that every t(...) key referenced in client code exists in all 3 dictionaries.
 */

import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import React, { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// Providers & Contexts
import { I18nProvider, useI18n, I18nContextType } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import { CartProvider } from '../../src/client/context/CartContext';
import { WishlistProvider } from '../../src/client/context/WishlistContext';
import { SupportedLocale, Watch, Review } from '../../src/shared/types';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../../src/shared/constants';

// Storefront Components & Pages
import Header from '../../src/client/components/Header';
import Footer from '../../src/client/components/Footer';
import LanguageSwitcher from '../../src/client/components/LanguageSwitcher';
import WatchCard from '../../src/client/components/WatchCard';
import FilterSidebar from '../../src/client/components/FilterSidebar';
import CartDrawer from '../../src/client/components/CartDrawer';
import SpecsTable from '../../src/client/components/SpecsTable';
import ReviewList from '../../src/client/components/ReviewList';
import ReviewForm from '../../src/client/components/ReviewForm';
import HomePage from '../../src/client/pages/HomePage';
import CatalogPage from '../../src/client/pages/CatalogPage';
import ProductDetailPage from '../../src/client/pages/ProductDetailPage';
import CartPage from '../../src/client/pages/CartPage';
import CheckoutPage from '../../src/client/pages/CheckoutPage';
import OrderConfirmationPage from '../../src/client/pages/OrderConfirmationPage';
import WishlistPage from '../../src/client/pages/WishlistPage';
import ProfilePage from '../../src/client/pages/ProfilePage';
import LoginPage from '../../src/client/pages/LoginPage';
import RegisterPage from '../../src/client/pages/RegisterPage';

// Helper to extract nested leaf keys
function getDeepKeys(obj: Record<string, any>, prefix = ''): string[] {
  return Object.keys(obj).reduce((res: string[], el: string) => {
    const key = prefix ? `${prefix}.${el}` : el;
    if (typeof obj[el] === 'object' && obj[el] !== null && !Array.isArray(obj[el])) {
      res.push(...getDeepKeys(obj[el], key));
    } else {
      res.push(key);
    }
    return res;
  }, []);
}

function getDeepValue(obj: Record<string, any>, pathStr: string): any {
  return pathStr.split('.').reduce((curr, part) => (curr ? curr[part] : undefined), obj);
}

function extractInterpolationParams(str: string): string[] {
  const matches = str.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (!matches) return [];
  return matches.map((m) => m.replace(/[\{\}]/g, '')).sort();
}

function renderWithProviders(ui: ReactElement, locale: SupportedLocale = 'tk'): string {
  return renderToString(
    React.createElement(
      MemoryRouter,
      {
        children: React.createElement(
          I18nProvider,
          {
            initialLocale: locale,
            children: React.createElement(
              AuthProvider,
              {
                children: React.createElement(
                  CartProvider,
                  {
                    children: React.createElement(
                      WishlistProvider,
                      {
                        children: ui,
                      }
                    ),
                  }
                ),
              }
            ),
          }
        ),
      }
    )
  );
}

const mockWatch: Watch = {
  id: 'wtch_challenger_test',
  brand: 'Rolex',
  modelName: 'Submariner Date',
  referenceNumber: '126610LN',
  category: 'LUXURY',
  gender: 'MEN',
  movement: 'AUTOMATIC',
  caliber: '3235',
  powerReserve: '70 hours',
  caseMaterial: 'Oystersteel',
  caseDiameter: 41,
  caseThickness: 12.3,
  lugWidth: 21,
  waterResistanceATM: 30,
  waterResistanceMeters: 300,
  dialColor: 'Black',
  crystalType: 'SAPPHIRE',
  caseback: 'Solid',
  bezelType: 'Cerachrom Ceramic Unidirectional',
  strapMaterial: 'STEEL',
  strapColor: 'Silver',
  claspType: 'Oysterlock safety clasp',
  functions: ['Hours', 'Minutes', 'Seconds', 'Date'],
  warrantyYears: 5,
  countryOfOrigin: 'Switzerland',
  priceTMT: 145000,
  originalPriceTMT: 155000,
  stockCount: 3,
  isFeatured: true,
  descriptionEn: 'The benchmark among divers watches.',
  descriptionTk: 'Ýüzüjileriň arasynda nusgawy derejeli sagat.',
  descriptionRu: 'Эталон среди часов для подводного плавания.',
  thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
  imageUrls: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30'],
  averageRating: 4.9,
  reviewCount: 14,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('Challenger 1: Empirical Adversarial Verification', () => {
  const projectRoot = process.cwd();
  const i18nDir = path.resolve(projectRoot, 'src/shared/i18n');
  const enRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf-8'));
  const tkRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'tk.json'), 'utf-8'));
  const ruRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'ru.json'), 'utf-8'));

  const enKeys = getDeepKeys(enRaw).sort();
  const tkKeys = getDeepKeys(tkRaw).sort();
  const ruKeys = getDeepKeys(ruRaw).sort();

  // =========================================================================
  // 1. Dictionary Parity & Scale Check (445+ Keys)
  // =========================================================================
  describe('1. Dictionary Parity & Scale Check (445+ Keys)', () => {
    it('verifies that each dictionary contains at least 445 translation keys', () => {
      expect(enKeys.length).toBeGreaterThanOrEqual(445);
      expect(tkKeys.length).toBeGreaterThanOrEqual(445);
      expect(ruKeys.length).toBeGreaterThanOrEqual(445);
    });

    it('verifies 100% mutual key parity between English, Turkmen, and Russian', () => {
      const missingInTk = enKeys.filter((k) => !tkKeys.includes(k));
      const extraInTk = tkKeys.filter((k) => !enKeys.includes(k));
      expect(missingInTk, `Missing keys in tk.json: ${missingInTk.join(', ')}`).toEqual([]);
      expect(extraInTk, `Extra keys in tk.json: ${extraInTk.join(', ')}`).toEqual([]);

      const missingInRu = enKeys.filter((k) => !ruKeys.includes(k));
      const extraInRu = ruKeys.filter((k) => !enKeys.includes(k));
      expect(missingInRu, `Missing keys in ru.json: ${missingInRu.join(', ')}`).toEqual([]);
      expect(extraInRu, `Extra keys in ru.json: ${extraInRu.join(', ')}`).toEqual([]);

      expect(tkKeys).toEqual(enKeys);
      expect(ruKeys).toEqual(enKeys);
    });

    it('verifies that every single leaf value across all 3 dictionaries is a non-empty string', () => {
      for (const key of enKeys) {
        const enVal = getDeepValue(enRaw, key);
        const tkVal = getDeepValue(tkRaw, key);
        const ruVal = getDeepValue(ruRaw, key);

        expect(typeof enVal, `en.json leaf [${key}] must be string`).toBe('string');
        expect(enVal.trim().length, `en.json leaf [${key}] cannot be empty`).toBeGreaterThan(0);

        expect(typeof tkVal, `tk.json leaf [${key}] must be string`).toBe('string');
        expect(tkVal.trim().length, `tk.json leaf [${key}] cannot be empty`).toBeGreaterThan(0);

        expect(typeof ruVal, `ru.json leaf [${key}] must be string`).toBe('string');
        expect(ruVal.trim().length, `ru.json leaf [${key}] cannot be empty`).toBeGreaterThan(0);
      }
    });

    it('verifies that variable interpolation parameter tokens match symmetrically across all keys', () => {
      for (const key of enKeys) {
        const enVal = String(getDeepValue(enRaw, key));
        const tkVal = String(getDeepValue(tkRaw, key));
        const ruVal = String(getDeepValue(ruRaw, key));

        const enParams = extractInterpolationParams(enVal);
        const tkParams = extractInterpolationParams(tkVal);
        const ruParams = extractInterpolationParams(ruVal);

        expect(tkParams, `Interpolation params mismatch in tk.json for key [${key}]`).toEqual(enParams);
        expect(ruParams, `Interpolation params mismatch in ru.json for key [${key}]`).toEqual(enParams);
      }
    });
  });

  // =========================================================================
  // 2. Parameter Substitution Fidelity
  // =========================================================================
  describe('2. Parameter Substitution Fidelity', () => {
    it('accurately substitutes all known interpolation parameter names across locales', () => {
      let i18nTk: I18nContextType | null = null;
      let i18nRu: I18nContextType | null = null;
      let i18nEn: I18nContextType | null = null;

      renderToString(
        React.createElement(I18nProvider, {
          initialLocale: 'tk',
          children: React.createElement(() => {
            i18nTk = useI18n();
            return null;
          }),
        })
      );
      renderToString(
        React.createElement(I18nProvider, {
          initialLocale: 'ru',
          children: React.createElement(() => {
            i18nRu = useI18n();
            return null;
          }),
        })
      );
      renderToString(
        React.createElement(I18nProvider, {
          initialLocale: 'en',
          children: React.createElement(() => {
            i18nEn = useI18n();
            return null;
          }),
        })
      );

      // {count}
      expect(i18nEn!.t('common.lowStock', { count: 3 })).toBe('Only 3 left!');
      expect(i18nTk!.t('common.lowStock', { count: 3 })).toContain('3');
      expect(i18nRu!.t('common.lowStock', { count: 3 })).toContain('3');

      // {count} with 0
      expect(i18nEn!.t('common.itemsCount', { count: 0 })).toBe('0 watches found');
      expect(i18nTk!.t('common.itemsCount', { count: 0 })).toContain('0');
      expect(i18nRu!.t('common.itemsCount', { count: 0 })).toContain('0');

      // {page} and {totalPages}
      expect(i18nEn!.t('common.page', { page: 1, totalPages: 10 })).toBe('Page 1 of 10');
      expect(i18nTk!.t('common.page', { page: 1, totalPages: 10 })).toContain('1');
      expect(i18nTk!.t('common.page', { page: 1, totalPages: 10 })).toContain('10');
      expect(i18nRu!.t('common.page', { page: 1, totalPages: 10 })).toContain('1');
      expect(i18nRu!.t('common.page', { page: 1, totalPages: 10 })).toContain('10');

      // {percent}
      if (enRaw.product?.savePercent) {
        expect(i18nEn!.t('product.savePercent', { percent: 15 })).toContain('15%');
        expect(i18nTk!.t('product.savePercent', { percent: 15 })).toContain('15%');
        expect(i18nRu!.t('product.savePercent', { percent: 15 })).toContain('15%');
      }

      // {years}
      if (enRaw.product?.warrantyYearsText) {
        expect(i18nEn!.t('product.warrantyYearsText', { years: 5 })).toContain('5');
        expect(i18nTk!.t('product.warrantyYearsText', { years: 5 })).toContain('5');
        expect(i18nRu!.t('product.warrantyYearsText', { years: 5 })).toContain('5');
      }

      // {brand}
      if (enRaw.product?.moreFromBrand) {
        expect(i18nEn!.t('product.moreFromBrand', { brand: 'Omega' })).toContain('Omega');
        expect(i18nTk!.t('product.moreFromBrand', { brand: 'Omega' })).toContain('Omega');
        expect(i18nRu!.t('product.moreFromBrand', { brand: 'Omega' })).toContain('Omega');
      }

      // {orderRef}
      if (enRaw.checkout?.orderReferenceLabel) {
        expect(i18nEn!.t('checkout.orderReferenceLabel', { orderRef: 'SAGAT-123456' })).toContain('SAGAT-123456');
        expect(i18nTk!.t('checkout.orderReferenceLabel', { orderRef: 'SAGAT-123456' })).toContain('SAGAT-123456');
        expect(i18nRu!.t('checkout.orderReferenceLabel', { orderRef: 'SAGAT-123456' })).toContain('SAGAT-123456');
      }
    });

    it('gracefully handles missing parameters without throw and preserves placeholder token', () => {
      let capturedI18n: I18nContextType | null = null;
      renderToString(
        React.createElement(I18nProvider, {
          initialLocale: 'en',
          children: React.createElement(() => {
            capturedI18n = useI18n();
            return null;
          }),
        })
      );
      const res = capturedI18n!.t('common.page', { page: 2 });
      expect(res).toContain('2');
      expect(res).toContain('{totalPages}');
    });
  });

  // =========================================================================
  // 3. Layout Cleanup Verification (Complete Absence of Prohibited Elements)
  // =========================================================================
  describe('3. Layout Cleanup Verification (Complete Absence of Prohibited Elements)', () => {
    const headerSource = fs.readFileSync(path.resolve(projectRoot, 'src/client/components/Header.tsx'), 'utf-8');
    const footerSource = fs.readFileSync(path.resolve(projectRoot, 'src/client/components/Footer.tsx'), 'utf-8');
    const homePageSource = fs.readFileSync(path.resolve(projectRoot, 'src/client/pages/HomePage.tsx'), 'utf-8');

    it('verifies complete absence of top announcement banner in Header source and rendered output', () => {
      expect(headerSource).not.toContain('Ashgabat, Turkmenistan');
      expect(headerSource).not.toMatch(/Top\s+Banner\s+Notice/i);
      expect(headerSource).not.toMatch(/bg-obsidian-900\s+border-b\s+border-obsidian-800\s+text-\[11px\]/);

      const renderedHeader = renderWithProviders(React.createElement(Header));
      expect(renderedHeader).not.toContain('Ashgabat, Turkmenistan');
      expect(renderedHeader).not.toContain('Top Banner Notice');
    });

    it('verifies complete absence of Clock icon containers in Header and Footer', () => {
      expect(headerSource).not.toMatch(/<Clock\b[^>]*\/>/);
      expect(footerSource).not.toMatch(/<Clock\b[^>]*\/>/);

      const renderedHeader = renderWithProviders(React.createElement(Header));
      const renderedFooter = renderWithProviders(React.createElement(Footer));

      expect(renderedHeader).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?lucide-clock[\s\S]*?<\/a>/i);
      expect(renderedFooter).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?lucide-clock[\s\S]*?<\/a>/i);
    });

    it('verifies complete absence of "Turkmenistan" logo subtitle in Header and Footer', () => {
      expect(headerSource).not.toMatch(/<span[^>]*>[Tt]urkmenistan<\/span>/);
      expect(footerSource).not.toMatch(/<span[^>]*>[Tt]urkmenistan<\/span>/);

      const renderedHeader = renderWithProviders(React.createElement(Header));
      const renderedFooter = renderWithProviders(React.createElement(Footer));

      expect(renderedHeader).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?Turkmenistan[\s\S]*?<\/a>/i);
      expect(renderedFooter).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?Turkmenistan[\s\S]*?<\/a>/i);

      // Plain wordmark SAGAT must be present
      expect(renderedHeader).toContain('SAGAT');
      expect(renderedFooter).toContain('SAGAT');
    });

    it('verifies complete absence of secondary hero CTA ("Explore Haute Horlogerie") in HomePage', () => {
      expect(homePageSource).not.toContain('Explore Haute Horlogerie');
      const renderedHome = renderWithProviders(React.createElement(HomePage));
      expect(renderedHome).not.toContain('Explore Haute Horlogerie');
    });

    it('verifies complete absence of appended subtitle description suffix in HomePage', () => {
      expect(homePageSource).not.toContain('Experience timeless Swiss precision');
      expect(homePageSource).not.toContain('Japanese craftsmanship denominated strictly in');
      const renderedHome = renderWithProviders(React.createElement(HomePage));
      expect(renderedHome).not.toContain('Experience timeless Swiss precision');
    });

    it('verifies complete absence of bordered Currency Notice box in Footer', () => {
      expect(footerSource).not.toContain('Currency Notice:');
      expect(footerSource).not.toContain('All prices and transactions on Sagat are denominated strictly in');
      const renderedFooter = renderWithProviders(React.createElement(Footer));
      expect(renderedFooter).not.toContain('Currency Notice:');
      expect(renderedFooter).not.toContain('All prices and transactions on Sagat are denominated strictly in');
    });

    it('verifies complete absence of bottom-right platform tagline in Footer', () => {
      expect(footerSource).not.toContain('TMT Currency Denominated • Trilingual Platform (TK / RU / EN)');
      expect(footerSource).not.toContain('Trilingual Platform (TK / RU / EN)');
      const renderedFooter = renderWithProviders(React.createElement(Footer));
      expect(renderedFooter).not.toContain('Trilingual Platform (TK / RU / EN)');
    });
  });

  // =========================================================================
  // 4. Dynamic Trilingual Localization across Components (No English Fallbacks)
  // =========================================================================
  describe('4. Dynamic Trilingual Localization across Components', () => {
    it('HomePage hero metrics dynamically update across TK, RU, EN', () => {
      const renderedTk = renderWithProviders(React.createElement(HomePage), 'tk');
      const renderedRu = renderWithProviders(React.createElement(HomePage), 'ru');
      const renderedEn = renderWithProviders(React.createElement(HomePage), 'en');

      expect(renderedTk).toContain(tkRaw.home.metric1Subtitle);
      expect(renderedRu).toContain(ruRaw.home.metric1Subtitle);
      expect(renderedEn).toContain(enRaw.home.metric1Subtitle.replace('&', '&amp;'));

      // Verify no hardcoded English strings in TK or RU
      expect(renderedTk).not.toContain('Authentic Swiss & JP');
      expect(renderedRu).not.toContain('Authentic Swiss & JP');
      expect(renderedTk).not.toContain('Direct Pricing');
      expect(renderedRu).not.toContain('Direct Pricing');
      expect(renderedTk).not.toContain('Free Door Delivery');
      expect(renderedRu).not.toContain('Free Door Delivery');

      expect(renderedTk).not.toEqual(renderedRu);
      expect(renderedTk).not.toEqual(renderedEn);
    });

    it('Footer content dynamically updates pillars and boutique details across TK, RU, EN', () => {
      const renderedTk = renderWithProviders(React.createElement(Footer), 'tk');
      const renderedRu = renderWithProviders(React.createElement(Footer), 'ru');
      const renderedEn = renderWithProviders(React.createElement(Footer), 'en');

      expect(renderedTk).toContain(tkRaw.footer.pillar1Title);
      expect(renderedRu).toContain(ruRaw.footer.pillar1Title);
      expect(renderedEn).toContain(enRaw.footer.pillar1Title);

      expect(renderedTk).not.toContain('100% Certified Authentic');
      expect(renderedRu).not.toContain('100% Certified Authentic');
      expect(renderedTk).not.toContain('Nationwide Delivery');
      expect(renderedRu).not.toContain('Nationwide Delivery');
      expect(renderedTk).not.toContain('Official Warranty');
      expect(renderedRu).not.toContain('Official Warranty');
      expect(renderedTk).not.toContain('Customer Care');
      expect(renderedRu).not.toContain('Customer Care');
    });

    it('LanguageSwitcher renders all 3 supported locales (TK, RU, EN)', () => {
      const renderedPills = renderWithProviders(React.createElement(LanguageSwitcher, { variant: 'pills' }));
      expect(renderedPills).toContain('TK');
      expect(renderedPills).toContain('RU');
      expect(renderedPills).toContain('EN');
    });

    it('CartPage dynamically translates in TK and RU without English terms', () => {
      const tkHtml = renderWithProviders(React.createElement(CartPage), 'tk');
      const ruHtml = renderWithProviders(React.createElement(CartPage), 'ru');

      expect(tkHtml).toContain(tkRaw.cart.title);
      expect(ruHtml).toContain(ruRaw.cart.title);
      expect(tkHtml).not.toContain('Shopping Cart');
    });

    it('WatchCard dynamically translates stock badges in TK and RU', () => {
      const oosWatch: Watch = { ...mockWatch, stockCount: 0 };
      const tkOos = renderWithProviders(React.createElement(WatchCard, { watch: oosWatch }), 'tk');
      const ruOos = renderWithProviders(React.createElement(WatchCard, { watch: oosWatch }), 'ru');

      expect(tkOos).toContain(tkRaw.common.outOfStock);
      expect(ruOos).toContain(ruRaw.common.outOfStock);
      expect(tkOos).not.toContain('Out of Stock');
      expect(ruOos).not.toContain('Out of Stock');
    });

    it('SpecsTable dynamically renders localized specification groups in TK and RU', () => {
      const tkSpecs = renderWithProviders(React.createElement(SpecsTable, { watch: mockWatch }), 'tk');
      const ruSpecs = renderWithProviders(React.createElement(SpecsTable, { watch: mockWatch }), 'ru');

      expect(tkSpecs).toContain(tkRaw.product.specsMovement);
      expect(ruSpecs).toContain(ruRaw.product.specsMovement);
      expect(tkSpecs).toContain(tkRaw.product.specsCase);
      expect(ruSpecs).toContain(ruRaw.product.specsCase);
      expect(tkSpecs).toContain(tkRaw.product.specsDial);
      expect(ruSpecs).toContain(ruRaw.product.specsDial);
    });

    it('LoginPage dynamically renders in Turkmen and Russian without English fallbacks', () => {
      const tkLogin = renderWithProviders(React.createElement(LoginPage), 'tk');
      const ruLogin = renderWithProviders(React.createElement(LoginPage), 'ru');

      expect(tkLogin).toContain(tkRaw.auth.signInTitle);
      expect(ruLogin).toContain(ruRaw.auth.signInTitle);
      expect(tkLogin).toContain(tkRaw.auth.signInButton);
      expect(ruLogin).toContain(ruRaw.auth.signInButton);
      expect(tkLogin).toContain(tkRaw.auth.email);
      expect(ruLogin).toContain(ruRaw.auth.email);
    });

    it('RegisterPage dynamically renders in Turkmen and Russian without English fallbacks', () => {
      const tkReg = renderWithProviders(React.createElement(RegisterPage), 'tk');
      const ruReg = renderWithProviders(React.createElement(RegisterPage), 'ru');

      expect(tkReg).toContain(tkRaw.auth.signUpTitle);
      expect(ruReg).toContain(ruRaw.auth.signUpTitle);
      expect(tkReg).toContain(tkRaw.auth.signUpButton);
      expect(ruReg).toContain(ruRaw.auth.signUpButton);
      expect(tkReg).toContain(tkRaw.auth.name);
      expect(ruReg).toContain(ruRaw.auth.name);
    });
  });

  // =========================================================================
  // 5. Codebase Translation Key Audit (All t(...) calls resolve)
  // =========================================================================
  describe('5. Codebase Translation Key Audit', () => {
    it('verifies that referenced t(...) keys in client files are present in the dictionaries', () => {
      function getAllFiles(dir: string, exts: string[] = ['.ts', '.tsx']): string[] {
        let results: string[] = [];
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results.push(...getAllFiles(fullPath, exts));
          } else if (exts.includes(path.extname(entry.name))) {
            results.push(fullPath);
          }
        }
        return results;
      }

      const clientDir = path.resolve(projectRoot, 'src/client');
      const clientFiles = getAllFiles(clientDir);
      const missingKeys: { file: string; key: string }[] = [];

      // Regex to find literal string arguments to t('some.key') or t("some.key")
      const tKeyRegex = /\bt\(\s*['"]([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)['"]/g;

      for (const file of clientFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        let match;
        while ((match = tKeyRegex.exec(content)) !== null) {
          const key = match[1];
          const inEn = getDeepValue(enRaw, key) !== undefined;
          const inTk = getDeepValue(tkRaw, key) !== undefined;
          const inRu = getDeepValue(ruRaw, key) !== undefined;

          if (!inEn || !inTk || !inRu) {
            missingKeys.push({
              file: path.relative(projectRoot, file),
              key,
            });
          }
        }
      }

      // Check if any keys are missing
      if (missingKeys.length > 0) {
        console.warn('Found referenced t(...) keys missing from dictionaries:', missingKeys);
      }
      expect(missingKeys).toEqual([]);
    });
  });
});
