# Milestone 3 Handoff Report: Catalog, Filtering & Product Detail Page (PDP) Architecture

**Agent**: `explorer_m3_2` (Codebase Explorer & Synthesizer)  
**Date**: 2026-10-28  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_2`  
**Target Milestone**: Milestone 3 — Customer Storefront UI (Features 10, 11, 12, 13, 14, 15, 25, 26, 27)

---

## 1. Observation

Direct inspection of the Sagat codebase reveals the following existing server contracts, data schemas, localization dictionaries, and configuration settings:

### 1.1 Server Endpoints & Data Contracts (`src/server/routes/watches.ts`)
- **GET `/api/watches`** (Lines 193–348):
  - Query parameters accepted:
    - Movement: `movement` or `movementType` (`AUTOMATIC`, `QUARTZ`, `MECHANICAL`, `SOLAR`)
    - Case Diameter: `minDiameter` / `caseDiameterMin` and `maxDiameter` / `caseDiameterMax`
    - Water Resistance: `minWaterResistanceATM` / `waterResistanceMin`
    - Strap Material: `strapMaterial` (`LEATHER`, `STEEL`, `TITANIUM`, `SILICONE`, `FABRIC`)
    - Brand: `brand` (case-insensitive)
    - Category: `category` (`LUXURY`, `SPORTS`, `DRESS`, `DAILY`)
    - Price in TMT: `minPrice` / `priceMin` and `maxPrice` / `priceMax`
    - In-stock availability: `inStock` / `inStockOnly` (`true` or `1`)
    - Search: `search` (matches `brand`, `modelName`, `referenceNumber`, `descriptionEn`, `descriptionTk`, `descriptionRu`)
    - Sorting: `sort` or `sortBy` with values:
      - `'price_asc'`: `ORDER BY priceTMT ASC, rowid ASC`
      - `'price_desc'`: `ORDER BY priceTMT DESC, rowid ASC`
      - `'rating'`: `ORDER BY averageRating DESC, reviewCount DESC, rowid ASC`
      - `'newest'`: `ORDER BY createdAt DESC, rowid DESC`
    - Pagination: `page` (default 1) and `limit` (default 20, max 100)
  - Response payload format (Lines 339–347):
    ```json
    {
      "items": [ /* Watch DTOs */ ],
      "watches": [ /* Watch DTOs */ ],
      "total": 16,
      "page": 1,
      "limit": 20,
      "totalPages": 1,
      "facets": {
        "movements": { "AUTOMATIC": 8, "QUARTZ": 4, "MECHANICAL": 3, "SOLAR": 1 },
        "brands": { "Rolex": 3, "Omega": 3, "Patek Philippe": 2, ... },
        "categories": { "LUXURY": 6, "SPORTS": 5, "DRESS": 3, "DAILY": 2 },
        "strapMaterials": { "STEEL": 9, "LEATHER": 5, "TITANIUM": 2 },
        "priceRange": { "minPriceTMT": 850, "maxPriceTMT": 320000, "min": 850, "max": 320000 },
        "caseDiameterRange": { "min": 36, "max": 45 }
      }
    }
    ```
- **GET `/api/watches/facets`** (Lines 160–188):
  - Returns calculated facets for specific category/brand/movement query filters.
- **GET `/api/watches/:id`** (Lines 382–413):
  - Resolves watch by UUID `id` or `referenceNumber`.
  - Automatically embeds `relatedWatches` array (up to 4 timepieces matching brand or category, sorted by rating).
- **GET `/api/watches/:id/related`** (Lines 353–377):
  - Dedicated endpoint returning related watches.

### 1.2 Customer Reviews Endpoint (`src/server/routes/reviews.ts`)
- **POST `/api/reviews`** (Lines 35–109):
  - Requires JWT `Authorization: Bearer <token>` (`authenticateToken` middleware).
  - Validates `rating`: integer between 1 and 5 (Line 50).
  - Enforces duplicate prevention: `SELECT id FROM reviews WHERE userId = ? AND watchId = ?` (Lines 71–81). If duplicate, returns `HTTP 409 Conflict` with:
    `{ "error": "Conflict", "message": "You have already submitted a review for this watch" }`.
  - Atomically recomputes watch's `averageRating` (rounded to 1 decimal place) and `reviewCount` in SQLite transaction (Lines 87–106).
- **GET `/api/reviews` & `/api/reviews/watch/:watchId`** (Lines 112–165):
  - Returns `{ items, reviews, count, total }` sorted by `createdAt DESC`.
  - Each review object contains: `{ id, watchId, userId, userName, rating, comment, title, brand, modelName, createdAt }`.

### 1.3 Shared Domain Models & Constants (`src/shared/types.ts` & `constants.ts`)
- `WatchTechnicalSpecs`: includes `movement`, `caliber`, `powerReserve`, `caseMaterial`, `caseDiameter`, `caseThickness`, `lugWidth`, `lugToLug`, `waterResistanceATM`, `waterResistanceMeters`, `dialColor`, `crystalType`, `caseback`, `bezelType`, `strapMaterial`, `strapColor`, `claspType`, `functions`, `warrantyYears`, `countryOfOrigin`.
- `formatTMT(amount, forceDecimals)`: standard monetary formatter producing e.g. `175,000 TMT` or `175,000.00 TMT`.
- `LOW_STOCK_THRESHOLD = 3`: threshold for low stock urgency badge.
- `SORT_OPTIONS`: `newest`, `price_asc`, `price_desc`, `rating`.

### 1.4 Styling & Theming (`tailwind.config.js`)
- Color scheme:
  - Gold: `gold-50` through `gold-900` (e.g. `gold-400: #D4AD43`, `gold-500: #C59A27`).
  - Obsidian: `obsidian-800: #1A1D20`, `obsidian-900: #111315`, `obsidian-950: #0A0B0D`.
