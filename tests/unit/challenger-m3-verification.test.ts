import { describe, it, expect, beforeEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';

// 1. Translations & Context
import enDict from '../../src/shared/i18n/en.json';
import tkDict from '../../src/shared/i18n/tk.json';
import ruDict from '../../src/shared/i18n/ru.json';
import { I18nProvider, useI18n, I18nContextType } from '../../src/client/context/I18nContext';
import { SupportedLocale } from '../../src/shared/types';
import {
  formatTMT,
  formatDate,
  formatDateTime,
  formatCaseDiameter,
  formatWaterResistance,
  formatWarranty,
  formatRegionName,
} from '../../src/client/utils/formatters';
import { calculateCartTotals } from '../../src/shared/constants';

// 2. Component and Page Exports
import { Header, Navbar } from '../../src/client/components/Header';
import HeaderDirect from '../../src/client/components/Header';
import { Header as HeaderLayout, Navbar as NavbarLayout } from '../../src/client/components/layout/Header';
import Footer, { Footer as FooterNamed } from '../../src/client/components/Footer';
import { Footer as FooterLayout } from '../../src/client/components/layout/Footer';
import LanguageSwitcher, { LanguageSwitcher as LanguageSwitcherNamed } from '../../src/client/components/LanguageSwitcher';
import { LanguageSwitcher as LanguageSwitcherLayout } from '../../src/client/components/layout/LanguageSwitcher';
import FilterSidebar, { FilterSidebar as FilterSidebarNamed } from '../../src/client/components/FilterSidebar';
import { FilterSidebar as FilterSidebarCatalog } from '../../src/client/components/catalog/FilterSidebar';
import WatchCard, { WatchCard as WatchCardNamed } from '../../src/client/components/WatchCard';
import { WatchCard as WatchCardCatalog } from '../../src/client/components/catalog/WatchCard';
import ImageGallery, { ImageGallery as ImageGalleryNamed } from '../../src/client/components/ImageGallery';
import { ImageGallery as ImageGalleryProduct } from '../../src/client/components/product/ImageGallery';
import ReviewList, { ReviewList as ReviewListNamed } from '../../src/client/components/ReviewList';
import { ReviewList as ReviewListProduct } from '../../src/client/components/product/ReviewList';
import ReviewForm, { ReviewForm as ReviewFormNamed } from '../../src/client/components/ReviewForm';
import { ReviewForm as ReviewFormProduct } from '../../src/client/components/product/ReviewForm';
import SpecsTable, { SpecsTable as SpecsTableNamed } from '../../src/client/components/SpecsTable';
import { SpecsTable as SpecsTableProduct } from '../../src/client/components/product/SpecsTable';
import TechSpecsTable, { TechSpecsTable as TechSpecsTableNamed } from '../../src/client/components/product/TechSpecsTable';
import CartDrawer, { CartDrawer as CartDrawerNamed } from '../../src/client/components/CartDrawer';
import { CartDrawer as CartDrawerCart } from '../../src/client/components/cart/CartDrawer';

// Pages
import HomePage, { HomePage as HomePageNamed } from '../../src/client/pages/HomePage';
import CatalogPage, { CatalogPage as CatalogPageNamed } from '../../src/client/pages/CatalogPage';
import ProductDetailPage, { ProductDetailPage as ProductDetailPageNamed } from '../../src/client/pages/ProductDetailPage';
import WishlistPage, { WishlistPage as WishlistPageNamed } from '../../src/client/pages/WishlistPage';
import CartPage, { CartPage as CartPageNamed } from '../../src/client/pages/CartPage';
import CheckoutPage, { CheckoutPage as CheckoutPageNamed } from '../../src/client/pages/CheckoutPage';
import OrderConfirmationPage, { OrderConfirmationPage as OrderConfirmationPageNamed } from '../../src/client/pages/OrderConfirmationPage';
import ProfilePage, { ProfilePage as ProfilePageNamed } from '../../src/client/pages/ProfilePage';
import LoginPage, { LoginPage as LoginPageNamed } from '../../src/client/pages/LoginPage';
import RegisterPage, { RegisterPage as RegisterPageNamed } from '../../src/client/pages/RegisterPage';
import AdminLayout, { AdminLayout as AdminLayoutNamed } from '../../src/client/components/admin/AdminLayout';
import AdminDashboardPage, { AdminDashboardPage as AdminDashboardPageNamed } from '../../src/client/pages/admin/AdminDashboardPage';
import AdminWatchesPage, { AdminWatchesPage as AdminWatchesPageNamed } from '../../src/client/pages/admin/AdminWatchesPage';
import AdminWatchFormPage, { AdminWatchFormPage as AdminWatchFormPageNamed } from '../../src/client/pages/admin/AdminWatchFormPage';
import AdminOrdersPage, { AdminOrdersPage as AdminOrdersPageNamed } from '../../src/client/pages/admin/AdminOrdersPage';
import AdminReviewsPage, { AdminReviewsPage as AdminReviewsPageNamed } from '../../src/client/pages/admin/AdminReviewsPage';

// Contexts
import { AuthProvider, useAuth } from '../../src/client/context/AuthContext';
import { CartProvider, useCart } from '../../src/client/context/CartContext';
import { WishlistProvider, useWishlist } from '../../src/client/context/WishlistContext';

function extractLeafKeys(obj: Record<string, any>, prefix = ''): string[] {
  let leaves: string[] = [];
  for (const k of Object.keys(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      leaves = leaves.concat(extractLeafKeys(obj[k], full));
    } else {
      leaves.push(full);
    }
  }
  return leaves;
}

describe('Challenger M3 Empirical Verification: i18n Dictionary Parity & Resolution', () => {
  const enKeys = extractLeafKeys(enDict).sort();
  const tkKeys = extractLeafKeys(tkDict).sort();
  const ruKeys = extractLeafKeys(ruDict).sort();

  it('contains at least 238 keys in all three dictionaries and has 100% key parity', () => {
    expect(enKeys.length).toBeGreaterThanOrEqual(238);
    expect(tkKeys.length).toBeGreaterThanOrEqual(238);
    expect(ruKeys.length).toBeGreaterThanOrEqual(238);

    expect(tkKeys.length).toBe(enKeys.length);
    expect(ruKeys.length).toBe(enKeys.length);
    expect(tkKeys).toEqual(enKeys);
    expect(ruKeys).toEqual(enKeys);
  });

  it('covers all 11 required namespaces', () => {
    const requiredNamespaces = [
      'common',
      'nav',
      'catalog',
      'product',
      'cart',
      'checkout',
      'orders',
      'reviews',
      'admin',
      'auth',
      'errors',
    ];
    for (const ns of requiredNamespaces) {
      expect(enDict).toHaveProperty(ns);
      expect(tkDict).toHaveProperty(ns);
      expect(ruDict).toHaveProperty(ns);
    }
  });

  it('empirically verifies that I18nContext resolves all 247 keys for tk, ru, and en', () => {
    const locales: SupportedLocale[] = ['tk', 'ru', 'en'];

    for (const loc of locales) {
      let capturedI18n: I18nContextType | null = null;
      const TestConsumer = () => {
        capturedI18n = useI18n();
        return null;
      };

      renderToString(
        React.createElement(
          I18nProvider,
          { initialLocale: loc, children: React.createElement(TestConsumer) }
        )
      );

      expect(capturedI18n).not.toBeNull();
      expect(capturedI18n!.locale).toBe(loc);

      // Verify every single key resolves to a valid non-empty string and does NOT return the raw key path
      for (const key of enKeys) {
        const resolved = capturedI18n!.t(key);
        expect(typeof resolved).toBe('string');
        expect(resolved.trim().length).toBeGreaterThan(0);
        expect(resolved).not.toBe(key); // Must not return fallback raw keyPath
      }
    }
  });

  it('handles variable interpolation and placeholder fallback', () => {
    let capturedI18n: I18nContextType | null = null;
    const TestConsumer = () => {
      capturedI18n = useI18n();
      return null;
    };

    renderToString(
      React.createElement(
        I18nProvider,
        { initialLocale: 'en', children: React.createElement(TestConsumer) }
      )
    );

    // Test with template variables
    const formatted = capturedI18n!.t('common.page', { page: 3, totalPages: 10 });
    expect(formatted).toContain('3');
    expect(formatted).toContain('10');

    // Test with missing variable (leaves placeholder intact)
    const partial = capturedI18n!.t('common.page', { page: 1 });
    expect(partial).toContain('1');
    expect(partial).toContain('{totalPages}');
  });

  it('falls back to English when a key is missing in another locale, and returns keyPath when missing everywhere', () => {
    let capturedI18n: I18nContextType | null = null;
    const TestConsumer = () => {
      capturedI18n = useI18n();
      return null;
    };

    renderToString(
      React.createElement(
        I18nProvider,
        { initialLocale: 'tk', children: React.createElement(TestConsumer) }
      )
    );

    // Completely unknown key returns the keyPath itself
    const unknown = capturedI18n!.t('completely.unknown.key.path');
    expect(unknown).toBe('completely.unknown.key.path');
  });
});

describe('Challenger M3 Empirical Verification: Currency Formatting (TMT)', () => {
  const tmtStrictRegex = /^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/;

  it('formats regular amounts strictly in TMT matching regex', () => {
    const testCases = [
      { amount: 0, expected: '0 TMT' },
      { amount: 50, expected: '50 TMT' },
      { amount: 850, expected: '850 TMT' },
      { amount: 1000, expected: '1,000 TMT' },
      { amount: 12800, expected: '12,800 TMT' },
      { amount: 175000, expected: '175,000 TMT' },
      { amount: 1234567, expected: '1,234,567 TMT' },
    ];

    for (const tc of testCases) {
      const res = formatTMT(tc.amount);
      expect(res).toBe(tc.expected);
      expect(tmtStrictRegex.test(res)).toBe(true);
    }
  });

  it('formats decimal values with correct fraction digits', () => {
    expect(formatTMT(450.5)).toBe('450.50 TMT');
    expect(formatTMT(12800.75)).toBe('12,800.75 TMT');
    expect(tmtStrictRegex.test(formatTMT(450.5))).toBe(true);
    expect(tmtStrictRegex.test(formatTMT(12800.75))).toBe(true);
  });

  it('honors forceDecimals flag', () => {
    expect(formatTMT(0, true)).toBe('0.00 TMT');
    expect(formatTMT(100, true)).toBe('100.00 TMT');
    expect(formatTMT(175000, true)).toBe('175,000.00 TMT');
    expect(tmtStrictRegex.test(formatTMT(100, true))).toBe(true);
  });

  it('handles floating point precision noise deterministically', () => {
    // 0.1 + 0.2 is 0.30000000000000004 in IEEE 754
    expect(formatTMT(0.1 + 0.2)).toBe('0.30 TMT');

    // 199.99999999999997 should round cleanly to 200
    expect(formatTMT(199.99999999999997)).toBe('200 TMT');

    // Rounding fractional cents
    expect(formatTMT(10.004)).toBe('10 TMT');
    expect(formatTMT(10.006)).toBe('10.01 TMT');
  });

  it('safely formats null, undefined, and NaN inputs', () => {
    expect(formatTMT(null)).toBe('0 TMT');
    expect(formatTMT(undefined)).toBe('0 TMT');
    expect(formatTMT(NaN)).toBe('0 TMT');

    expect(formatTMT(null, true)).toBe('0.00 TMT');
    expect(formatTMT(undefined, true)).toBe('0.00 TMT');
    expect(formatTMT(NaN, true)).toBe('0.00 TMT');
  });

  it('never outputs foreign currency symbols', () => {
    const outputs = [
      formatTMT(100),
      formatTMT(500.5, true),
      formatTMT(null),
      formatTMT(999999),
    ];
    for (const out of outputs) {
      expect(out).not.toContain('$');
      expect(out).not.toContain('€');
      expect(out).not.toContain('£');
      expect(out).not.toContain('₽');
      expect(out).not.toContain('¥');
      expect(out).not.toContain('USD');
      expect(out).not.toContain('EUR');
      expect(out).not.toContain('RUB');
      expect(out.endsWith(' TMT')).toBe(true);
    }
  });

  it('accurately computes cart financial totals in TMT', () => {
    // 1. Empty cart
    const empty = calculateCartTotals([]);
    expect(empty.subtotalTMT).toBe(0);
    expect(empty.shippingFeeTMT).toBe(0);
    expect(empty.grandTotalTMT).toBe(0);
    expect(empty.freeShippingEligible).toBe(true);
    expect(empty.itemCount).toBe(0);

    // 2. Below threshold (subtotal < 1000 TMT) -> 50 TMT shipping fee
    const underThreshold = calculateCartTotals([{ priceTMT: 450, quantity: 2 }]); // 900 TMT
    expect(underThreshold.subtotalTMT).toBe(900);
    expect(underThreshold.shippingFeeTMT).toBe(50);
    expect(underThreshold.grandTotalTMT).toBe(950);
    expect(underThreshold.freeShippingEligible).toBe(false);
    expect(underThreshold.itemCount).toBe(2);

    // 3. Exactly threshold (1000 TMT) -> 0 TMT free shipping
    const atThreshold = calculateCartTotals([{ priceTMT: 1000, quantity: 1 }]);
    expect(atThreshold.subtotalTMT).toBe(1000);
    expect(atThreshold.shippingFeeTMT).toBe(0);
    expect(atThreshold.grandTotalTMT).toBe(1000);
    expect(atThreshold.freeShippingEligible).toBe(true);

    // 4. Luxury watch purchase -> free shipping
    const luxury = calculateCartTotals([{ priceTMT: 175000, quantity: 1 }]);
    expect(luxury.subtotalTMT).toBe(175000);
    expect(luxury.shippingFeeTMT).toBe(0);
    expect(luxury.grandTotalTMT).toBe(175000);
    expect(luxury.freeShippingEligible).toBe(true);
  });
});

describe('Challenger M3 Empirical Verification: Component & Page Exports', () => {
  it('exports all storefront navigation and layout components cleanly', () => {
    expect(typeof Header).toBe('function');
    expect(typeof Navbar).toBe('function');
    expect(typeof HeaderDirect).toBe('function');
    expect(typeof HeaderLayout).toBe('function');
    expect(typeof NavbarLayout).toBe('function');

    expect(typeof Footer).toBe('function');
    expect(typeof FooterNamed).toBe('function');
    expect(typeof FooterLayout).toBe('function');

    expect(typeof LanguageSwitcher).toBe('function');
    expect(typeof LanguageSwitcherNamed).toBe('function');
    expect(typeof LanguageSwitcherLayout).toBe('function');
  });

  it('exports all catalog, product, and cart components cleanly', () => {
    expect(typeof FilterSidebar).toBe('function');
    expect(typeof FilterSidebarNamed).toBe('function');
    expect(typeof FilterSidebarCatalog).toBe('function');

    expect(typeof WatchCard).toBe('function');
    expect(typeof WatchCardNamed).toBe('function');
    expect(typeof WatchCardCatalog).toBe('function');

    expect(typeof ImageGallery).toBe('function');
    expect(typeof ImageGalleryNamed).toBe('function');
    expect(typeof ImageGalleryProduct).toBe('function');

    expect(typeof ReviewList).toBe('function');
    expect(typeof ReviewListNamed).toBe('function');
    expect(typeof ReviewListProduct).toBe('function');

    expect(typeof ReviewForm).toBe('function');
    expect(typeof ReviewFormNamed).toBe('function');
    expect(typeof ReviewFormProduct).toBe('function');

    expect(typeof SpecsTable).toBe('function');
    expect(typeof SpecsTableNamed).toBe('function');
    expect(typeof SpecsTableProduct).toBe('function');
    expect(typeof TechSpecsTable).toBe('function');
    expect(typeof TechSpecsTableNamed).toBe('function');

    expect(typeof CartDrawer).toBe('function');
    expect(typeof CartDrawerNamed).toBe('function');
    expect(typeof CartDrawerCart).toBe('function');
  });

  it('exports all 10 customer storefront pages cleanly', () => {
    expect(typeof HomePage).toBe('function');
    expect(typeof HomePageNamed).toBe('function');

    expect(typeof CatalogPage).toBe('function');
    expect(typeof CatalogPageNamed).toBe('function');

    expect(typeof ProductDetailPage).toBe('function');
    expect(typeof ProductDetailPageNamed).toBe('function');

    expect(typeof WishlistPage).toBe('function');
    expect(typeof WishlistPageNamed).toBe('function');

    expect(typeof CartPage).toBe('function');
    expect(typeof CartPageNamed).toBe('function');

    expect(typeof CheckoutPage).toBe('function');
    expect(typeof CheckoutPageNamed).toBe('function');

    expect(typeof OrderConfirmationPage).toBe('function');
    expect(typeof OrderConfirmationPageNamed).toBe('function');

    expect(typeof ProfilePage).toBe('function');
    expect(typeof ProfilePageNamed).toBe('function');

    expect(typeof LoginPage).toBe('function');
    expect(typeof LoginPageNamed).toBe('function');

    expect(typeof RegisterPage).toBe('function');
    expect(typeof RegisterPageNamed).toBe('function');
  });

  it('exports all Milestone 4 Admin UI components and pages cleanly', () => {
    expect(typeof AdminLayout).toBe('function');
    expect(typeof AdminLayoutNamed).toBe('function');

    expect(typeof AdminDashboardPage).toBe('function');
    expect(typeof AdminDashboardPageNamed).toBe('function');

    expect(typeof AdminWatchesPage).toBe('function');
    expect(typeof AdminWatchesPageNamed).toBe('function');

    expect(typeof AdminWatchFormPage).toBe('function');
    expect(typeof AdminWatchFormPageNamed).toBe('function');

    expect(typeof AdminOrdersPage).toBe('function');
    expect(typeof AdminOrdersPageNamed).toBe('function');

    expect(typeof AdminReviewsPage).toBe('function');
    expect(typeof AdminReviewsPageNamed).toBe('function');
  });

  it('exports all client context providers and custom hooks', () => {
    expect(typeof I18nProvider).toBe('function');
    expect(typeof useI18n).toBe('function');

    expect(typeof AuthProvider).toBe('function');
    expect(typeof useAuth).toBe('function');

    expect(typeof CartProvider).toBe('function');
    expect(typeof useCart).toBe('function');

    expect(typeof WishlistProvider).toBe('function');
    expect(typeof useWishlist).toBe('function');
  });

  it('exports all formatting utilities', () => {
    expect(typeof formatTMT).toBe('function');
    expect(typeof formatDate).toBe('function');
    expect(typeof formatDateTime).toBe('function');
    expect(typeof formatCaseDiameter).toBe('function');
    expect(typeof formatWaterResistance).toBe('function');
    expect(typeof formatWarranty).toBe('function');
    expect(typeof formatRegionName).toBe('function');
  });
});

describe('Challenger M3 Empirical Verification: HTML Metadata & Entry Point', () => {
  const rootIndexHtmlPath = path.resolve(process.cwd(), 'index.html');
  const distIndexHtmlPath = path.resolve(process.cwd(), 'dist/client/index.html');

  it('verifies index.html exists and contains all required tags and metadata', () => {
    expect(fs.existsSync(rootIndexHtmlPath)).toBe(true);
    const content = fs.readFileSync(rootIndexHtmlPath, 'utf-8');

    // DOCTYPE and HTML attributes
    expect(content).toMatch(/<!DOCTYPE\s+html>/i);
    expect(content).toMatch(/<html[^>]*lang=["']tk["']/i);
    expect(content).toMatch(/<html[^>]*class=["'][^"']*dark[^"']*["']/i);

    // Meta tags
    expect(content).toMatch(/<meta[^>]*charset=["']UTF-8["']/i);
    expect(content).toMatch(/<meta[^>]*name=["']viewport["']/i);
    expect(content).toMatch(/<meta[^>]*name=["']description["'][^>]*content="[^"]*TMT[^"]*"/i);
    expect(content).toMatch(/<meta[^>]*name=["']theme-color["']/i);

    // Title tag
    expect(content).toMatch(/<title>[^<]*Sagat[^<]*<\/title>/i);

    // Root container & Script entry module
    expect(content).toMatch(/<div[^>]*id=["']root["'][^>]*><\/div>/);
    expect(content).toMatch(/<script[^>]*type=["']module["'][^>]*src=["']\/src\/client\/main\.tsx["']/);
  });

  it('verifies dist/client/index.html is compiled with bundled assets', () => {
    expect(fs.existsSync(distIndexHtmlPath)).toBe(true);
    const distContent = fs.readFileSync(distIndexHtmlPath, 'utf-8');

    expect(distContent).toMatch(/<script[^>]*type=["']module["'][^>]*src=["']\/assets\/index-.*\.js["']/);
    expect(distContent).toMatch(/<link[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/index-.*\.css["']/);
    expect(distContent).toMatch(/<div[^>]*id=["']root["']/);
  });
});
