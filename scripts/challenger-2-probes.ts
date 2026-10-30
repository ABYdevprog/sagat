import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { I18nProvider, useI18n } from '../src/client/context/I18nContext';
import { AuthProvider } from '../src/client/context/AuthContext';
import { CartProvider } from '../src/client/context/CartContext';
import { WishlistProvider } from '../src/client/context/WishlistContext';

import {
  SupportedLocale,
  Watch,
  CartItem,
  Review,
} from '../src/shared/types';
import {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  FREE_SHIPPING_THRESHOLD_TMT,
  STANDARD_SHIPPING_FEE_TMT,
  LOW_STOCK_THRESHOLD,
  calculateCartTotals,
} from '../src/shared/constants';
import { formatTMT, formatDate, formatDateTime } from '../src/client/utils/formatters';

import enDict from '../src/shared/i18n/en.json';
import tkDict from '../src/shared/i18n/tk.json';
import ruDict from '../src/shared/i18n/ru.json';

import Header from '../src/client/components/Header';
import Footer from '../src/client/components/Footer';
import LanguageSwitcher from '../src/client/components/LanguageSwitcher';
import CartDrawer from '../src/client/components/CartDrawer';
import FilterSidebar from '../src/client/components/FilterSidebar';
import WatchCard from '../src/client/components/WatchCard';
import SpecsTable from '../src/client/components/SpecsTable';
import ReviewList from '../src/client/components/ReviewList';
import ReviewForm from '../src/client/components/ReviewForm';
import HomePage from '../src/client/pages/HomePage';
import CatalogPage from '../src/client/pages/CatalogPage';
import CartPage from '../src/client/pages/CartPage';
import CheckoutPage from '../src/client/pages/CheckoutPage';
import OrderConfirmationPage from '../src/client/pages/OrderConfirmationPage';
import WishlistPage from '../src/client/pages/WishlistPage';
import ProfilePage from '../src/client/pages/ProfilePage';
import LoginPage from '../src/client/pages/LoginPage';
import RegisterPage from '../src/client/pages/RegisterPage';

