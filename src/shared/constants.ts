/**
 * Sagat Horological E-Commerce Platform
 * Platform Constants, Configuration & Monetary Formatters
 * Location: src/shared/constants.ts
 */

import {
  SupportedLocale,
  MovementType,
  CrystalType,
  StrapMaterial,
  WatchCategory,
  GenderTarget,
  OrderStatus,
  PaymentMethod,
  SortOption,
} from './types';

// ============================================================================
// 1. Localization Constants
// ============================================================================

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['tk', 'ru', 'en'] as const;
export const DEFAULT_LOCALE: SupportedLocale = 'tk';
export const FALLBACK_LOCALE: SupportedLocale = 'en';

export const LOCALE_METADATA: Record<SupportedLocale, { nativeName: string; englishName: string; flag: string }> = {
  tk: { nativeName: 'Türkmençe', englishName: 'Turkmen', flag: '🇹🇲' },
  ru: { nativeName: 'Русский', englishName: 'Russian', flag: '🇷🇺' },
  en: { nativeName: 'English', englishName: 'English', flag: '🇬🇧' },
};

// ============================================================================
// 2. Currency & Financial Parameters (Turkmenistani Manat - TMT)
// ============================================================================

export const CURRENCY_CODE = 'TMT' as const;
export const CURRENCY_SYMBOL = 'TMT' as const;
export const CURRENCY_NAME = 'Turkmenistani Manat' as const;

/**
 * Free shipping threshold: 1,000.00 TMT.
 * Orders equal to or above 1,000 TMT receive free courier delivery across Turkmenistan.
 * Orders below 1,000 TMT incur a 50.00 TMT standard shipping fee.
 */
export const FREE_SHIPPING_THRESHOLD_TMT = 1000;
export const STANDARD_SHIPPING_FEE_TMT = 50;

/**
 * Low stock threshold: When watch stockCount <= 3, display warning badge
 * on PDP and include in Admin low-stock alert metrics.
 */
export const LOW_STOCK_THRESHOLD = 3;

/**
 * Order reference prefix for customer communication and invoice tracking.
 * Format: SAGAT-XXXXXX (e.g. SAGAT-482910)
 */
export const ORDER_REFERENCE_PREFIX = 'SAGAT-';

// ============================================================================
// 3. Horological Catalog Attribute Lists
// ============================================================================

export const WATCH_CATEGORIES: readonly WatchCategory[] = ['LUXURY', 'SPORTS', 'DRESS', 'DAILY'] as const;
export const MOVEMENT_TYPES: readonly MovementType[] = ['AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR'] as const;
export const CRYSTAL_TYPES: readonly CrystalType[] = ['SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC'] as const;
export const STRAP_MATERIALS: readonly StrapMaterial[] = ['LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC'] as const;
export const GENDER_TARGETS: readonly GenderTarget[] = ['MEN', 'WOMEN', 'UNISEX'] as const;

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'PENDING',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

export const PAYMENT_METHODS: readonly PaymentMethod[] = ['COD', 'CARD'] as const;

export const SORT_OPTIONS: readonly { value: SortOption; labelKey: string }[] = [
  { value: 'newest', labelKey: 'catalog.sortNewest' },
  { value: 'price_asc', labelKey: 'catalog.sortPriceAsc' },
  { value: 'price_desc', labelKey: 'catalog.sortPriceDesc' },
  { value: 'rating', labelKey: 'catalog.sortRating' },
] as const;

// ============================================================================
// 4. Regional Delivery Destinations in Turkmenistan
// ============================================================================

export interface TurkmenistanRegion {
  id: string;
  nameEn: string;
  nameTk: string;
  nameRu: string;
}

export const TURKMENISTAN_REGIONS: readonly TurkmenistanRegion[] = [
  { id: 'ashgabat', nameEn: 'Ashgabat City', nameTk: 'Aşgabat şäheri', nameRu: 'г. Ашхабад' },
  { id: 'ahal', nameEn: 'Ahal Velayat (Arkadag / Anau)', nameTk: 'Ahal welaýaty (Arkadag / Änew)', nameRu: 'Ахалский велаят (г. Аркадаг / Аннау)' },
  { id: 'balkan', nameEn: 'Balkanabat / Turkmenbashi (Balkan)', nameTk: 'Balkanabat / Türkmenbaşy (Balkan welaýaty)', nameRu: 'г. Балканабат / Туркменбаши (Балканский велаят)' },
  { id: 'dashoguz', nameEn: 'Dashoguz Velayat', nameTk: 'Daşoguz welaýaty', nameRu: 'Дашогузский велаят' },
  { id: 'lebap', nameEn: 'Turkmenabat (Lebap)', nameTk: 'Türkmenabat (Lebap welaýaty)', nameRu: 'г. Туркменабат (Лебапский велаят)' },
  { id: 'mary', nameEn: 'Mary Velayat', nameTk: 'Mary welaýaty', nameRu: 'Марыйский велаят' },
] as const;

// ============================================================================
// 5. Monetary Formatting & Calculation Utilities
// ============================================================================

/**
 * Standardized formatter for Turkmenistani Manat (TMT).
 * Formats numbers with comma thousands separators and suffixes ' TMT'.
 * Guards against floating-point precision noise.
 *
 * Examples:
 *   formatTMT(175000) => "175,000 TMT"
 *   formatTMT(175000, true) => "175,000.00 TMT"
 *   formatTMT(480.5) => "480.50 TMT"
 *   formatTMT(0) => "0 TMT"
 *   formatTMT(NaN) => "0 TMT"
 */
export function formatTMT(amount: number | null | undefined, forceDecimals: boolean = false): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return forceDecimals ? '0.00 TMT' : '0 TMT';
  }

  // Prevent floating point drift (e.g. 199.99999999999997 -> 200.00)
  const clean = Math.round(Number(amount) * 100) / 100;
  const hasDecimals = clean % 1 !== 0;

  return (
    clean.toLocaleString('en-US', {
      minimumFractionDigits: forceDecimals || hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    }) + ' TMT'
  );
}

/**
 * Computes shopping cart financial totals deterministically.
 */
export function calculateCartTotals(items: { priceTMT: number; quantity: number }[]): {
  subtotalTMT: number;
  shippingFeeTMT: number;
  grandTotalTMT: number;
  freeShippingEligible: boolean;
  itemCount: number;
} {
  const subtotalRaw = items.reduce((acc, item) => {
    const qty = Math.max(0, Math.floor(item.quantity || 0));
    const price = Math.max(0, item.priceTMT || 0);
    return acc + price * qty;
  }, 0);

  const subtotalTMT = Math.round(subtotalRaw * 100) / 100;
  const itemCount = items.reduce((acc, item) => acc + Math.max(0, Math.floor(item.quantity || 0)), 0);

  const freeShippingEligible = subtotalTMT >= FREE_SHIPPING_THRESHOLD_TMT || itemCount === 0;
  const shippingFeeTMT = itemCount === 0 ? 0 : freeShippingEligible ? 0 : STANDARD_SHIPPING_FEE_TMT;
  const grandTotalTMT = Math.round((subtotalTMT + shippingFeeTMT) * 100) / 100;

  return {
    subtotalTMT,
    shippingFeeTMT,
    grandTotalTMT,
    freeShippingEligible,
    itemCount,
  };
}

/**
 * Generates an authentic unique order reference in the format SAGAT-XXXXXX.
 */
export function generateOrderReference(): string {
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `${ORDER_REFERENCE_PREFIX}${randomSuffix}`;
}
