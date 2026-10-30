import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Clock,
  Compass,
  X,
} from 'lucide-react';
import { Watch, CatalogFacets, SortOption } from '../../shared/types';
import { useI18n } from '../context/I18nContext';
import { api } from '../utils/api';
import WatchCard from '../components/WatchCard';
import FilterSidebar, { FilterState } from '../components/FilterSidebar';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useI18n();

  // Read filter state from URL search params
  const activeFilters = useMemo<FilterState>(() => {
    return {
      category: searchParams.get('category') || undefined,
      movement: searchParams.get('movement') || undefined,
      brand: searchParams.get('brand') || undefined,
      strapMaterial: searchParams.get('strapMaterial') || undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      minDiameter: searchParams.get('minDiameter') ? Number(searchParams.get('minDiameter')) : undefined,
      maxDiameter: searchParams.get('maxDiameter') ? Number(searchParams.get('maxDiameter')) : undefined,
      minWaterResistanceATM: searchParams.get('minWaterResistanceATM')
        ? Number(searchParams.get('minWaterResistanceATM'))
        : undefined,
      inStockOnly:
        searchParams.get('inStock') === 'true' ||
        searchParams.get('inStockOnly') === 'true' ||
        searchParams.get('inStock') === '1',
    };
  }, [searchParams]);

  const searchQuery = searchParams.get('search') || '';
  const sortBy = (searchParams.get('sort') || searchParams.get('sortBy') || 'newest') as SortOption;
  const page = Number(searchParams.get('page') || '1');

  // Local states
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [watches, setWatches] = useState<Watch[]>([]);
  const [facets, setFacets] = useState<CatalogFacets | undefined>();
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Sync search input with URL if URL changes externally
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Fetch watches when query params change
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    const query = new URLSearchParams(searchParams);
    if (!query.has('limit')) query.set('limit', '12');

    api
      .get<any>(`/watches?${query.toString()}`)
      .then((res) => {
        if (!isCancelled) {
          const items: Watch[] = res.watches || res.items || [];
          setWatches(items);
          setTotal(res.total || items.length);
          setTotalPages(res.totalPages || Math.ceil((res.total || items.length) / 12) || 1);
          if (res.facets) setFacets(res.facets);
        }
      })
      .catch((err) => {
        console.error('Failed to load watches:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [searchParams]);

  const updateFilters = (newFilters: Partial<FilterState>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(newFilters).forEach(([key, val]) => {
      if (val === undefined || val === '' || val === false) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    const next = new URLSearchParams();
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next);
  };

  const handleSortChange = (newSort: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('sort', newSort);
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      next.set('search', searchInput.trim());
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const next = new URLSearchParams(searchParams);
    next.set('page', String(newPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Count active filters for badge
  const activeFilterCount = Object.values(activeFilters).filter((v) => v !== undefined && v !== false).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Header & Controls Bar */}
      <div className="flex flex-col gap-4 border-b border-obsidian-800 pb-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-stone-400 font-mono">
          <Link to="/" className="hover:text-gold-400 transition">{t('nav.home')}</Link>
          <span>/</span>
          <span className="text-gold-400">{t('nav.catalog')}</span>
          {activeFilters.category && (
            <>
              <span>/</span>
              <span className="text-white capitalize">
                {t(`catalog.categories.${activeFilters.category.toUpperCase()}`) !== `catalog.categories.${activeFilters.category.toUpperCase()}`
                  ? t(`catalog.categories.${activeFilters.category.toUpperCase()}`)
                  : activeFilters.category.toLowerCase()}
              </span>
            </>
          )}
        </nav>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-white tracking-tight">
              {t('catalog.title')}
            </h1>
            <p className="text-xs text-stone-400 mt-1">
              {t('common.itemsCount', { count: total })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('common.searchPlaceholder')}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-900 pl-8 pr-3 py-2 text-xs text-white placeholder-stone-500 focus:border-gold-500 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-2.5" />
            </form>

            {/* Mobile Filter Toggle */}
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gold-500/20 bg-obsidian-900 text-stone-200 text-xs font-semibold hover:bg-obsidian-800"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-gold-400" />
              <span>{t('catalog.filterTitle')}</span>
              {activeFilterCount > 0 && (
                <span className="ml-1 rounded-full bg-gold-500 text-obsidian-950 font-bold px-1.5 py-0.2 text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-400 hidden sm:inline">{t('catalog.sortBy')}:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="rounded-lg border border-obsidian-700 bg-obsidian-900 px-3 py-2 text-xs text-white focus:border-gold-500 focus:outline-none"
              >
                <option value="newest">{t('catalog.sortNewest')}</option>
                <option value="price_asc">{t('catalog.sortPriceAsc')}</option>
                <option value="price_desc">{t('catalog.sortPriceDesc')}</option>
                <option value="rating">{t('catalog.sortRating')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-xs text-stone-400">{t('catalog.activeFilters')}</span>
            {activeFilters.category && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300 text-xs">
                <span>
                  {t('catalog.categoryLabel')}{' '}
                  {t(`catalog.categories.${activeFilters.category.toUpperCase()}`) !== `catalog.categories.${activeFilters.category.toUpperCase()}`
                    ? t(`catalog.categories.${activeFilters.category.toUpperCase()}`)
                    : activeFilters.category}
                </span>
                <button onClick={() => updateFilters({ category: undefined })}>
                  <X className="w-3 h-3 hover:text-white" />
                </button>
              </span>
            )}
            {activeFilters.movement && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300 text-xs">
                <span>
                  {t('catalog.movementLabel')}{' '}
                  {t(`catalog.movements.${activeFilters.movement.toUpperCase()}`) !== `catalog.movements.${activeFilters.movement.toUpperCase()}`
                    ? t(`catalog.movements.${activeFilters.movement.toUpperCase()}`)
                    : activeFilters.movement}
                </span>
                <button onClick={() => updateFilters({ movement: undefined })}>
                  <X className="w-3 h-3 hover:text-white" />
                </button>
              </span>
            )}
            {activeFilters.brand && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300 text-xs">
                <span>{t('catalog.brandLabel')} {activeFilters.brand}</span>
                <button onClick={() => updateFilters({ brand: undefined })}>
                  <X className="w-3 h-3 hover:text-white" />
                </button>
              </span>
            )}
            {activeFilters.strapMaterial && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300 text-xs">
                <span>
                  {t('catalog.strapLabel')}{' '}
                  {t(`catalog.straps.${activeFilters.strapMaterial.toUpperCase()}`) !== `catalog.straps.${activeFilters.strapMaterial.toUpperCase()}`
                    ? t(`catalog.straps.${activeFilters.strapMaterial.toUpperCase()}`)
                    : activeFilters.strapMaterial}
                </span>
                <button onClick={() => updateFilters({ strapMaterial: undefined })}>
                  <X className="w-3 h-3 hover:text-white" />
                </button>
              </span>
            )}
            {activeFilters.inStockOnly && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gold-500/10 border border-gold-500/30 text-gold-300 text-xs">
                <span>{t('catalog.filterStockOnly')}</span>
                <button onClick={() => updateFilters({ inStockOnly: undefined })}>
                  <X className="w-3 h-3 hover:text-white" />
                </button>
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-xs text-stone-400 hover:text-gold-400 underline ml-2"
            >
              {t('catalog.clearAll')}
            </button>
          </div>
        )}
      </div>

      {/* 2. Main 2-Column Catalog Content */}
      <div className="flex gap-8 items-start">
        {/* Left: Filter Sidebar */}
        <FilterSidebar
          filters={activeFilters}
          facets={facets}
          onFilterChange={updateFilters}
          onReset={handleResetFilters}
          isOpenOnMobile={isMobileFilterOpen}
          onCloseMobile={() => setIsMobileFilterOpen(false)}
        />

        {/* Right: Watch Grid & Pagination */}
        <div className="flex-1 space-y-8">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl bg-obsidian-900 border border-obsidian-800 animate-pulse"
                />
              ))}
            </div>
          ) : watches.length === 0 ? (
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/40 p-12 text-center max-w-lg mx-auto space-y-4">
              <div className="w-16 h-16 rounded-full bg-obsidian-800 border border-gold-500/20 flex items-center justify-center text-gold-400 mx-auto">
                <Compass className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-lg font-bold text-white">
                {t('catalog.noResults')}
              </h3>
              <p className="text-xs text-stone-400">
                {t('catalog.resetSuggestion')}
              </p>
              <button
                onClick={handleResetFilters}
                className="px-5 py-2.5 rounded-lg bg-gold-500 text-obsidian-950 font-bold text-xs hover:bg-gold-400 transition"
              >
                {t('catalog.clearAll')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {watches.map((watch) => (
                <WatchCard key={watch.id} watch={watch} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-obsidian-800 pt-6">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-obsidian-700 bg-obsidian-900 text-xs font-semibold text-stone-300 hover:border-gold-500 disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t('catalog.prevPage')}</span>
              </button>

              <span className="text-xs text-stone-400 font-mono">
                {t('common.page', { page, totalPages })}
              </span>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-obsidian-700 bg-obsidian-900 text-xs font-semibold text-stone-300 hover:border-gold-500 disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <span>{t('catalog.nextPage')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CatalogPage;
