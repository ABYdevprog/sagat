import React from 'react';
import { X, RotateCcw, Check, SlidersHorizontal } from 'lucide-react';
import { CatalogFacets } from '../../shared/types';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../utils/formatters';

export interface FilterState {
  category?: string;
  movement?: string;
  brand?: string;
  strapMaterial?: string;
  minPrice?: number;
  maxPrice?: number;
  minDiameter?: number;
  maxDiameter?: number;
  minWaterResistanceATM?: number;
  inStockOnly?: boolean;
}

export interface FilterSidebarProps {
  filters: FilterState;
  facets?: CatalogFacets;
  onFilterChange: (newFilters: Partial<FilterState>) => void;
  onReset: () => void;
  isOpenOnMobile?: boolean;
  onCloseMobile?: () => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  facets,
  onFilterChange,
  onReset,
  isOpenOnMobile = false,
  onCloseMobile,
}) => {
  const { t } = useI18n();

  const categories = [
    { id: 'LUXURY', label: t('catalog.categories.LUXURY') },
    { id: 'SPORTS', label: t('catalog.categories.SPORTS') },
    { id: 'DRESS', label: t('catalog.categories.DRESS') },
    { id: 'DAILY', label: t('catalog.categories.DAILY') },
  ];

  const movements = [
    { id: 'AUTOMATIC', label: t('catalog.movements.AUTOMATIC') },
    { id: 'QUARTZ', label: t('catalog.movements.QUARTZ') },
    { id: 'MECHANICAL', label: t('catalog.movements.MECHANICAL') },
    { id: 'SOLAR', label: t('catalog.movements.SOLAR') },
  ];

  const straps = [
    { id: 'STEEL', label: t('catalog.straps.STEEL') },
    { id: 'LEATHER', label: t('catalog.straps.LEATHER') },
    { id: 'TITANIUM', label: t('catalog.straps.TITANIUM') },
    { id: 'SILICONE', label: t('catalog.straps.SILICONE') },
    { id: 'FABRIC', label: t('catalog.straps.FABRIC') },
  ];

  const waterResistances = [
    { atm: 3, label: '3 ATM (30m)' },
    { atm: 5, label: '5 ATM (50m)' },
    { atm: 10, label: '10 ATM (100m)' },
    { atm: 20, label: '20 ATM (200m)' },
    { atm: 30, label: '30 ATM (300m)' },
  ];

  const brandList = facets?.brands ? Object.keys(facets.brands) : [];

  const content = (
    <div className="space-y-6 text-stone-200 text-xs">
      {/* Header & Reset */}
      <div className="flex items-center justify-between pb-4 border-b border-obsidian-800">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-gold-400" />
          <h2 className="font-serif text-sm font-bold text-white uppercase tracking-wider">
            {t('catalog.filterTitle')}
          </h2>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-[11px] text-stone-400 hover:text-gold-400 transition"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t('catalog.clearAll')}</span>
        </button>
      </div>

      {/* 1. Category */}
      <div className="space-y-2">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterCategory')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onFilterChange({ category: undefined })}
            className={`px-2.5 py-1 rounded-md text-xs transition ${
              !filters.category
                ? 'bg-gold-500 text-obsidian-950 font-bold'
                : 'bg-obsidian-900 border border-obsidian-800 text-stone-300 hover:border-gold-500/40'
            }`}
          >
            {t('common.all')}
          </button>
          {categories.map((cat) => {
            const count = facets?.categories?.[cat.id] ?? 0;
            const isSelected = filters.category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onFilterChange({ category: isSelected ? undefined : cat.id })}
                className={`px-2.5 py-1 rounded-md text-xs transition flex items-center gap-1 ${
                  isSelected
                    ? 'bg-gold-500 text-obsidian-950 font-bold'
                    : 'bg-obsidian-900 border border-obsidian-800 text-stone-300 hover:border-gold-500/40'
                }`}
              >
                <span>{cat.label}</span>
                {count > 0 && <span className="opacity-70 text-[10px]">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Movement Type */}
      <div className="space-y-2 pt-2 border-t border-obsidian-800">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterMovement')}
        </label>
        <div className="space-y-1.5">
          {movements.map((mov) => {
            const count = facets?.movements?.[mov.id] ?? 0;
            const isSelected = filters.movement === mov.id;
            return (
              <label
                key={mov.id}
                className="flex items-center justify-between cursor-pointer group py-0.5 hover:text-white"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="movement"
                    checked={isSelected}
                    onChange={() => onFilterChange({ movement: isSelected ? undefined : mov.id })}
                    onClick={() => {
                      if (isSelected) onFilterChange({ movement: undefined });
                    }}
                    className="accent-gold-500"
                  />
                  <span>{mov.label}</span>
                </div>
                <span className="font-mono text-stone-500 text-[11px]">({count})</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. Brands */}
      {brandList.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-obsidian-800">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
            {t('catalog.filterBrand')}
          </label>
          <div className="max-h-48 overflow-y-auto pr-1 space-y-1.5">
            {brandList.map((brand) => {
              const count = facets?.brands?.[brand] ?? 0;
              const isSelected = filters.brand?.toLowerCase() === brand.toLowerCase();
              return (
                <label
                  key={brand}
                  className="flex items-center justify-between cursor-pointer group py-0.5 hover:text-white"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="brand"
                      checked={isSelected}
                      onChange={() => onFilterChange({ brand: isSelected ? undefined : brand })}
                      onClick={() => {
                        if (isSelected) onFilterChange({ brand: undefined });
                      }}
                      className="accent-gold-500"
                    />
                    <span className="truncate max-w-[140px]">{brand}</span>
                  </div>
                  <span className="font-mono text-stone-500 text-[11px]">({count})</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Price in TMT */}
      <div className="space-y-2 pt-2 border-t border-obsidian-800">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterPrice')}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-stone-500 block mb-1">{t('catalog.minPricePlaceholder')}</span>
            <input
              type="number"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                onFilterChange({
                  minPrice: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="0"
              className="w-full bg-obsidian-950 border border-obsidian-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 block mb-1">{t('catalog.maxPricePlaceholder')}</span>
            <input
              type="number"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onFilterChange({
                  maxPrice: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="500,000"
              className="w-full bg-obsidian-950 border border-obsidian-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>
        </div>
      </div>

      {/* 5. Case Diameter (mm) */}
      <div className="space-y-2 pt-2 border-t border-obsidian-800">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterDiameter')}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-stone-500 block mb-1">{t('catalog.minCasePlaceholder')}</span>
            <input
              type="number"
              value={filters.minDiameter ?? ''}
              onChange={(e) =>
                onFilterChange({
                  minDiameter: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="36"
              className="w-full bg-obsidian-950 border border-obsidian-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <span className="text-[10px] text-stone-500 block mb-1">{t('catalog.maxCasePlaceholder')}</span>
            <input
              type="number"
              value={filters.maxDiameter ?? ''}
              onChange={(e) =>
                onFilterChange({
                  maxDiameter: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="48"
              className="w-full bg-obsidian-950 border border-obsidian-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-gold-500"
            />
          </div>
        </div>
      </div>

      {/* 6. Water Resistance ATM */}
      <div className="space-y-2 pt-2 border-t border-obsidian-800">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterWaterResistance')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {waterResistances.map((item) => {
            const isSelected = filters.minWaterResistanceATM === item.atm;
            return (
              <button
                key={item.atm}
                onClick={() =>
                  onFilterChange({
                    minWaterResistanceATM: isSelected ? undefined : item.atm,
                  })
                }
                className={`px-2 py-1 rounded text-[11px] transition ${
                  isSelected
                    ? 'bg-gold-500 text-obsidian-950 font-bold'
                    : 'bg-obsidian-900 border border-obsidian-800 text-stone-300 hover:border-gold-500/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Strap Material */}
      <div className="space-y-2 pt-2 border-t border-obsidian-800">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold-400">
          {t('catalog.filterStrap')}
        </label>
        <div className="space-y-1.5">
          {straps.map((s) => {
            const count = (facets?.straps || (facets as any)?.strapMaterials)?.[s.id] ?? 0;
            const isSelected = filters.strapMaterial === s.id;
            return (
              <label
                key={s.id}
                className="flex items-center justify-between cursor-pointer group py-0.5 hover:text-white"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="strapMaterial"
                    checked={isSelected}
                    onChange={() => onFilterChange({ strapMaterial: isSelected ? undefined : s.id })}
                    onClick={() => {
                      if (isSelected) onFilterChange({ strapMaterial: undefined });
                    }}
                    className="accent-gold-500"
                  />
                  <span>{s.label}</span>
                </div>
                <span className="font-mono text-stone-500 text-[11px]">({count})</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 8. In Stock Only */}
      <div className="pt-3 border-t border-obsidian-800">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.inStockOnly)}
            onChange={(e) => onFilterChange({ inStockOnly: e.target.checked || undefined })}
            className="w-4 h-4 rounded border-obsidian-700 bg-obsidian-950 accent-gold-500"
          />
          <span className="font-medium text-stone-200">{t('catalog.filterStockOnly')}</span>
        </label>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0">
        <div className="sticky top-28 rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-5 backdrop-blur-sm">
          {content}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isOpenOnMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative ml-auto w-full max-w-xs bg-obsidian-900 border-l border-obsidian-800 p-6 overflow-y-auto flex flex-col h-full shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-obsidian-800">
              <span className="font-serif font-bold text-white text-base">{t('catalog.filterOptions')}</span>
              <button
                onClick={onCloseMobile}
                className="p-1 rounded-lg text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {content}
          </div>
        </div>
      )}
    </>
  );
};

export default FilterSidebar;
