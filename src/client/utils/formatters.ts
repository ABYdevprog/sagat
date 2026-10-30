/**
 * Sagat Client Horological & Monetary Formatters
 */

import { SupportedLocale } from '../../shared/types';
import { formatTMT as sharedFormatTMT, TURKMENISTAN_REGIONS } from '../../shared/constants';

/**
 * Standardized TMT currency formatter.
 * Produces e.g. "45,000 TMT", "12,800.00 TMT", "550 TMT"
 * Strictly complies with: /^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/
 */
export function formatTMT(amount: number | null | undefined, forceDecimals: boolean = false): string {
  return sharedFormatTMT(amount, forceDecimals);
}

/**
 * Localized date formatter supporting Turkmen, Russian, and English.
 */
export function formatDate(
  dateInput: string | number | Date | null | undefined,
  locale: SupportedLocale = 'tk',
  options?: Intl.DateTimeFormatOptions
): string {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '';

  const defaultOptions: Intl.DateTimeFormatOptions = options || {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };

  const localeMap: Record<SupportedLocale, string> = {
    tk: 'tk-TM',
    ru: 'ru-RU',
    en: 'en-US',
  };

  try {
    return new Intl.DateTimeFormat(localeMap[locale] || 'tk-TM', defaultOptions).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

/**
 * Localized date + time formatter for order timestamps and delivery updates.
 */
export function formatDateTime(
  dateInput: string | number | Date | null | undefined,
  locale: SupportedLocale = 'tk'
): string {
  return formatDate(dateInput, locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Horological technical specifications formatters
 */
export function formatCaseDiameter(diameterMm: number | null | undefined): string {
  if (!diameterMm || isNaN(diameterMm)) return '-';
  return `${diameterMm} mm`;
}

export function formatWaterResistance(atm: number | null | undefined, meters?: number | null | undefined): string {
  if (atm === null || atm === undefined) return '-';
  const resolvedMeters = meters || atm * 10;
  return `${atm} ATM (${resolvedMeters}m)`;
}

export function formatWarranty(years: number | null | undefined, locale: SupportedLocale = 'tk'): string {
  if (!years) return '-';
  if (locale === 'tk') return `${years} ýyl kepillik`;
  if (locale === 'ru') return `${years} ${years === 1 ? 'год' : years < 5 ? 'года' : 'лет'} гарантии`;
  return `${years} year${years > 1 ? 's' : ''} warranty`;
}

export function formatRegionName(regionId: string, locale: SupportedLocale = 'tk'): string {
  const match = TURKMENISTAN_REGIONS.find((r) => r.id.toLowerCase() === regionId.toLowerCase());
  if (!match) return regionId;
  if (locale === 'tk') return match.nameTk;
  if (locale === 'ru') return match.nameRu;
  return match.nameEn;
}