const mockWatch: Watch = {
  id: 'watch-probe-1',
  modelName: 'Submariner Date',
  brand: 'Rolex',
  referenceNumber: '126610LN',
  category: 'SPORTS',
  gender: 'MEN',
  priceTMT: 185000,
  originalPriceTMT: 195000,
  stockCount: 2,
  isFeatured: true,
  descriptionTk: 'Rolex Submariner mehaniki sagat, taryhy çuňluklara çümýän suw geçirmeýän professional gural.',
  descriptionRu: 'Rolex Submariner механические часы для дайвинга с высокой точностью.',
  descriptionEn: 'Rolex Submariner mechanical watch with high precision water resistance.',
  caseDiameter: 41,
  caseThickness: 12.3,
  lugWidth: 20,
  waterResistanceATM: 30,
  waterResistanceMeters: 300,
  dialColor: 'Black',
  crystalType: 'SAPPHIRE',
  movement: 'AUTOMATIC',
  caliber: '3235',
  powerReserve: '70 hours',
  caseMaterial: 'Oystersteel',
  caseback: 'Solid',
  bezelType: 'Cerachrom',
  strapMaterial: 'STEEL',
  strapColor: 'Silver',
  claspType: 'Oysterlock',
  functions: ['Date', 'Hour', 'Minute', 'Seconds'],
  warrantyYears: 5,
  countryOfOrigin: 'Switzerland',
  imageUrls: ['https://example.com/sub.jpg'],
  thumbnailUrl: 'https://example.com/sub_thumb.jpg',
  averageRating: 4.95,
  reviewCount: 28,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function renderWithProviders(ui: React.ReactElement, locale: SupportedLocale = 'tk'): string {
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

let passedTests = 0;
let failedTests = 0;

function assert(desc: string, condition: boolean, details?: string) {
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${desc}`);
  } else {
    failedTests++;
    console.error(`[FAIL] ${desc}${details ? ' - ' + details : ''}`);
  }
}

console.log('=== EMPIRICAL ADVERSARIAL CHALLENGER PROBES ===\n');

// 1. Language switching & Cart boundary conditions
console.log('--- 1. Cart Boundary & Language Switching ---');
{
  const emptyCartTotals = calculateCartTotals([]);
  assert('Empty cart subtotal is 0', emptyCartTotals.subtotalTMT === 0);
  assert('Empty cart shipping is 0', emptyCartTotals.shippingFeeTMT === 0);
  assert('Empty cart grandTotal is 0', emptyCartTotals.grandTotalTMT === 0);
  assert('Empty cart itemCount is 0', emptyCartTotals.itemCount === 0);

  const thresholdMinusOne = calculateCartTotals([{ priceTMT: 999, quantity: 1 }]);
  assert('Subtotal 999 pays standard shipping (50)', thresholdMinusOne.shippingFeeTMT === 50);
  assert('Subtotal 999 grand total is 1049', thresholdMinusOne.grandTotalTMT === 1049);
  assert('Subtotal 999 freeShippingEligible is false', thresholdMinusOne.freeShippingEligible === false);

  const exactThreshold = calculateCartTotals([{ priceTMT: 1000, quantity: 1 }]);
  assert('Subtotal 1000 qualifies for free shipping', exactThreshold.shippingFeeTMT === 0);
  assert('Subtotal 1000 freeShippingEligible is true', exactThreshold.freeShippingEligible === true);
  assert('Subtotal 1000 grand total is 1000', exactThreshold.grandTotalTMT === 1000);

  // Cart render in TK
  const cartTk = renderWithProviders(React.createElement(CartPage), 'tk');
  assert('CartPage in TK contains empty message', cartTk.includes(tkDict.cart.empty));
  assert('CartPage in TK contains start shopping button', cartTk.includes(tkDict.cart.startShopping));
  assert('CartPage in TK does not contain English "Your cart is empty"', !cartTk.includes('Your cart is empty'));

  // Cart render in RU
  const cartRu = renderWithProviders(React.createElement(CartPage), 'ru');
  assert('CartPage in RU contains empty message', cartRu.includes(ruDict.cart.empty));
  assert('CartPage in RU contains start shopping button', cartRu.includes(ruDict.cart.startShopping));
  assert('CartPage in RU does not contain English "Your cart is empty"', !cartRu.includes('Your cart is empty'));
}

// 2. Zero-inventory & Stock boundary conditions
console.log('\n--- 2. Zero-inventory & Stock Boundary Conditions ---');
{
  const zeroStockWatch = { ...mockWatch, stockCount: 0 };
  const cardZeroTk = renderWithProviders(React.createElement(WatchCard, { watch: zeroStockWatch }), 'tk');
  assert('WatchCard zero stock renders "Gorda ýok" in TK', cardZeroTk.includes(tkDict.common.outOfStock));
  assert('WatchCard zero stock does NOT render English "Out of stock" in TK', !cardZeroTk.includes('Out of stock'));

  const cardZeroRu = renderWithProviders(React.createElement(WatchCard, { watch: zeroStockWatch }), 'ru');
  assert('WatchCard zero stock renders "Нет в наличии" in RU', cardZeroRu.includes(ruDict.common.outOfStock));
  assert('WatchCard zero stock does NOT render English "Out of stock" in RU', !cardZeroRu.includes('Out of stock'));

  // Low stock = 2
  const lowStockWatch = { ...mockWatch, stockCount: 2 };
  const cardLowTk = renderWithProviders(React.createElement(WatchCard, { watch: lowStockWatch }), 'tk');
  const expectedLowTk = tkDict.common.lowStock.replace('{count}', '2');
  assert('WatchCard low stock renders interpolated warning in TK', cardLowTk.includes(expectedLowTk));

  const cardLowRu = renderWithProviders(React.createElement(WatchCard, { watch: lowStockWatch }), 'ru');
  const expectedLowRu = ruDict.common.lowStock.replace('{count}', '2');
  assert('WatchCard low stock renders interpolated warning in RU', cardLowRu.includes(expectedLowRu));

  // In stock = 10
  const normalStockWatch = { ...mockWatch, stockCount: 10 };
  const cardNormalTk = renderWithProviders(React.createElement(WatchCard, { watch: normalStockWatch }), 'tk');
  assert('WatchCard normal stock renders "Gorda bar" in TK', cardNormalTk.includes(tkDict.common.inStock));

  const cardNormalRu = renderWithProviders(React.createElement(WatchCard, { watch: normalStockWatch }), 'ru');
  assert('WatchCard normal stock renders "В наличии" in RU', cardNormalRu.includes(ruDict.common.inStock));
}

// 3. Format & Diacritics rendering in Turkmen and Cyrillic Russian
console.log('\n--- 3. Formatters & Diacritics Rendering ---');
{
  // formatTMT
  const priceFormatted = formatTMT(185000);
  assert('formatTMT formats 185000 with spaces and TMT', priceFormatted === '185 000 TMT');

  const zeroFormatted = formatTMT(0);
  assert('formatTMT formats 0 correctly', zeroFormatted === '0 TMT');

  // Diacritics in tk.json
  const allTkStr = JSON.stringify(tkDict);
  const tkChars = ['ä', 'ň', 'ö', 'ş', 'ü', 'ý', 'ž'];
  for (const c of tkChars) {
    const matches = (allTkStr.match(new RegExp(c, 'gi')) || []).length;
    assert(`Turkmen letter '${c}' is present in tk.json (count: ${matches})`, matches > 0);
  }

  // Ensure no Unicode replacement mojibake in tk.json or ru.json
  assert('tk.json has no \\uFFFD replacement characters', !allTkStr.includes('\uFFFD'));
  assert('tk.json has no unescaped HTML entities (&#...)', !allTkStr.includes('&#'));

  const allRuStr = JSON.stringify(ruDict);
  const cyrillicMatches = (allRuStr.match(/[\u0400-\u04FF]/g) || []).length;
  assert(`ru.json has extensive Cyrillic characters (count: ${cyrillicMatches})`, cyrillicMatches > 2000);
  assert('ru.json has no \\uFFFD replacement characters', !allRuStr.includes('\uFFFD'));
}

// 4. Fallback Immunity Probes (No component falls back to English in TK or RU)
console.log('\n--- 4. Fallback Immunity Probes ---');
{
  const tkKeys = getDeepKeys(tkDict);
  let tkFallbackLeaks = 0;
  for (const k of tkKeys) {
    const tkVal = String(getDeepValue(tkDict, k));
    const enVal = String(getDeepValue(enDict, k));
    // If tkVal equals enVal, verify if it's an allowed identical proper noun / symbol
    if (tkVal === enVal) {
      const isAllowedSame = (
        /^[0-9\s.,+/%$€£\(\)\-_:•©–—&;*#|<>=\[\]{}]+$/.test(tkVal) ||
        ['SAGAT', 'Rolex', 'Omega', 'Cartier', 'Seiko', 'Grand Seiko', 'Tissot', 'Casio', 'Patek Philippe', 'Audemars Piguet', 'TMT', 'USD', 'Ref.', 'mm', 'm', 'g', 'kg', 'concierge@sagat.tm'].includes(tkVal) ||
        k.includes('brand') || k.includes('Email') || k.includes('phone')
      );
      if (!isAllowedSame) {
        // Some shared international terms like 'OK', 'Email', 'VIP', 'PIN', 'CVV', 'CVC', 'SMS'
        const shortTerms = ['OK', 'Email', 'VIP', 'PIN', 'CVV', 'CVC', 'SMS', 'Altyn Asyr'];
        if (!shortTerms.includes(tkVal)) {
          tkFallbackLeaks++;
          console.warn(`Potential TK->EN leak at key: ${k} ("${tkVal}")`);
        }
      }
    }
  }
  assert('Zero suspicious TK translation leaks defaulting to English', tkFallbackLeaks === 0);

  // RU Cyrillic script check: almost every RU value should contain Cyrillic
  let ruNonCyrillic = 0;
  for (const k of tkKeys) {
    const ruVal = String(getDeepValue(ruDict, k));
    const isAllowedNonCyrillic = (
      /^[0-9\s.,+/%$€£\(\)\-_:•©–—&;*#|<>=\[\]{}]+$/.test(ruVal) ||
      ['SAGAT', 'Rolex', 'Omega', 'Cartier', 'Seiko', 'Grand Seiko', 'Tissot', 'Casio', 'Patek Philippe', 'Audemars Piguet', 'TMT', 'USD', 'Ref.', 'mm', 'm', 'g', 'kg', 'concierge@sagat.tm'].includes(ruVal) ||
      k.includes('brand') || k.includes('Email') || k.includes('phone') || ['OK', 'Email', 'VIP', 'PIN', 'CVV', 'CVC', 'SMS', 'Altyn Asyr'].includes(ruVal)
    );
    if (!isAllowedNonCyrillic && !/[\u0400-\u04FF]/.test(ruVal)) {
      ruNonCyrillic++;
      console.warn(`RU key missing Cyrillic: ${k} ("${ruVal}")`);
    }
  }
  assert('Zero RU translations missing Cyrillic text', ruNonCyrillic === 0);
}

// 5. Accessibility key defect probe
console.log('\n--- 5. Accessibility Key Probe ---');
{
  const missingInDicts = (
    getDeepValue(enDict, 'common.selectLanguage') === undefined &&
    getDeepValue(tkDict, 'common.selectLanguage') === undefined &&
    getDeepValue(ruDict, 'common.selectLanguage') === undefined
  );
  assert(
    'PROBE CONFIRMS DEFECT: common.selectLanguage used in LanguageSwitcher.tsx is missing from dictionaries',
    missingInDicts
  );

  const switcherHtmlTk = renderWithProviders(React.createElement(LanguageSwitcher), 'tk');
  const hasRawKeyAriaLabel = switcherHtmlTk.includes('aria-label="common.selectLanguage"');
  assert(
    'LanguageSwitcher renders raw unmapped key "common.selectLanguage" in aria-label attribute',
    hasRawKeyAriaLabel
  );
}

console.log(`\n=== PROBE SUMMARY ===`);
console.log(`Total probes executed: ${passedTests + failedTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);
