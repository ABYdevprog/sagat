import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { SupportedLocale } from '../../shared/types';
import { SUPPORTED_LOCALES, LOCALE_METADATA } from '../../shared/constants';

export const LanguageSwitcher: React.FC<{ variant?: 'dropdown' | 'pills' }> = ({ variant = 'dropdown' }) => {
  const { locale, setLocale, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (variant === 'pills') {
    return (
      <div className="flex items-center gap-1 bg-obsidian-900 border border-gold-500/20 rounded-lg p-1 text-xs">
        {SUPPORTED_LOCALES.map((loc) => {
          const meta = LOCALE_METADATA[loc];
          const isActive = locale === loc;
          return (
            <button
              key={loc}
              onClick={() => setLocale(loc)}
              className={`px-2.5 py-1 rounded font-medium transition ${
                isActive
                  ? 'bg-gold-500 text-obsidian-950 font-bold shadow'
                  : 'text-stone-300 hover:text-white hover:bg-obsidian-800'
              }`}
              title={meta.nativeName}
            >
              <span className="mr-1">{meta.flag}</span>
              <span>{loc.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const currentMeta = LOCALE_METADATA[locale];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold-500/20 bg-obsidian-900 hover:bg-obsidian-800 text-stone-200 text-xs font-medium transition"
        aria-label={t('common.selectLanguage')}
      >
        <span className="text-sm">{currentMeta.flag}</span>
        <span className="font-semibold">{locale.toUpperCase()}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-stone-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 rounded-xl border border-gold-500/20 bg-obsidian-900 p-1.5 shadow-2xl backdrop-blur-md z-50 animate-in fade-in zoom-in-95">
          {SUPPORTED_LOCALES.map((loc) => {
            const meta = LOCALE_METADATA[loc];
            const isSelected = locale === loc;
            return (
              <button
                key={loc}
                onClick={() => {
                  setLocale(loc);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 rounded-lg text-xs transition ${
                  isSelected
                    ? 'bg-gold-500/10 text-gold-400 font-semibold'
                    : 'text-stone-300 hover:bg-obsidian-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">{meta.flag}</span>
                  <span>{meta.nativeName}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-gold-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
