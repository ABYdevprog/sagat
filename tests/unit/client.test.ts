import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatTMT,
  formatDate,
  formatDateTime,
  formatCaseDiameter,
  formatWaterResistance,
  formatWarranty,
  formatRegionName,
} from '../../src/client/utils/formatters';
import { getCartSessionId, setAuthToken, clearAuthToken, getAuthToken } from '../../src/client/utils/api';
import enDict from '../../src/shared/i18n/en.json';
import tkDict from '../../src/shared/i18n/tk.json';
import ruDict from '../../src/shared/i18n/ru.json';

describe('Client Horological Formatters', () => {
  it('formats prices strictly in TMT matching e2e regex', () => {
    const tmtRegex = /^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/;

    expect(formatTMT(175000)).toBe('175,000 TMT');
    expect(tmtRegex.test(formatTMT(175000))).toBe(true);

    expect(formatTMT(45000.5)).toBe('45,000.50 TMT');
    expect(tmtRegex.test(formatTMT(45000.5))).toBe(true);

    expect(formatTMT(850)).toBe('850 TMT');
    expect(tmtRegex.test(formatTMT(850))).toBe(true);

    expect(formatTMT(0)).toBe('0 TMT');
    expect(tmtRegex.test(formatTMT(0))).toBe(true);
  });

  it('handles null and undefined amounts safely', () => {
    expect(formatTMT(null)).toBe('0 TMT');
    expect(formatTMT(undefined)).toBe('0 TMT');
  });

  it('formats case diameter with mm unit', () => {
    expect(formatCaseDiameter(40)).toBe('40 mm');
    expect(formatCaseDiameter(42.5)).toBe('42.5 mm');
    expect(formatCaseDiameter(null)).toBe('-');
  });

  it('formats water resistance with ATM and meters', () => {
    expect(formatWaterResistance(30, 300)).toBe('30 ATM (300m)');
    expect(formatWaterResistance(5)).toBe('5 ATM (50m)');
    expect(formatWaterResistance(null)).toBe('-');
  });

  it('formats warranty in trilingual formats', () => {
    expect(formatWarranty(2, 'tk')).toBe('2 ýyl kepillik');
    expect(formatWarranty(5, 'ru')).toBe('5 лет гарантии');
    expect(formatWarranty(1, 'ru')).toBe('1 год гарантии');
    expect(formatWarranty(2, 'en')).toBe('2 years warranty');
    expect(formatWarranty(1, 'en')).toBe('1 year warranty');
    expect(formatWarranty(null)).toBe('-');
  });

  it('formats region names trilingually', () => {
    expect(formatRegionName('ashgabat', 'tk')).toBe('Aşgabat şäheri');
    expect(formatRegionName('ashgabat', 'ru')).toBe('г. Ашхабад');
    expect(formatRegionName('ashgabat', 'en')).toBe('Ashgabat City');

    expect(formatRegionName('mary', 'tk')).toBe('Mary welaýaty');
    expect(formatRegionName('unknown', 'tk')).toBe('unknown');
  });

  it('formats dates safely', () => {
    const iso = '2026-05-15T12:00:00Z';
    expect(formatDate(iso, 'en')).toBeTruthy();
    expect(formatDate(null)).toBe('');
    expect(formatDateTime(iso, 'en')).toBeTruthy();
  });
});

describe('Client API Storage and Session Helpers', () => {
  const store: Record<string, string> = {};
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    (globalThis as any).localStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = String(v);
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {
        Object.keys(store).forEach((k) => delete store[k]);
      },
      key: (i: number) => Object.keys(store)[i] ?? null,
      get length() {
        return Object.keys(store).length;
      },
    };
    (globalThis as any).window = globalThis;
  });

  it('generates and persists guest cart session id', () => {
    const id1 = getCartSessionId();
    expect(id1).toBeTruthy();
    expect(id1.startsWith('guest_')).toBe(true);

    // Successive calls return same id
    const id2 = getCartSessionId();
    expect(id2).toBe(id1);
  });

  it('manages auth tokens in localStorage', () => {
    expect(getAuthToken()).toBeNull();
    setAuthToken('jwt-test-token-xyz');
    expect(getAuthToken()).toBe('jwt-test-token-xyz');
    clearAuthToken();
    expect(getAuthToken()).toBeNull();
  });
});

describe('Trilingual Dictionary Key Parity and Interpolation', () => {
  function getLeaves(obj: Record<string, any>, prefix = ''): string[] {
    let leaves: string[] = [];
    for (const key of Object.keys(obj)) {
      const full = prefix ? `${prefix}.${key}` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        leaves = leaves.concat(getLeaves(obj[key], full));
      } else {
        leaves.push(full);
      }
    }
    return leaves;
  }

  it('has identical keys across en, tk, and ru dictionaries', () => {
    const enKeys = getLeaves(enDict).sort();
    const tkKeys = getLeaves(tkDict).sort();
    const ruKeys = getLeaves(ruDict).sort();

    expect(tkKeys).toEqual(enKeys);
    expect(ruKeys).toEqual(enKeys);
  });

  it('contains no empty strings or undefined keys', () => {
    const checkValues = (dict: Record<string, any>) => {
      for (const [k, v] of Object.entries(dict)) {
        if (typeof v === 'string') {
          expect(v.trim().length).toBeGreaterThan(0);
        } else if (typeof v === 'object' && v !== null) {
          checkValues(v);
        }
      }
    };

    checkValues(enDict);
    checkValues(tkDict);
    checkValues(ruDict);
  });

  it('resolves parameter interpolation correctly', () => {
    const template = 'Only {count} left in our {location} vault!';
    const interpolated = template.replace(/\{(\w+)\}/g, (match, param) => {
      const vars: Record<string, any> = { count: 2, location: 'Ashgabat' };
      return param in vars ? String(vars[param]) : match;
    });

    expect(interpolated).toBe('Only 2 left in our Ashgabat vault!');
  });
});