- Typography:
  - `font-serif`: Cinzel, Playfair Display, Georgia.
  - `font-sans`: Inter, system-ui.

---

## 2. Logic Chain

To implement Milestone 3 features with zero regression and maximum test resilience:

1. **URL-Synchronized Catalog Architecture**:
   - `CatalogPage.tsx` must synchronize all filter parameters (`movement`, `brand`, `category`, `strapMaterial`, `minPrice`, `maxPrice`, `minDiameter`, `maxDiameter`, `minWaterResistanceATM`, `inStock`, `search`, `sortBy`, `page`) with React Router's `useSearchParams`.
   - When a user filters or searches, the URL is updated (`navigate({ search: params.toString() })`). When a user shares a link or clicks browser Back/Forward, the filters re-hydrate seamlessly.
   - Search input must debounce for 300ms before pushing to URL or issuing API requests, avoiding unnecessary server load.

2. **Dynamic Faceting Interaction**:
   - The `/api/watches` query returns both matching `watches` and the dynamic `facets` calculated for that query scope.
   - `FilterSidebar.tsx` reads these facets to display live counts beside every checkbox: e.g. `Automatic (8)`, `Stainless Steel (9)`, `Rolex (3)`.
   - If a facet count is 0, the checkbox is rendered in a disabled/muted state unless currently selected.

3. **High-Luxury Watch Card (`WatchCard.tsx`)**:
   - Must render a crisp square product image with subtle hover zoom and fallback image handling.
   - Clear brand and model typography with reference number.
   - Three instant horological specification badges: Movement (`t('catalog.movements.<type>')`), Water Resistance (`{ATM} ATM`), and Case Diameter (`{diameter} mm`).
   - Wishlist toggle must read/write to `WishlistContext`, stopping event propagation to avoid triggering navigation to the PDP.
   - Quick Add to Cart button must trigger `CartContext.addToCart(watch.id, 1)` with a visual "Added!" feedback state and disable when `stockCount === 0`.
   - Inventory badges: Emerald "In Stock", Amber "Only {count} left!" when `stockCount <= 3`, and Red "Out of Stock" when `stockCount === 0`.

4. **Product Detail Page (PDP) Architecture (`ProductDetailPage.tsx`)**:
   - Multi-angle gallery (`ImageGallery.tsx`): Main hero image with thumbnail strip selector, zoom magnifier lens, and keyboard navigation.
   - Complete technical specifications table (`TechSpecsTable.tsx`): 5 structured sections covering all 20+ horological attributes, using trilingual labels from `src/shared/i18n/*.json`.
   - Live stock indicator & quantity selector: Clamped between 1 and available `stockCount`.
   - Related watches grid (`RelatedWatches.tsx`): 4 related timepieces rendered with `WatchCard`.
   - Comprehensive reviews and ratings section:
     - 5-star distribution bar breakdown.
     - Review list sorted by newest.
     - Interactive submit review form with 1–5 clickable stars, title, and comment textarea.
     - Duplicate submission handling catching `HTTP 409 Conflict` and displaying an explicit duplicate notice.
     - Authentication barrier prompting unauthenticated users to sign in before reviewing.

