import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { SupportedLocale } from '../../shared/types';
import { DEFAULT_LOCALE, FALLBACK_LOCALE, SUPPORTED_LOCALES, LOCALE_METADATA } from '../../shared/constants';
import enDict from '../../shared/i18n/en.json';
import tkDict from '../../shared/i18n/tk.json';
import ruDict from '../../shared/i18n/ru.json';

export type TranslationVariables = Record<string, string | number>;

export interface I18nContextType {
  locale: SupportedLocale;
  setLocale: (newLocale: SupportedLocale) => void;
  t: (keyPath: string, variables?: TranslationVariables) => string;
  locales: typeof LOCALE_METADATA;
  currentLocaleMeta: (typeof LOCALE_METADATA)[SupportedLocale];
}

const DICTIONARIES: Record<SupportedLocale, Record<string, any>> = {
  tk: tkDict,
  ru: ruDict,
  en: enDict,
};

function resolveKey(dict: Record<string, any>, pathStr: string): string | null {
  const parts = pathStr.split('.');
  let curr: any = dict;
  for (const p of parts) {
    if (curr && typeof curr === 'object' && p in curr) {
      curr = curr[p];
    } else {
      return null;
    }
  }
  return typeof curr === 'string' ? curr : null;
}

function interpolate(template: string, vars?: TranslationVariables): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, paramName) => {
    return paramName in vars ? String(vars[paramName]) : match;
  });
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export interface I18nProviderProps {
  children: ReactNode;
  initialLocale?: SupportedLocale;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({ children, initialLocale }) => {
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    if (initialLocale && SUPPORTED_LOCALES.includes(initialLocale)) {
      return initialLocale;
    }
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sagat_locale');
      if (saved && (SUPPORTED_LOCALES as readonly string[]).includes(saved)) {
        return saved as SupportedLocale;
      }
    }
    return DEFAULT_LOCALE;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sagat_locale', locale);
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = (newLocale: SupportedLocale) => {
    if (SUPPORTED_LOCALES.includes(newLocale)) {
      setLocaleState(newLocale);
    }
  };

  const t = useMemo(() => {
    return (keyPath: string, variables?: TranslationVariables): string => {
      // 1. Try active locale
      let raw = resolveKey(DICTIONARIES[locale], keyPath);
      // 2. Try fallback locale
      if (raw === null && locale !== FALLBACK_LOCALE) {
        raw = resolveKey(DICTIONARIES[FALLBACK_LOCALE], keyPath);
      }
      // 3. Fall back to keyPath
      const template = raw !== null ? raw : keyPath;
      return interpolate(template, variables);
    };
  }, [locale]);

  const value = useMemo<I18nContextType>(() => ({
    locale,
    setLocale,
    t,
    locales: LOCALE_METADATA,
    currentLocaleMeta: LOCALE_METADATA[locale],
  }), [locale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextType {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}

export default I18nContext;
