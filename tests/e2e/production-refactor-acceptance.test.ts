/**
 * Production Refactor Acceptance Test Suite
 * 
 * Authoritative Specifications:
 * - .agents/teamwork/ORIGINAL_REQUEST.md (Requirements R1, R2, R3, R4)
 * - .agents/teamwork/PROJECT.md (Milestones M1-M6, Feature Inventory)
 * 
 * Scope:
 * 1. Visual & Layout Adjustments:
 *    - Header.tsx does not contain announcement banner bar.
 *    - Header.tsx and Footer.tsx render solely wordmark "SAGAT" (no Clock icon container, no "Turkmenistan" subtitle).
 *    - HomePage.tsx does not contain secondary CTA "Explore Haute Horlogerie" or hardcoded English description suffix.
 *    - Footer.tsx does not contain bordered Currency Notice or bottom-right platform string.
 * 2. Localization & Language Switching:
 *    - Dictionary key parity: 100% parity across tk.json, ru.json, and en.json (all keys match, non-empty, matching variable interpolations).
 *    - Hero metrics: dynamic translation keys for titles and subtitles across TK, RU, EN.
 *    - Footer content: dynamic translation of pillars, boutique details, customer care, copyright notice.
 *    - Storefront UI components: absence of hardcoded English strings in localized components and dynamic language switching.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import React, { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// Client Contexts & Providers
import { I18nProvider, useI18n, I18nContextType } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import { CartProvider } from '../../src/client/context/CartContext';
import { WishlistProvider } from '../../src/client/context/WishlistContext';
import { SupportedLocale } from '../../src/shared/types';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../../src/shared/constants';

// Storefront Components & Pages Under Test
import Header from '../../src/client/components/Header';
import Footer from '../../src/client/components/Footer';
import HomePage from '../../src/client/pages/HomePage';
import LanguageSwitcher from '../../src/client/components/LanguageSwitcher';

// Helper to render components wrapped in all required contexts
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

// Helper to extract recursive leaf keys from translation dictionary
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

// Helper to extract leaf value at key path
function getDeepValue(obj: Record<string, any>, pathStr: string): any {
  return pathStr.split('.').reduce((curr, part) => curr?.[part], obj);
}

// Helper to extract interpolation parameter tokens from translation string
function extractInterpolationParams(str: string): string[] {
  const matches = str.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (!matches) return [];
  return matches.map((m) => m.replace(/[\{\}]/g, '')).sort();
}

describe('Production Refactor Acceptance Suite', () => {
  const projectRoot = process.cwd();
  const i18nDir = path.resolve(projectRoot, 'src/shared/i18n');
  const clientDir = path.resolve(projectRoot, 'src/client');

  const enRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf-8'));
  const tkRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'tk.json'), 'utf-8'));
  const ruRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'ru.json'), 'utf-8'));

  const headerSourcePath = path.join(clientDir, 'components/Header.tsx');
  const footerSourcePath = path.join(clientDir, 'components/Footer.tsx');
  const homePageSourcePath = path.join(clientDir, 'pages/HomePage.tsx');

  const headerSource = fs.readFileSync(headerSourcePath, 'utf-8');
  const footerSource = fs.readFileSync(footerSourcePath, 'utf-8');
  const homePageSource = fs.readFileSync(homePageSourcePath, 'utf-8');

  // Suppress useLayoutEffect SSR warning during test execution
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = (...args: any[]) => {
      if (typeof args[0] === 'string' && args[0].includes('useLayoutEffect does nothing on the server')) {
        return;
      }
      originalConsoleError(...args);
    };
  });

  afterAll(() => {
    console.error = originalConsoleError;
  });

  // =========================================================================
  // 1. Visual & Layout Adjustments
  // =========================================================================
  describe('1. Visual & Layout Adjustments', () => {

    describe('1.1 Header Announcement Banner Removal (ORIGINAL_REQUEST §R1)', () => {
      it('AC-VL-01: Header.tsx source code does not contain top announcement banner bar', () => {
        expect(headerSource).not.toContain('Ashgabat, Turkmenistan');
        expect(headerSource).not.toMatch(/Top\s+Banner\s+Notice/i);
        expect(headerSource).not.toMatch(/bg-obsidian-900\s+border-b\s+border-obsidian-800\s+text-\[11px\]/);
      });

      it('AC-VL-02: rendered Header markup does not output announcement banner bar', () => {
        const rendered = renderWithProviders(React.createElement(Header));
        expect(rendered).not.toContain('Ashgabat, Turkmenistan');
        expect(rendered).not.toContain('Top Banner Notice');
      });
    });

    describe('1.2 Header Brand Logo Refactor (ORIGINAL_REQUEST §R1)', () => {
      it('AC-VL-03: Header.tsx source code renders solely wordmark "SAGAT" without Clock icon container or "Turkmenistan" subtitle', () => {
        expect(headerSource).not.toMatch(/<Clock\b[^>]*\/>/);
        expect(headerSource).not.toMatch(/<span[^>]*>[Tt]urkmenistan<\/span>/);
        expect(headerSource).toContain('SAGAT');
      });

      it('AC-VL-04: rendered Header brand logo renders plain text wordmark "SAGAT" without Clock icon or subtitle', () => {
        const rendered = renderWithProviders(React.createElement(Header));
        expect(rendered).toContain('SAGAT');
        expect(rendered).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?lucide-clock[\s\S]*?<\/a>/i);
        expect(rendered).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?Turkmenistan[\s\S]*?<\/a>/i);
      });
    });

    describe('1.3 Footer Brand Logo Refactor (ORIGINAL_REQUEST §R1)', () => {
      it('AC-VL-05: Footer.tsx source code renders solely wordmark "SAGAT" without Clock icon container', () => {
        expect(footerSource).not.toMatch(/<Clock\b[^>]*\/>/);
        expect(footerSource).toContain('SAGAT');
      });

      it('AC-VL-06: rendered Footer brand logo renders plain text wordmark "SAGAT" without Clock icon', () => {
        const rendered = renderWithProviders(React.createElement(Footer));
        expect(rendered).toContain('SAGAT');
        expect(rendered).not.toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*?lucide-clock[\s\S]*?<\/a>/i);
      });
    });

    describe('1.4 HomePage Hero Secondary CTA Removal (ORIGINAL_REQUEST §R2)', () => {
      it('AC-VL-07: HomePage.tsx source code does not contain secondary CTA "Explore Haute Horlogerie"', () => {
        expect(homePageSource).not.toContain('Explore Haute Horlogerie');
      });

      it('AC-VL-08: rendered HomePage does not contain secondary CTA "Explore Haute Horlogerie"', () => {
        const rendered = renderWithProviders(React.createElement(HomePage));
        expect(rendered).not.toContain('Explore Haute Horlogerie');
      });
    });

    describe('1.5 HomePage Hero Subtitle Description Suffix Removal (ORIGINAL_REQUEST §R2)', () => {
      it('AC-VL-09: HomePage.tsx hero description does not append hardcoded English suffix', () => {
        expect(homePageSource).not.toContain('Experience timeless Swiss precision');
        expect(homePageSource).not.toContain('Japanese craftsmanship denominated strictly in');
      });

      it('AC-VL-10: rendered HomePage hero section does not display hardcoded English description suffix', () => {
        const rendered = renderWithProviders(React.createElement(HomePage));
        expect(rendered).not.toContain('Experience timeless Swiss precision');
      });
    });

    describe('1.6 Footer Currency Notice & Tagline Removal (ORIGINAL_REQUEST §R4)', () => {
      it('AC-VL-11: Footer.tsx source code does not contain bordered "Currency Notice" box', () => {
        expect(footerSource).not.toContain('Currency Notice:');
        expect(footerSource).not.toContain('All prices and transactions on Sagat are denominated strictly in');
      });

      it('AC-VL-12: rendered Footer does not contain bordered "Currency Notice" box', () => {
        const rendered = renderWithProviders(React.createElement(Footer));
        expect(rendered).not.toContain('Currency Notice:');
        expect(rendered).not.toContain('All prices and transactions on Sagat are denominated strictly in');
      });

      it('AC-VL-13: Footer.tsx source code does not contain bottom-right platform string', () => {
        expect(footerSource).not.toContain('TMT Currency Denominated • Trilingual Platform (TK / RU / EN)');
        expect(footerSource).not.toContain('Trilingual Platform (TK / RU / EN)');
      });

      it('AC-VL-14: rendered Footer does not contain bottom-right platform string', () => {
        const rendered = renderWithProviders(React.createElement(Footer));
        expect(rendered).not.toContain('Trilingual Platform (TK / RU / EN)');
      });
    });
  });

  // =========================================================================
  // 2. Localization & Language Switching
  // =========================================================================
  describe('2. Localization & Language Switching', () => {
    const enKeys = getDeepKeys(enRaw).sort();
    const tkKeys = getDeepKeys(tkRaw).sort();
    const ruKeys = getDeepKeys(ruRaw).sort();

    describe('2.1 Dictionary Key Parity Across TK, RU, EN (ORIGINAL_REQUEST §R3)', () => {
      it('AC-LOC-01: achieves 100% mutual key parity between English and Turkmen dictionaries', () => {
        const missingInTk = enKeys.filter((k) => !tkKeys.includes(k));
        const extraInTk = tkKeys.filter((k) => !enKeys.includes(k));

        expect(missingInTk, `Keys in en.json missing from tk.json: ${missingInTk.join(', ')}`).toEqual([]);
        expect(extraInTk, `Extra keys in tk.json not in en.json: ${extraInTk.join(', ')}`).toEqual([]);
        expect(tkKeys).toEqual(enKeys);
      });

      it('AC-LOC-02: achieves 100% mutual key parity between English and Russian dictionaries', () => {
        const missingInRu = enKeys.filter((k) => !ruKeys.includes(k));
        const extraInRu = ruKeys.filter((k) => !enKeys.includes(k));

        expect(missingInRu, `Keys in en.json missing from ru.json: ${missingInRu.join(', ')}`).toEqual([]);
        expect(extraInRu, `Extra keys in ru.json not in en.json: ${extraInRu.join(', ')}`).toEqual([]);
        expect(ruKeys).toEqual(enKeys);
      });

      it('AC-LOC-03: all translation leaf values across all 3 dictionaries are non-empty strings', () => {
        for (const key of enKeys) {
          const enVal = getDeepValue(enRaw, key);
          const tkVal = getDeepValue(tkRaw, key);
          const ruVal = getDeepValue(ruRaw, key);

          expect(typeof enVal, `en.json leaf ${key} must be a string`).toBe('string');
          expect(enVal.trim().length, `en.json leaf ${key} must not be empty`).toBeGreaterThan(0);

          expect(typeof tkVal, `tk.json leaf ${key} must be a string`).toBe('string');
          expect(tkVal.trim().length, `tk.json leaf ${key} must not be empty`).toBeGreaterThan(0);

          expect(typeof ruVal, `ru.json leaf ${key} must be a string`).toBe('string');
          expect(ruVal.trim().length, `ru.json leaf ${key} must not be empty`).toBeGreaterThan(0);
        }
      });

      it('AC-LOC-04: variable interpolation placeholders match symmetrically across EN, TK, RU', () => {
        for (const key of enKeys) {
          const enVal = getDeepValue(enRaw, key);
          const tkVal = getDeepValue(tkRaw, key);
          const ruVal = getDeepValue(ruRaw, key);

          if (typeof enVal === 'string' && typeof tkVal === 'string' && typeof ruVal === 'string') {
            const enParams = extractInterpolationParams(enVal);
            const tkParams = extractInterpolationParams(tkVal);
            const ruParams = extractInterpolationParams(ruVal);

            expect(tkParams, `Variable tokens mismatch in tk.json for key ${key}`).toEqual(enParams);
            expect(ruParams, `Variable tokens mismatch in ru.json for key ${key}`).toEqual(enParams);
          }
        }
      });
    });

    describe('2.2 Hero Metrics Dynamic Localization (ORIGINAL_REQUEST §R2)', () => {
      it('AC-LOC-05: dictionaries contain dynamic translation keys for hero quick metrics titles & subtitles', () => {
        const hasMetricsNamespace =
          enKeys.some((k) => k.startsWith('home.metrics.') || k.startsWith('home.heroMetric'));
        
        expect(
          hasMetricsNamespace,
          'Dictionaries must define localized keys for hero quick metrics'
        ).toBe(true);
      });

      it('AC-LOC-06: HomePage.tsx source code does not contain hardcoded English hero metric strings', () => {
        expect(homePageSource).not.toContain('Authentic Swiss & JP');
        expect(homePageSource).not.toContain('Direct Pricing');
        expect(homePageSource).not.toContain('Free Door Delivery');
      });

      it('AC-LOC-07: rendered HomePage dynamically updates hero metrics across TK, RU, and EN', () => {
        const renderedTk = renderWithProviders(React.createElement(HomePage), 'tk');
        const renderedRu = renderWithProviders(React.createElement(HomePage), 'ru');
        const renderedEn = renderWithProviders(React.createElement(HomePage), 'en');

        expect(renderedTk).not.toContain('Authentic Swiss & JP');
        expect(renderedTk).not.toContain('Direct Pricing');
        expect(renderedTk).not.toContain('Free Door Delivery');

        expect(renderedTk).not.toEqual(renderedRu);
        expect(renderedTk).not.toEqual(renderedEn);
      });
    });

    describe('2.3 Footer Content Dynamic Localization (ORIGINAL_REQUEST §R4)', () => {
      it('AC-LOC-08: dictionaries contain dynamic translation keys for footer pillars, boutique details, customer care, and copyright', () => {
        const hasFooterKeys =
          enKeys.some((k) => k.startsWith('footer.')) ||
          (enKeys.some((k) => k.includes('pillars')) && enKeys.some((k) => k.includes('customerCare')));

        expect(
          hasFooterKeys,
          'Dictionaries must define localized keys for footer pillars, customer care, and boutique info'
        ).toBe(true);
      });

      it('AC-LOC-09: Footer.tsx source code does not contain hardcoded English pillar and customer care strings', () => {
        // Pillars
        expect(footerSource).not.toContain('100% Certified Authentic');
        expect(footerSource).not.toContain('Original Swiss & Japanese timepieces with factory certificates');
        expect(footerSource).not.toContain('Nationwide Delivery');
        expect(footerSource).not.toContain('Insured door-to-door courier service across all Turkmenistan velayats');
        expect(footerSource).not.toContain('Official Warranty');
        expect(footerSource).not.toContain('Up to 5 years comprehensive manufacturer warranty coverage');

        // Customer care & location
        expect(footerSource).not.toContain('Customer Care');
        expect(footerSource).not.toContain('Track Order');
        expect(footerSource).not.toContain('Boutique Location');
        expect(footerSource).not.toContain('All rights reserved.');
      });

      it('AC-LOC-10: rendered Footer dynamically updates pillars, details, and copyright across TK, RU, and EN', () => {
        const renderedTk = renderWithProviders(React.createElement(Footer), 'tk');
        const renderedRu = renderWithProviders(React.createElement(Footer), 'ru');
        const renderedEn = renderWithProviders(React.createElement(Footer), 'en');

        expect(renderedTk).not.toContain('100% Certified Authentic');
        expect(renderedTk).not.toContain('Nationwide Delivery');
        expect(renderedTk).not.toContain('Official Warranty');
        expect(renderedTk).not.toContain('Customer Care');

        expect(renderedTk).not.toEqual(renderedRu);
        expect(renderedTk).not.toEqual(renderedEn);
      });
    });

    describe('2.4 Storefront UI Localization & Dynamic Language Switching (ORIGINAL_REQUEST §R3)', () => {
      it('AC-LOC-11: LanguageSwitcher component renders all 3 supported locales (TK, RU, EN)', () => {
        const rendered = renderWithProviders(React.createElement(LanguageSwitcher, { variant: 'pills' }));
        expect(rendered).toContain('TK');
        expect(rendered).toContain('RU');
        expect(rendered).toContain('EN');
      });

      it('AC-LOC-12: I18nContext dynamically resolves translations for all 3 supported locales without fallback to English', () => {
        for (const loc of SUPPORTED_LOCALES) {
          let capturedI18n: I18nContextType | null = null;
          const TestConsumer = () => {
            capturedI18n = useI18n();
            return null;
          };

          renderToString(
            React.createElement(
              I18nProvider,
              {
                initialLocale: loc,
                children: React.createElement(TestConsumer),
              }
            )
          );

          expect(capturedI18n).not.toBeNull();
          expect(capturedI18n!.locale).toBe(loc);

          // Test fundamental navigation keys
          const navCatalog = capturedI18n!.t('nav.catalog');
          expect(navCatalog.length).toBeGreaterThan(0);
          expect(navCatalog).not.toBe('nav.catalog');

          // Test common currency
          const currency = capturedI18n!.t('common.currency');
          expect(currency).toBe('TMT');
        }
      });

      it('AC-LOC-13: variable interpolation functions deterministically with numbers and strings', () => {
        let capturedI18n: I18nContextType | null = null;
        const TestConsumer = () => {
          capturedI18n = useI18n();
          return null;
        };

        renderToString(
          React.createElement(
            I18nProvider,
            {
              initialLocale: 'en',
              children: React.createElement(TestConsumer),
            }
          )
        );

        const pageResult = capturedI18n!.t('common.page', { page: 2, totalPages: 5 });
        expect(pageResult).toBe('Page 2 of 5');

        const lowStock = capturedI18n!.t('common.lowStock', { count: 3 });
        expect(lowStock).toBe('Only 3 left!');
      });

      it('AC-LOC-14: unknown key returns the keyPath string gracefully without throw', () => {
        let capturedI18n: I18nContextType | null = null;
        const TestConsumer = () => {
          capturedI18n = useI18n();
          return null;
        };

        renderToString(
          React.createElement(
            I18nProvider,
            {
              initialLocale: 'tk',
              children: React.createElement(TestConsumer),
            }
          )
        );

        expect(capturedI18n!.t('nonexistent.unknown.key')).toBe('nonexistent.unknown.key');
      });

      it('AC-LOC-15: Storefront UI component source files utilize dynamic t(...) for user-facing copy', () => {
        const filterSidebarSource = fs.readFileSync(path.join(clientDir, 'components/FilterSidebar.tsx'), 'utf-8');
        const watchCardSource = fs.readFileSync(path.join(clientDir, 'components/WatchCard.tsx'), 'utf-8');
        const cartDrawerSource = fs.readFileSync(path.join(clientDir, 'components/CartDrawer.tsx'), 'utf-8');
        const specsTableSource = fs.readFileSync(path.join(clientDir, 'components/SpecsTable.tsx'), 'utf-8');

        expect(filterSidebarSource).toContain('useI18n');
        expect(watchCardSource).toContain('useI18n');
        expect(cartDrawerSource).toContain('useI18n');
        expect(specsTableSource).toContain('useI18n');
      });
    });
  });

  // =========================================================================
  // 3. Adversarial Edge Cases & Format Integrity
  // =========================================================================
  describe('3. Adversarial Edge Cases & Format Integrity', () => {
    it('AC-ADV-01: Turkmen diacritics and Cyrillic glyphs preserve encoding fidelity in dictionaries', () => {
      const tkContent = fs.readFileSync(path.join(i18nDir, 'tk.json'), 'utf-8');
      expect(tkContent).toMatch(/[äçžňöşüýÄÇŽŇÖŞÜÝ]/);

      const ruContent = fs.readFileSync(path.join(i18nDir, 'ru.json'), 'utf-8');
      expect(ruContent).toMatch(/[а-яА-ЯёЁ]/);
    });

    it('AC-ADV-02: variable interpolation handles numeric 0 and falsy values without omitting them', () => {
      let capturedI18n: I18nContextType | null = null;
      const TestConsumer = () => {
        capturedI18n = useI18n();
        return null;
      };

      renderToString(
        React.createElement(
          I18nProvider,
          {
            initialLocale: 'en',
            children: React.createElement(TestConsumer),
          }
        )
      );

      const zeroItems = capturedI18n!.t('common.itemsCount', { count: 0 });
      expect(zeroItems).toContain('0');
      expect(zeroItems).not.toContain('{count}');
    });

    it('AC-ADV-03: handles missing variable gracefully leaving placeholder token intact', () => {
      let capturedI18n: I18nContextType | null = null;
      const TestConsumer = () => {
        capturedI18n = useI18n();
        return null;
      };

      renderToString(
        React.createElement(
          I18nProvider,
          {
            initialLocale: 'en',
            children: React.createElement(TestConsumer),
          }
        )
      );

      const partial = capturedI18n!.t('common.page', { page: 1 });
      expect(partial).toContain('1');
      expect(partial).toContain('{totalPages}');
    });
  });
});