---

## 3. Caveats

1. **Dual Response Field Convention**:
   - The backend `/api/watches` returns both `watches` and `items` in the JSON response, and `/api/watches/:id/related` returns both `watches` and `items`. The client should safely read `res.data.watches || res.data.items || []`.
2. **Guest vs Authenticated Reviews**:
   - `/api/reviews` requires `authenticateToken` (HTTP 401 if unauthenticated). The UI must check `auth.isAuthenticated` and display an inline Sign-In prompt rather than failing silently.
3. **Filter Array vs Single Value in Backend**:
   - The backend route `src/server/routes/watches.ts` currently filters by single scalar query parameters (`movement`, `brand`, `strapMaterial`, `category`). For checkboxes in the UI, selecting a filter sets that parameter, or toggling between options. The design provides clean single-select and multi-filter handling compatible with the existing API.
4. **Image Fallback Reliability**:
   - Seed data uses Unsplash image URLs. To prevent broken image icons in offline or restricted environments, every `<img>` tag must include an `onError` fallback to an inline SVG luxury watch silhouette.

---

## 4. Conclusion & Complete Architectural Blueprint

Below is the concrete, production-ready blueprint and component specification for Milestone 3 Catalog, Filtering, and Product Detail Page architecture.

```
src/client/
├── components/
│   ├── catalog/
│   │   ├── FilterSidebar.tsx       # Interactive multi-faceted filter drawer & sidebar
│   │   ├── WatchCard.tsx           # Luxury timepiece card with specs badges, wishlist & cart
│   │   ├── SortDropdown.tsx        # Sorting selector (price, rating, newest)
│   │   ├── SearchBar.tsx           # Debounced search input with query sync
│   │   └── FilterPills.tsx         # Active filter badge chips with clear actions
│   └── product/
│       ├── ImageGallery.tsx        # Multi-angle gallery with thumbnail selector & zoom
│       ├── TechSpecsTable.tsx      # Comprehensive horological technical specification table
│       ├── StockBadge.tsx          # Real-time stock status, vault alert & quantity selector
│       ├── RelatedWatches.tsx      # "You May Also Admire" carousel / grid
│       ├── ReviewSection.tsx       # Star rating breakdown, customer reviews & submission form
│       ├── ReviewList.tsx          # Review cards with stars, verified badge & author
│       └── ReviewForm.tsx          # 1-5 star interactive review submission with 409 guard
└── pages/
    ├── CatalogPage.tsx             # Complete catalog layout, state sync, grid & pagination
    └── ProductDetailPage.tsx      # Comprehensive PDP with gallery, specs, stock & reviews
```

---

### 4.1 Component Blueprint: `FilterSidebar.tsx`

#### Props Interface
```typescript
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
  onFilterChange: (newFilters: FilterState) => void;
  onReset: () => void;
  isOpenOnMobile?: boolean;
  onCloseMobile?: () => void;
}
```

#### Detailed Section Structure
1. **Header**:
   - Title: `t('catalog.filterTitle')` ("Filter Collection").
   - Action: `t('catalog.clearAll')` ("Clear All Filters") button with `RotateCcw` icon.
   - Mobile close button (`X` icon).
2. **Category Filter**:
   - Options: `ALL`, `LUXURY`, `SPORTS`, `DRESS`, `DAILY`.
   - Rendered as luxury pill buttons with facet counts from `facets.categories[cat]`.
3. **Movement Type**:
   - Checkboxes/radios: `AUTOMATIC`, `QUARTZ`, `MECHANICAL`, `SOLAR`.
   - Dynamic count display: `Automatic ({facets.movements.AUTOMATIC || 0})`.
4. **Brand Selector**:
   - Checkboxes: Dynamic list based on `Object.keys(facets.brands)` (e.g. Rolex, Omega, Patek Philippe, Seiko, Tissot, Casio).
   - Dynamic count display: `Rolex ({facets.brands['Rolex'] || 0})`.
