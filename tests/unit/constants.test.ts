import { describe, it, expect } from 'vitest';
import {
  formatTMT,
  calculateCartTotals,
  generateOrderReference,
  FREE_SHIPPING_THRESHOLD_TMT,
  STANDARD_SHIPPING_FEE_TMT,
  LOW_STOCK_THRESHOLD,
  ORDER_REFERENCE_PREFIX,
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  WATCH_CATEGORIES,
  MOVEMENT_TYPES,
  CRYSTAL_TYPES,
  STRAP_MATERIALS,
  TURKMENISTAN_REGIONS,
} from '../../src/shared/constants';

describe('TMT Currency Formatter', () => {
  it('formats large integers with comma separators', () => {
    expect(formatTMT(175000)).toBe('175,000 TMT');
    expect(formatTMT(420000)).toBe('420,000 TMT');
  });

  it('formats with forceDecimals correctly', () => {
    expect(formatTMT(175000, true)).toBe('175,000.00 TMT');
    expect(formatTMT(0, true)).toBe('0.00 TMT');
  });

  it('formats fractional prices correctly', () => {
    expect(formatTMT(480.5)).toBe('480.50 TMT');
    expect(formatTMT(1250.75)).toBe('1,250.75 TMT');
  });

  it('handles null, undefined, and NaN gracefully', () => {
    expect(formatTMT(null as any)).toBe('0 TMT');
    expect(formatTMT(undefined as any)).toBe('0 TMT');
    expect(formatTMT(NaN)).toBe('0 TMT');
    expect(formatTMT(null as any, true)).toBe('0.00 TMT');
  });

  it('guards against floating point precision noise', () => {
    expect(formatTMT(199.99999999999997)).toBe('200 TMT');
  });
});

describe('Cart Calculation Engine', () => {
  it('applies standard shipping fee for orders below 1,000 TMT', () => {
    const items = [{ priceTMT: 480, quantity: 1 }];
    const totals = calculateCartTotals(items);
    expect(totals.subtotalTMT).toBe(480);
    expect(totals.shippingFeeTMT).toBe(STANDARD_SHIPPING_FEE_TMT);
    expect(totals.grandTotalTMT).toBe(530);
    expect(totals.freeShippingEligible).toBe(false);
    expect(totals.itemCount).toBe(1);
  });

  it('provides free shipping for orders at or exceeding 1,000 TMT', () => {
    const items = [{ priceTMT: 480, quantity: 3 }]; // 1,440 TMT
    const totals = calculateCartTotals(items);
    expect(totals.subtotalTMT).toBe(1440);
    expect(totals.shippingFeeTMT).toBe(0);
    expect(totals.grandTotalTMT).toBe(1440);
    expect(totals.freeShippingEligible).toBe(true);
    expect(totals.itemCount).toBe(3);
  });

  it('handles exact 1,000 TMT boundary for free shipping', () => {
    const items = [{ priceTMT: 1000, quantity: 1 }];
    const totals = calculateCartTotals(items);
    expect(totals.subtotalTMT).toBe(1000);
    expect(totals.shippingFeeTMT).toBe(0);
    expect(totals.grandTotalTMT).toBe(1000);
    expect(totals.freeShippingEligible).toBe(true);
  });

  it('returns 0 for empty cart', () => {
    const totals = calculateCartTotals([]);
    expect(totals.subtotalTMT).toBe(0);
    expect(totals.shippingFeeTMT).toBe(0);
    expect(totals.grandTotalTMT).toBe(0);
    expect(totals.itemCount).toBe(0);
    expect(totals.freeShippingEligible).toBe(true);
  });

  it('safely handles items with zero or negative quantities', () => {
    const items = [
      { priceTMT: 500, quantity: -2 },
      { priceTMT: 500, quantity: 0 },
    ];
    const totals = calculateCartTotals(items);
    expect(totals.subtotalTMT).toBe(0);
    expect(totals.itemCount).toBe(0);
  });
});

describe('Order Reference Generator', () => {
  it('generates SAGAT-XXXXXX format with 6 digits', () => {
    const ref = generateOrderReference();
    expect(ref).toMatch(/^SAGAT-\d{6}$/);
    expect(ref.startsWith(ORDER_REFERENCE_PREFIX)).toBe(true);
  });

  it('generates distinct references on successive calls', () => {
    const ref1 = generateOrderReference();
    const ref2 = generateOrderReference();
    expect(ref1).not.toBe(ref2);
  });
});

describe('Platform Constants Verification', () => {
  it('verifies core platform parameters', () => {
    expect(FREE_SHIPPING_THRESHOLD_TMT).toBe(1000);
    expect(STANDARD_SHIPPING_FEE_TMT).toBe(50);
    expect(LOW_STOCK_THRESHOLD).toBe(3);
    expect(SUPPORTED_LOCALES).toEqual(['tk', 'ru', 'en']);
    expect(DEFAULT_LOCALE).toBe('tk');
  });

  it('verifies enum constant arrays have expected horological values', () => {
    expect(WATCH_CATEGORIES).toContain('LUXURY');
    expect(WATCH_CATEGORIES).toContain('SPORTS');
    expect(WATCH_CATEGORIES).toContain('DRESS');
    expect(WATCH_CATEGORIES).toContain('DAILY');

    expect(MOVEMENT_TYPES).toContain('AUTOMATIC');
    expect(MOVEMENT_TYPES).toContain('QUARTZ');
    expect(MOVEMENT_TYPES).toContain('MECHANICAL');
    expect(MOVEMENT_TYPES).toContain('SOLAR');

    expect(CRYSTAL_TYPES).toContain('SAPPHIRE');
    expect(STRAP_MATERIALS).toContain('STEEL');
    expect(STRAP_MATERIALS).toContain('LEATHER');
  });

  it('verifies all 6 Turkmenistan regions are defined with trilingual names', () => {
    expect(TURKMENISTAN_REGIONS.length).toBe(6);
    for (const region of TURKMENISTAN_REGIONS) {
      expect(region.id).toBeTruthy();
      expect(region.nameEn).toBeTruthy();
      expect(region.nameTk).toBeTruthy();
      expect(region.nameRu).toBeTruthy();
    }
  });
});
