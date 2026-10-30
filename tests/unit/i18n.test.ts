import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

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

describe('Trilingual Localization Dictionary Parity', () => {
  const i18nDir = path.resolve(process.cwd(), 'src/shared/i18n');
  const enRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf-8'));
  const tkRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'tk.json'), 'utf-8'));
  const ruRaw = JSON.parse(fs.readFileSync(path.join(i18nDir, 'ru.json'), 'utf-8'));

  const enKeys = getDeepKeys(enRaw).sort();
  const tkKeys = getDeepKeys(tkRaw).sort();
  const ruKeys = getDeepKeys(ruRaw).sort();

  it('should have identical deep key sets across English and Turkmen', () => {
    expect(tkKeys).toEqual(enKeys);
  });

  it('should have identical deep key sets across English and Russian', () => {
    expect(ruKeys).toEqual(enKeys);
  });

  it('should cover all 11 required namespaces', () => {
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
      expect(enRaw).toHaveProperty(ns);
      expect(tkRaw).toHaveProperty(ns);
      expect(ruRaw).toHaveProperty(ns);
    }
  });

  it('should have non-empty string values for all leaf keys', () => {
    for (const key of enKeys) {
      const getVal = (obj: any, pathStr: string) =>
        pathStr.split('.').reduce((curr, part) => curr?.[part], obj);

      const enVal = getVal(enRaw, key);
      const tkVal = getVal(tkRaw, key);
      const ruVal = getVal(ruRaw, key);

      expect(typeof enVal).toBe('string');
      expect(enVal.trim().length).toBeGreaterThan(0);

      expect(typeof tkVal).toBe('string');
      expect(tkVal.trim().length).toBeGreaterThan(0);

      expect(typeof ruVal).toBe('string');
      expect(ruVal.trim().length).toBeGreaterThan(0);
    }
  });
});