5. **Price Range (TMT)**:
   - Slider / Dual numeric inputs: Min TMT and Max TMT.
   - Dynamic limits: `min = facets.priceRange.minPriceTMT`, `max = facets.priceRange.maxPriceTMT`.
   - Current display: `formatTMT(minPrice)` — `formatTMT(maxPrice)`.
6. **Case Diameter (mm)**:
   - Dual numeric inputs or step slider (e.g. 36mm to 48mm).
   - Dynamic limits from `facets.caseDiameterRange`.
7. **Water Resistance (ATM)**:
   - Pills/Dropdown: Any, 3 ATM (30m), 5 ATM (50m), 10 ATM (100m), 20 ATM (200m), 30 ATM (300m+).
   - Labels mapped via `t('catalog.waterResistances.<atm>')`.
8. **Strap Material**:
   - Checkboxes: `STEEL`, `LEATHER`, `TITANIUM`, `SILICONE`, `FABRIC`.
   - Dynamic count display: `Stainless Steel ({facets.strapMaterials.STEEL || 0})`.
9. **Stock Availability Toggle**:
   - Switch / Checkbox: `inStockOnly` ("In Stock Only" / `t('catalog.filterStockOnly')`).

---

### 4.2 Component Blueprint: `CatalogPage.tsx`

#### Architecture & State Synchronization
```typescript
export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useI18n();

  // 1. Derive filter state directly from URL query parameters
  const activeFilters = useMemo<FilterState>(() => ({
    category: searchParams.get('category') || undefined,
    movement: searchParams.get('movement') || undefined,
    brand: searchParams.get('brand') || undefined,
    strapMaterial: searchParams.get('strapMaterial') || undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    minDiameter: searchParams.get('minDiameter') ? Number(searchParams.get('minDiameter')) : undefined,
    maxDiameter: searchParams.get('maxDiameter') ? Number(searchParams.get('maxDiameter')) : undefined,
    minWaterResistanceATM: searchParams.get('minWaterResistanceATM') ? Number(searchParams.get('minWaterResistanceATM')) : undefined,
    inStockOnly: searchParams.get('inStock') === 'true' || searchParams.get('inStockOnly') === 'true',
  }), [searchParams]);

  const searchQuery = searchParams.get('search') || '';
  const sortBy = (searchParams.get('sort') || searchParams.get('sortBy') || 'newest') as SortOption;
  const page = Number(searchParams.get('page') || '1');

  // 2. Data fetching state
  const [watches, setWatches] = useState<Watch[]>([]);
  const [facets, setFacets] = useState<CatalogFacets | undefined>();
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // 3. API query builder & fetcher
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    const query = new URLSearchParams(searchParams);
    if (!query.has('limit')) query.set('limit', '12');

    api.get<CatalogResponse>(`/watches?${query.toString()}`)
      .then(res => {
        if (!isCancelled) {
          const items = res.data.watches || res.data.items || [];
          setWatches(items);
          setTotal(res.data.total || 0);
          setTotalPages(res.data.totalPages || 1);
          if (res.data.facets) setFacets(res.data.facets);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => { isCancelled = true; };
  }, [searchParams]);

  // 4. Update URL on filter changes
  const handleFilterChange = (newFilters: Partial<FilterState>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(newFilters).forEach(([key, val]) => {
      if (val === undefined || val === '' || val === false) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    next.set('page', '1'); // Reset to page 1 on filter alteration
    setSearchParams(next);
  };
};
```

#### Page Layout Breakdown
- **Top Bar**:
  - Breadcrumbs: Home > Catalog
  - Page Title: "Watch Collection" (`t('catalog.title')`)
  - Subtitle: Dynamic watch count (`t('common.itemsCount', { count: total })`)
  - Controls Bar:
    - SearchBar (with 300ms debounce)
    - Mobile Filter Toggle button with active filter counter badge
    - SortDropdown (`newest`, `price_asc`, `price_desc`, `rating`)
- **Active Filter Pills Bar**:
  - Displays removable chips for all active filters (e.g. `Brand: Rolex ✕`, `Movement: Automatic ✕`).
  - "Clear All" button.
- **Main 2-Column Content**:
  - Left column (desktop): `<FilterSidebar />` sticky sidebar.
  - Right column:
    - Loading skeletons (12 luxury cards with shimmer).
    - Watch Grid: `<WatchCard />` grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6`).
    - Empty state: When `watches.length === 0`, displays elegant horological compass icon, `t('catalog.noResults')`, and "Reset Filters" button.
- **Pagination Bar**:
  - Previous / Next buttons, page number indicators, and `t('common.page', { page, totalPages })`.

---

### 4.3 Component Blueprint: `WatchCard.tsx`

#### Props Interface
```typescript
export interface WatchCardProps {
  watch: Watch;
  onQuickView?: (watch: Watch) => void;
}
```

#### Detailed Markup & Visual Hierarchy
```tsx
export const WatchCard: React.FC<WatchCardProps> = ({ watch }) => {
  const { t } = useI18n();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgSrc, setImgSrc] = useState(watch.thumbnailUrl || watch.imageUrls?.[0] || '');

  const isFavorited = isInWishlist(watch.id);
  const isOutOfStock = watch.stockCount <= 0;
  const isLowStock = watch.stockCount > 0 && watch.stockCount <= 3;
  const discountPercent = watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT
    ? Math.round(((watch.originalPriceTMT - watch.priceTMT) / watch.originalPriceTMT) * 100)
    : null;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || isAdding) return;
    setIsAdding(true);
    try {
      await addToCart(watch.id, 1);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(watch.id);
  };

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-obsidian-800 bg-obsidian-900/90 transition-all duration-300 hover:border-gold-500/50 hover:shadow-xl hover:shadow-gold-500/10">
      {/* 1. Card Media Container */}
      <Link to={`/watches/${watch.id}`} className="relative block aspect-square overflow-hidden bg-obsidian-950">
        <img
          src={imgSrc}
          alt={`${watch.brand} ${watch.modelName}`}
          onError={() => setImgSrc('/images/watch-placeholder.svg')}
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />

        {/* Badges: Discount / Low Stock */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discountPercent && (
            <span className="rounded bg-rose-600/90 px-2 py-0.5 text-xs font-bold text-white shadow backdrop-blur-sm">
              -{discountPercent}%
            </span>
          )}
          {isLowStock && (
            <span className="rounded bg-amber-500/90 px-2 py-0.5 text-xs font-semibold text-obsidian-950 shadow backdrop-blur-sm">
              {t('common.lowStock', { count: watch.stockCount })}
            </span>
          )}
          {isOutOfStock && (
            <span className="rounded bg-stone-700/90 px-2 py-0.5 text-xs font-semibold text-stone-200 shadow backdrop-blur-sm">
              {t('common.outOfStock')}
            </span>
          )}
        </div>

        {/* Wishlist Heart Button */}
        <button
          onClick={handleWishlistToggle}
          title={isFavorited ? t('product.removeFromWishlist') : t('product.addToWishlist')}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-obsidian-700 bg-obsidian-900/80 text-stone-300 backdrop-blur-md transition-all duration-200 hover:border-gold-500 hover:text-rose-500"
        >
          <Heart
            className={`h-4 w-4 transition-transform duration-200 hover:scale-110 ${
              isFavorited ? 'fill-rose-500 text-rose-500' : 'fill-none'
            }`}
          />
        </button>
      </Link>

      {/* 2. Card Details Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Brand & Reference */}
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-widest text-gold-400">{watch.brand}</span>
          <span className="font-mono text-stone-400">{watch.referenceNumber}</span>
        </div>

        {/* Model Name */}
        <Link to={`/watches/${watch.id}`} className="mt-1">
          <h3 className="line-clamp-1 font-serif text-lg font-bold text-white transition-colors duration-200 group-hover:text-gold-200">
            {watch.modelName}
          </h3>
        </Link>

        {/* Rating preview */}
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-400">
          <div className="flex items-center text-amber-400">
            <Star className="h-3.5 w-3.5 fill-amber-400" />
            <span className="ml-1 font-semibold text-stone-200">
              {watch.averageRating ? watch.averageRating.toFixed(1) : '5.0'}
            </span>
          </div>
          <span>•</span>
          <span>({watch.reviewCount || 0})</span>
        </div>

        {/* Horological Specs Badges */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {t(`catalog.movements.${watch.movement}`)}
          </span>
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {watch.caseDiameter} mm
          </span>
          <span className="rounded bg-obsidian-800 border border-obsidian-700 px-2 py-0.5 text-[11px] font-medium text-stone-300">
            {watch.waterResistanceATM} ATM
          </span>
        </div>

        {/* Pricing & Quick Add Button */}
        <div className="mt-5 flex items-center justify-between border-t border-obsidian-800 pt-4">
          <div className="flex flex-col">
            {watch.originalPriceTMT && watch.originalPriceTMT > watch.priceTMT && (
              <span className="text-xs text-stone-500 line-through">
                {formatTMT(watch.originalPriceTMT)}
              </span>
            )}
            <span className="font-serif text-lg font-bold text-gold-400">
              {formatTMT(watch.priceTMT)}
            </span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
              isOutOfStock
                ? 'cursor-not-allowed bg-obsidian-800 text-stone-500 border border-obsidian-700'
                : justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-gold-500 text-obsidian-950 hover:bg-gold-400 active:scale-95'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>{t('product.addToCart')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
```

---

### 4.4 Component Blueprint: `ProductDetailPage.tsx` (PDP)

#### Page Layout & Sub-Components
```
ProductDetailPage
├── Breadcrumbs (Home > Catalog > [Brand] > [Model])
├── 2-Column Product Hero:
│   ├── Left Column: ImageGallery (multi-angle thumbnails, zoom magnifier, angle selector)
│   └── Right Column:
│       ├── Brand, Reference #, Category pill
│       ├── Model Title (Cinzel / Serif)
│       ├── Rating star summary + jump link to reviews
│       ├── TMT Price (current + original strikethrough)
│       ├── Localized Description (tk / ru / en selector)
│       ├── StockBadge & Vault Urgency Status
│       ├── Quantity Selector (+/-) bounded to stockCount
│       ├── Add to Cart & Save to Wishlist action buttons
│       └── Assurance Icons (Authenticity, Insured Free Delivery >= 1,000 TMT, 2-Year Warranty)
├── TechSpecsTable (20+ horological attributes organized in 5 luxury matrices)
├── RelatedWatches ("You May Also Admire" grid)
└── ReviewSection (Star distribution, customer review cards, submit review form with 409 guard)
```

#### Multi-Angle Image Gallery (`ImageGallery.tsx`)
```typescript
export interface ImageGalleryProps {
  images: string[];
  watchName: string;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({ images, watchName }) => {
  const safeImages = images && images.length > 0 ? images : ['/images/watch-placeholder.svg'];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomCoords, setZoomCoords] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomCoords({ x, y });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hero Display with Zoom Magnifier */}
      <div
        className="relative aspect-square overflow-hidden rounded-2xl border border-obsidian-800 bg-obsidian-950 cursor-crosshair"
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
        onMouseMove={handleMouseMove}
      >
        <img
          src={safeImages[activeIndex]}
          alt={`${watchName} angle ${activeIndex + 1}`}
          className="h-full w-full object-contain p-4 transition-transform duration-300"
          style={isZoomed ? {
            transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
            transform: 'scale(1.8)'
          } : undefined}
        />
        <div className="absolute bottom-3 right-3 rounded bg-obsidian-900/80 px-2 py-1 text-xs text-stone-400 backdrop-blur-sm">
          {activeIndex + 1} / {safeImages.length}
        </div>
      </div>

      {/* Thumbnails Row */}
      {safeImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {safeImages.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIndex(idx)}
              className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border bg-obsidian-950 transition-all ${
                activeIndex === idx
                  ? 'border-gold-500 ring-2 ring-gold-500/40'
                  : 'border-obsidian-800 opacity-60 hover:opacity-100'
              }`}
            >
              <img src={img} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
```

---

### 4.5 Component Blueprint: Technical Specifications Table (`TechSpecsTable.tsx`)

Organized into 5 distinct horological panels matching `PROJECT.md` attribute specifications and trilingual keys:

```tsx
export interface TechSpecsTableProps {
  watch: Watch;
}

export const TechSpecsTable: React.FC<TechSpecsTableProps> = ({ watch }) => {
  const { t } = useI18n();

  const specGroups = [
    {
      groupTitle: 'Movement & Caliber',
      items: [
        { label: t('product.movement'), value: t(`catalog.movements.${watch.movement}`) },
        { label: t('product.caliber'), value: watch.caliber },
        { label: t('product.powerReserve'), value: watch.powerReserve },
        { label: t('product.origin'), value: watch.countryOfOrigin },
      ],
    },
    {
      groupTitle: 'Case & Dimensions',
      items: [
        { label: t('product.caseMaterial'), value: watch.caseMaterial },
        { label: t('product.caseDiameter'), value: `${watch.caseDiameter} mm` },
        { label: t('product.caseThickness'), value: `${watch.caseThickness} mm` },
        { label: t('product.lugWidth'), value: `${watch.lugWidth} mm` },
        { label: t('product.lugToLug'), value: watch.lugToLug ? `${watch.lugToLug} mm` : '—' },
        { label: t('product.caseback'), value: watch.caseback },
        { label: t('product.bezel'), value: watch.bezelType },
      ],
    },
    {
      groupTitle: 'Dial & Crystal',
      items: [
        { label: t('product.dialColor'), value: watch.dialColor },
        { label: t('product.crystal'), value: t(`catalog.crystals.${watch.crystalType}`) },
      ],
    },
    {
      groupTitle: 'Strap & Clasp',
      items: [
        { label: t('product.strap'), value: t(`catalog.straps.${watch.strapMaterial}`) },
        { label: t('product.strapColor'), value: watch.strapColor },
        { label: t('product.clasp'), value: watch.claspType },
      ],
    },
    {
      groupTitle: 'Performance & Functions',
      items: [
        {
          label: t('product.waterResistance'),
          value: `${watch.waterResistanceATM} ATM (${watch.waterResistanceMeters}m / ${watch.waterResistanceMeters * 3.28}ft)`
        },
        {
          label: t('product.functions'),
          value: watch.functions.join(', ')
        },
        { label: t('product.warranty'), value: `${watch.warrantyYears} Years Official Guarantee` },
        { label: t('product.reference'), value: watch.referenceNumber },
      ],
    },
  ];

  return (
    <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900/60 p-6 md:p-8 backdrop-blur-sm">
      <h2 className="font-serif text-2xl font-bold text-white mb-6">
        {t('product.specifications')}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {specGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold-400 border-b border-obsidian-800 pb-2">
              {group.groupTitle}
            </h3>
            <dl className="divide-y divide-obsidian-800/60">
              {group.items.map((item, iIdx) => (
                <div key={iIdx} className="flex justify-between py-2 text-sm">
                  <dt className="text-stone-400">{item.label}</dt>
                  <dd className="font-medium text-stone-100 text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
};
```

---

### 4.6 Component Blueprint: Customer Reviews & Ratings (`ReviewSection.tsx`, `ReviewForm.tsx`)

#### Duplicate Prevention & 409 Error Handling Architecture
```tsx
export interface ReviewFormProps {
  watchId: string;
  onReviewSubmitted: (newReview: Review) => void;
}

export const ReviewForm: React.FC<ReviewFormProps> = ({ watchId, onReviewSubmitted }) => {
  const { t } = useI18n();
  const { user, isAuthenticated } = useAuth();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900/40 p-6 text-center">
        <p className="text-stone-300 mb-3">{t('reviews.writeReview')}</p>
        <Link
          to={`/login?redirect=/watches/${watchId}`}
          className="inline-flex items-center gap-2 rounded-lg bg-gold-500 px-5 py-2 text-sm font-semibold text-obsidian-950 hover:bg-gold-400"
        >
          {t('nav.login')}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsDuplicate(false);

    if (!rating || rating < 1 || rating > 5) {
      setErrorMessage(t('reviews.ratingRequired'));
      return;
    }
    if (!comment.trim()) {
      setErrorMessage(t('reviews.commentRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<Review>('/reviews', {
        watchId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });

      setSubmitSuccess(true);
      setTitle('');
      setComment('');
      onReviewSubmitted(res.data);
    } catch (err: any) {
      if (err.response?.status === 409) {
        setIsDuplicate(true);
        setErrorMessage(err.response?.data?.message || 'You have already submitted a review for this watch.');
      } else {
        setErrorMessage(err.response?.data?.message || t('errors.generic'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-obsidian-800 bg-obsidian-900/60 p-6 space-y-4">
      <h3 className="font-serif text-lg font-bold text-white">{t('reviews.writeReview')}</h3>

      {submitSuccess && (
        <div className="rounded bg-emerald-900/40 border border-emerald-500/50 p-3 text-sm text-emerald-200">
          {t('reviews.reviewSuccess')}
        </div>
      )}

      {errorMessage && (
        <div className={`rounded p-3 text-sm border ${
          isDuplicate
            ? 'bg-amber-900/40 border-amber-500/50 text-amber-200'
            : 'bg-rose-900/40 border-rose-500/50 text-rose-200'
        }`}>
          {errorMessage}
        </div>
      )}

      {/* 1-5 Star Interactive Selector */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-2">
          {t('reviews.yourRating')}
        </label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
              className="p-1 text-stone-600 transition-colors hover:scale-110"
            >
              <Star
                className={`h-6 w-6 ${
                  (hoverRating || rating) >= star
                    ? 'fill-amber-400 text-amber-400'
                    : 'fill-none text-stone-600'
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-stone-300 font-semibold">
            {t('reviews.stars', { count: hoverRating || rating })}
          </span>
        </div>
      </div>

      {/* Headline Title */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">
          Headline (Optional)
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Masterpiece of Horology"
          className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2 text-sm text-white placeholder-stone-500 focus:border-gold-500 focus:outline-none"
        />
      </div>

      {/* Comment Body */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">
          {t('reviews.yourReview')}
        </label>
        <textarea
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('reviews.reviewPlaceholder')}
          className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2 text-sm text-white placeholder-stone-500 focus:border-gold-500 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-gold-500 px-6 py-2.5 text-sm font-semibold text-obsidian-950 transition-colors hover:bg-gold-400 disabled:opacity-50"
      >
        {isSubmitting ? t('reviews.submitting') : t('reviews.submitReview')}
      </button>
    </form>
  );
};
```

---

## 5. Verification Method

Once implemented by the development team, this architecture can be verified independently using the existing test infrastructure:

1. **Unit & Filter Specification Tests**:
   ```bash
   npm run test tests/unit/constants.test.ts
   npm run test tests/unit/i18n.test.ts
   ```
   *Expected*: Formatter guarantees strict `TMT` output and i18n dictionaries resolve all keys across `tk`, `ru`, `en`.

2. **Catalog & Multi-Faceted Query E2E Tests**:
   ```bash
   npm run test:e2e tests/e2e/tier1-filters.test.ts
   ```
   *Expected*: Verifies movement (`TC-F10-01`), case diameter range (`TC-F10-02`), water resistance (`TC-F10-03`), strap material (`TC-F10-04`), price in TMT (`TC-F10-05`), brand match (`TC-F10-06`), sorting by `price_asc`, `price_desc`, and `rating`, search by keyword, and dynamic facet calculation (`TC-F12-01` to `TC-F12-05`).

3. **Customer Reviews & Ratings Verification**:
   ```bash
   npm run test:e2e tests/e2e/tier1-customer-workflows.test.ts
   ```
   *Expected*: Tests `TC-F15-01` (submitting 5-star review), `TC-F15-02` (retrieving reviews), `TC-F15-03` (rejecting out of bounds ratings), `TC-F15-04` (dynamic recalculation of watch averageRating and reviewCount), and duplicate review prevention.

4. **Adversarial Intersections & Stress Tests**:
   ```bash
   npx vitest run tests/integration/catalog-adversarial-stress.test.ts
   ```
   *Expected*: Verifies edge cases (inverted price ranges, empty filter combinations, keyword searches combined with multi-faceted filters) handle gracefully without crashing.

5. **Client Compilation & Lint Validation**:
   ```bash
   npm run lint
   npm run build:client
   ```
   *Expected*: Clean compilation with 0 TypeScript errors.

### Invalidation Conditions
- If `formatTMT` outputs any symbol other than `TMT` (e.g. `$`, `€`, `m`), reject.
- If `/api/watches` query returns non-intersecting sets on combined filters, reject.
- If submitting duplicate reviews results in unhandled `500 Internal Server Error` instead of handled `409 Conflict`, reject.
- If PDP does not render all horological attributes (movement, caliber, diameter, thickness, water resistance, crystal, strap, warranty), reject.
