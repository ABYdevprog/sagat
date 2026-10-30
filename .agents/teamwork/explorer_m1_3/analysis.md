# Milestone 1 Blueprint: Shared Types, Constants & Trilingual Localization Dictionaries

**Author**: `explorer_m1_3` (Exploration & Synthesis Agent)  
**Date**: 2026-10-28  
**Project**: Sagat — Trilingual Horological E-Commerce Platform  
**Target Currency**: Turkmenistani Manat (`TMT`)  
**Target Languages**: Turkmen (`tk`), Russian (`ru`), English (`en`)  
**Status**: Ready for Implementation  

---

## 1. Overview & Architectural Scope

This document specifies the exact implementation strategy and ready-to-deploy blueprints for Milestone 1's shared contracts and localization subsystem:

1. **`src/shared/types.ts`**: Unified TypeScript type definitions for both backend Express API and frontend React client. Eliminates duplicate type declarations, guarantees strict type safety for horological attributes, user authentication, cart calculations, orders, reviews, and catalog filtering facets.
2. **`src/shared/constants.ts`**: Platform constants (locales, TMT currency parameters, shipping rules, low-stock threshold, regional delivery options, and category/movement enumerations) plus deterministic utility helpers (`formatTMT`, `calculateCartTotals`, `generateOrderReference`).
3. **`src/shared/i18n/`**: Production-ready trilingual JSON dictionaries:
   - `en.json`: English
   - `tk.json`: Turkmen (in official Latin orthography)
   - `ru.json`: Russian
   Covering **11 namespaces** (`common`, `nav`, `catalog`, `product`, `cart`, `checkout`, `orders`, `reviews`, `admin`, `auth`, `errors`) with **100% key parity** and zero untranslated strings.

---

## 2. Complete Source Blueprint: `src/shared/types.ts`

```typescript
/**
 * Sagat Horological E-Commerce Platform
 * Shared TypeScript Contracts & Domain Models
 * Location: src/shared/types.ts
 */

// ============================================================================
// 1. Horological Attributes & Enums
// ============================================================================

export type MovementType = 'AUTOMATIC' | 'QUARTZ' | 'MECHANICAL' | 'SOLAR';
export type CrystalType = 'SAPPHIRE' | 'MINERAL' | 'HARDLEX' | 'ACRYLIC';
export type StrapMaterial = 'LEATHER' | 'STEEL' | 'TITANIUM' | 'SILICONE' | 'FABRIC';
export type WatchCategory = 'LUXURY' | 'SPORTS' | 'DRESS' | 'DAILY';
export type GenderTarget = 'MEN' | 'WOMEN' | 'UNISEX';

export interface WatchTechnicalSpecs {
  movement: MovementType;
  caliber: string;
  powerReserve: string;
  caseMaterial: string;
  caseDiameter: number; // in millimeters (e.g. 40.0)
  caseThickness: number; // in millimeters (e.g. 12.3)
  lugWidth: number; // in millimeters (e.g. 20.0)
  lugToLug?: number; // in millimeters (e.g. 47.6)
  waterResistanceATM: number; // e.g. 3, 5, 10, 20, 30
  waterResistanceMeters: number; // e.g. 30, 50, 100, 200, 300
  dialColor: string;
  crystalType: CrystalType;
  caseback: string;
  bezelType: string;
  strapMaterial: StrapMaterial;
  strapColor: string;
  claspType: string;
  functions: string[];
  warrantyYears: number;
  countryOfOrigin: string;
}

export interface Watch extends WatchTechnicalSpecs {
  id: string;
  brand: string;
  modelName: string;
  referenceNumber: string;
  category: WatchCategory;
  gender: GenderTarget;
  priceTMT: number;
  originalPriceTMT?: number;
  stockCount: number;
  isFeatured: boolean;
  descriptionEn: string;
  descriptionTk: string;
  descriptionRu: string;
  thumbnailUrl: string;
  imageUrls: string[];
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 2. User & Authentication Contracts
// ============================================================================

export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  address?: string;
  city?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  phone?: string;
  address?: string;
  city?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  currentPassword?: string;
  newPassword?: string;
}

// ============================================================================
// 3. Shopping Cart Contracts
// ============================================================================

export interface CartItem {
  id: string;
  userId?: string;
  sessionId?: string;
  watchId: string;
  quantity: number;
  watch?: Watch;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartCalculation {
  items: CartItem[];
  subtotalTMT: number;
  shippingFeeTMT: number;
  grandTotalTMT: number;
  freeShippingEligible: boolean;
  itemCount: number;
}

// ============================================================================
// 4. Order & Checkout Contracts
// ============================================================================

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'COD' | 'CARD'; // Cash on Delivery or Altyn Asyr POS Card on Delivery

export interface OrderItem {
  id: string;
  orderId: string;
  watchId: string;
  quantity: number;
  unitPriceTMT: number;
  totalPriceTMT: number;
  watch?: Watch;
}

export interface Order {
  id: string;
  orderReference: string; // e.g. SAGAT-482910
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotalTMT: number;
  shippingFeeTMT: number;
  totalAmountTMT: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  paymentMethod: PaymentMethod;
  items?: {
    watchId: string;
    quantity: number;
  }[];
}

// ============================================================================
// 5. Customer Reviews & Ratings
// ============================================================================

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Review {
  id: string;
  watchId: string;
  userId: string;
  userName: string;
  rating: number; // 1 to 5 integer
  comment: string;
  status?: ReviewStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewPayload {
  watchId: string;
  rating: number;
  comment: string;
  userName?: string;
}

// ============================================================================
// 6. Wishlist (Favorites)
// ============================================================================

export interface WishlistItem {
  id: string;
  userId: string;
  watchId: string;
  watch?: Watch;
  createdAt: string;
}

// ============================================================================
// 7. Catalog Filtering, Faceting & Sorting
// ============================================================================

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'rating';

export interface FilterParams {
  category?: string | string[];
  movement?: string | string[];
  strapMaterial?: string | string[];
  crystalType?: string | string[];
  brand?: string | string[];
  caseDiameterMin?: number;
  caseDiameterMax?: number;
  waterResistanceMin?: number;
  priceMin?: number;
  priceMax?: number;
  inStockOnly?: boolean;
  search?: string;
  sortBy?: SortOption;
  page?: number;
  limit?: number;
}

export interface CatalogResponse {
  watches: Watch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CatalogFacets {
  movements: Record<string, number>;
  brands: Record<string, number>;
  categories: Record<string, number>;
  straps: Record<string, number>;
  crystals: Record<string, number>;
  priceRange: {
    min: number;
    max: number;
  };
  caseDiameterRange: {
    min: number;
    max: number;
  };
}

// ============================================================================
// 8. Admin Operations & Sales Analytics
// ============================================================================

export interface AdminAnalytics {
  totalRevenueTMT: number;
  totalOrders: number;
  averageOrderValueTMT: number;
  lowStockCount: number;
  ordersByStatus: Record<OrderStatus, number>;
  topSellingWatches: {
    watchId: string;
    brand: string;
    modelName: string;
    referenceNumber: string;
    thumbnailUrl: string;
    unitsSold: number;
    revenueTMT: number;
  }[];
  recentOrders?: Order[];
  lowStockWatches?: Watch[];
}

// ============================================================================
// 9. Localization Contracts
// ============================================================================

export type SupportedLocale = 'tk' | 'ru' | 'en';

export type I18nNamespace =
  | 'common'
  | 'nav'
  | 'catalog'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'reviews'
  | 'admin'
  | 'auth'
  | 'errors';

export interface I18nContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: (keyPath: string, variables?: Record<string, string | number>) => string;
}
```

---

## 3. Complete Source Blueprint: `src/shared/constants.ts`

```typescript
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
```

---

## 4. Complete Trilingual Dictionaries (11 Namespaces)

### 4.1 English Dictionary: `src/shared/i18n/en.json`

```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Timeless Elegance & Precision Timepieces",
    "search": "Search watches by model, brand, reference...",
    "searchPlaceholder": "Search by brand, model, caliber...",
    "viewAll": "View All",
    "loading": "Loading...",
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "close": "Close",
    "back": "Back",
    "apply": "Apply",
    "reset": "Reset",
    "currency": "TMT",
    "all": "All",
    "yes": "Yes",
    "no": "No",
    "inStock": "In Stock",
    "outOfStock": "Out of Stock",
    "lowStock": "Only {count} left!",
    "itemsCount": "{count} watches found",
    "page": "Page {page} of {totalPages}"
  },
  "nav": {
    "home": "Home",
    "catalog": "Catalog",
    "luxury": "Luxury",
    "sports": "Sports",
    "dress": "Dress",
    "daily": "Everyday",
    "brands": "Brands",
    "wishlist": "Wishlist",
    "cart": "Shopping Cart",
    "account": "My Account",
    "orders": "Order History",
    "login": "Sign In",
    "register": "Sign Up",
    "logout": "Sign Out",
    "admin": "Admin Panel",
    "language": "Language"
  },
  "catalog": {
    "title": "Watch Collection",
    "filterTitle": "Filter Collection",
    "clearAll": "Clear All Filters",
    "sortBy": "Sort By",
    "sortNewest": "Newest Arrivals",
    "sortPriceAsc": "Price: Low to High",
    "sortPriceDesc": "Price: High to Low",
    "sortRating": "Highest Customer Rating",
    "filterMovement": "Movement Type",
    "filterBrand": "Brand",
    "filterCategory": "Category",
    "filterStrap": "Strap Material",
    "filterCrystal": "Crystal Type",
    "filterDiameter": "Case Diameter (mm)",
    "filterWaterResistance": "Water Resistance",
    "filterPrice": "Price Range (TMT)",
    "filterStockOnly": "In Stock Only",
    "minPrice": "Min TMT",
    "maxPrice": "Max TMT",
    "movements": {
      "AUTOMATIC": "Automatic",
      "QUARTZ": "Quartz",
      "MECHANICAL": "Mechanical (Manual Wind)",
      "SOLAR": "Solar"
    },
    "straps": {
      "STEEL": "Stainless Steel",
      "LEATHER": "Genuine Leather",
      "TITANIUM": "Titanium",
      "SILICONE": "Silicone / Rubber",
      "FABRIC": "Fabric / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Sapphire Crystal",
      "MINERAL": "Mineral Glass",
      "HARDLEX": "Hardlex",
      "ACRYLIC": "Acrylic"
    },
    "categories": {
      "LUXURY": "Luxury",
      "SPORTS": "Sports & Diving",
      "DRESS": "Dress & Classic",
      "DAILY": "Everyday & Casual"
    },
    "waterResistances": {
      "3": "3 ATM (30m) - Splash Resistant",
      "5": "5 ATM (50m) - Everyday Swimming",
      "10": "10 ATM (100m) - Watersports & Snorkeling",
      "20": "20 ATM (200m) - Professional Diving",
      "30": "30 ATM (300m+) - Deep Sea Exploration"
    },
    "noResults": "No watches match your chosen filters.",
    "resetSuggestion": "Try resetting your filters or modifying search keywords."
  },
  "product": {
    "specifications": "Technical Specifications",
    "movement": "Movement",
    "caliber": "Caliber",
    "powerReserve": "Power Reserve",
    "caseMaterial": "Case Material",
    "caseDiameter": "Case Diameter",
    "caseThickness": "Case Thickness",
    "lugWidth": "Lug Width",
    "lugToLug": "Lug-to-Lug Distance",
    "waterResistance": "Water Resistance",
    "dialColor": "Dial Color",
    "crystal": "Crystal Type",
    "caseback": "Caseback",
    "bezel": "Bezel",
    "strap": "Strap Material",
    "strapColor": "Strap Color",
    "clasp": "Clasp Type",
    "functions": "Complications & Functions",
    "warranty": "Warranty Period",
    "origin": "Country of Manufacture",
    "reference": "Reference Number",
    "addToCart": "Add to Cart",
    "addToWishlist": "Save to Wishlist",
    "removeFromWishlist": "Remove from Wishlist",
    "addedToCartSuccess": "Successfully added to your shopping cart!",
    "relatedWatches": "You May Also Admire",
    "reviewsTitle": "Customer Reviews & Ratings",
    "noReviews": "No customer reviews yet. Be the first to share your experience with this timepiece!",
    "writeReview": "Write a Review",
    "yourRating": "Your Rating",
    "yourReview": "Your Written Review",
    "reviewAuthor": "Your Full Name",
    "submitReview": "Submit Review",
    "reviewSuccess": "Thank you! Your review has been submitted for publication."
  },
  "cart": {
    "title": "Your Shopping Cart",
    "empty": "Your shopping cart is empty.",
    "emptySubtitle": "Explore our curated collection of luxury and sport timepieces.",
    "startShopping": "Explore Collection",
    "item": "Watch",
    "price": "Price",
    "quantity": "Quantity",
    "total": "Line Total",
    "subtotal": "Subtotal",
    "shipping": "Delivery Fee",
    "freeShipping": "Free Delivery",
    "freeShippingThreshold": "Free delivery across Turkmenistan on orders over 1,000 TMT",
    "grandTotal": "Order Grand Total",
    "proceedCheckout": "Proceed to Checkout",
    "continueShopping": "Continue Shopping",
    "remove": "Remove item",
    "stockLimitReached": "Maximum available inventory reached ({count} items)"
  },
  "checkout": {
    "title": "Complete Your Order",
    "deliveryDetails": "Delivery & Recipient Details",
    "fullName": "Full Recipient Name",
    "fullNamePlaceholder": "e.g. Aman Myradow",
    "phone": "Phone Number (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Delivery City / Velayat",
    "cities": {
      "ashgabat": "Ashgabat City",
      "mary": "Mary Velayat",
      "lebap": "Turkmenabat (Lebap)",
      "dashoguz": "Dashoguz Velayat",
      "balkan": "Balkanabat / Turkmenbashi (Balkan)",
      "ahal": "Ahal Velayat (Arkadag / Anau)"
    },
    "address": "Street Address & Apartment / Landmark",
    "addressPlaceholder": "Magtymguly Avenue, Bldg 42, Apt 18",
    "deliveryNotes": "Order Notes / Special Delivery Instructions (optional)",
    "paymentMethod": "Select Payment Method",
    "payments": {
      "cod": "Cash on Delivery (Pay upon arrival)",
      "card": "Bank Card upon Delivery (Altyn Asyr POS Terminal)"
    },
    "orderSummary": "Order Summary",
    "placeOrder": "Confirm & Place Order",
    "orderPlacedSuccess": "Thank you! Your order has been placed successfully.",
    "orderReference": "Your Order Reference Number:",
    "keepReference": "Please save this reference number to track your timepiece dispatch."
  },
  "orders": {
    "myOrders": "My Order History",
    "orderId": "Order #",
    "date": "Placed Date",
    "status": "Order Status",
    "totalAmount": "Total Amount",
    "items": "Items",
    "viewDetails": "View Details",
    "noOrders": "You haven't placed any orders yet.",
    "statuses": {
      "PENDING": "Pending Confirmation",
      "PROCESSING": "Processing & Assembly",
      "SHIPPED": "Dispatched for Delivery",
      "DELIVERED": "Successfully Delivered",
      "CANCELLED": "Order Cancelled"
    }
  },
  "reviews": {
    "title": "Customer Reviews & Ratings",
    "averageRating": "Average Rating",
    "basedOnReviews": "Based on {count} reviews",
    "noReviews": "No customer reviews yet. Be the first to share your experience with this timepiece!",
    "writeReview": "Write a Review",
    "yourRating": "Your Rating",
    "yourReview": "Your Written Review",
    "reviewPlaceholder": "Share your thoughts on design, accuracy, comfort and craftsmanship...",
    "reviewAuthor": "Your Full Name",
    "authorPlaceholder": "e.g. Batyr Saparov",
    "submitReview": "Submit Review",
    "submitting": "Submitting...",
    "reviewSuccess": "Thank you! Your review has been submitted for publication.",
    "ratingRequired": "Please select a rating between 1 and 5 stars.",
    "commentRequired": "Please write a review comment.",
    "authorRequired": "Please provide your name.",
    "verifiedPurchase": "Verified Purchase",
    "stars": "{count} Stars"
  },
  "admin": {
    "dashboard": "Admin Control Center",
    "analytics": "Sales & Revenue Analytics",
    "totalRevenue": "Total Revenue (Gross)",
    "totalOrders": "Total Orders Placed",
    "averageOrderValue": "Average Order Value (AOV)",
    "lowStockAlerts": "Low Stock Alerts (<= 3 remaining)",
    "topSelling": "Top Performing Watches",
    "manageWatches": "Watch Inventory Management",
    "addNewWatch": "Add New Watch",
    "editWatch": "Edit Watch Details",
    "deleteWatch": "Delete Watch",
    "confirmDelete": "Are you sure you want to permanently remove this watch from catalog?",
    "manageOrders": "Order Management & Fulfillment",
    "orderStatus": "Update Status",
    "manageReviews": "Customer Review Moderation",
    "approveReview": "Approve",
    "deleteReview": "Remove Review",
    "filterOrders": "Filter Orders by Status",
    "table": {
      "id": "ID",
      "image": "Preview",
      "model": "Brand & Model",
      "ref": "Reference #",
      "category": "Category",
      "movement": "Movement",
      "price": "Price (TMT)",
      "stock": "Inventory",
      "actions": "Actions"
    }
  },
  "auth": {
    "signInTitle": "Welcome Back to Sagat",
    "signUpTitle": "Create Your Sagat Account",
    "email": "Email Address",
    "password": "Password",
    "confirmPassword": "Confirm Password",
    "name": "Full Name",
    "signInButton": "Sign In",
    "signUpButton": "Create Account",
    "dontHaveAccount": "Don't have an account?",
    "alreadyHaveAccount": "Already registered?",
    "invalidCredentials": "Invalid email or password combination.",
    "emailInUse": "An account with this email address already exists.",
    "profile": "Customer Profile"
  },
  "errors": {
    "required": "This field is required.",
    "invalidEmail": "Please provide a valid email address.",
    "passwordMin": "Password must contain at least 6 characters.",
    "passwordsMustMatch": "Passwords do not match.",
    "outOfStock": "This watch is currently out of stock.",
    "generic": "An unexpected error occurred. Please try again.",
    "unauthorized": "Unauthorized access. Please sign in.",
    "forbidden": "You do not have permission to perform this action.",
    "notFound": "The requested resource was not found.",
    "insufficientStock": "Insufficient inventory available."
  }
}
```

---

### 4.2 Turkmen Dictionary: `src/shared/i18n/tk.json`

```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Wagtyň dowamynda öçmejek gözellik we anyklyk",
    "search": "Model, marka, salgylanma boýunça sagat gözläň...",
    "searchPlaceholder": "Marka, model, kalibr boýunça gözläň...",
    "viewAll": "Ählisini görkez",
    "loading": "Ýüklenilýär...",
    "save": "Ýatda sakla",
    "cancel": "Ýatyr",
    "delete": "Poz",
    "edit": "Üýtget",
    "close": "Ýap",
    "back": "Yza",
    "apply": "Ulan",
    "reset": "Arassala",
    "currency": "TMT",
    "all": "Ählisi",
    "yes": "Hawa",
    "no": "Ýok",
    "inStock": "Ammarda bar",
    "outOfStock": "Ammarda ýok",
    "lowStock": "Diňe {count} sany galdy!",
    "itemsCount": "{count} sagat tapyldy",
    "page": "Sahypa {page} / {totalPages}"
  },
  "nav": {
    "home": "Baş sahypa",
    "catalog": "Katalog",
    "luxury": "Lýuks",
    "sports": "Sport",
    "dress": "Klassik",
    "daily": "Gündelik",
    "brands": "Markalar",
    "wishlist": "Halananlar",
    "cart": "Sebet",
    "account": "Şahsy otagym",
    "orders": "Sargytlarym",
    "login": "Giriş",
    "register": "Agza bol",
    "logout": "Çykyş",
    "admin": "Admin paneli",
    "language": "Dil"
  },
  "catalog": {
    "title": "Sagatlar ýygyndysy",
    "filterTitle": "Gözlegi süzgüçlemek",
    "clearAll": "Süzgüçleri arassala",
    "sortBy": "Tertipleşdir",
    "sortNewest": "Iň täzeler",
    "sortPriceAsc": "Baha: Arzandan gymmada",
    "sortPriceDesc": "Baha: Gymmatdan arzana",
    "sortRating": "Iň ýokary baha berlenler",
    "filterMovement": "Mehanizm görnüşi",
    "filterBrand": "Marka",
    "filterCategory": "Kategoriýa",
    "filterStrap": "Remen materialy",
    "filterCrystal": "Aýna görnüşi",
    "filterDiameter": "Korpus diametri (mm)",
    "filterWaterResistance": "Suwa çydamlylyk",
    "filterPrice": "Baha aralygy (TMT)",
    "filterStockOnly": "Diňe ammarda barlar",
    "minPrice": "Iň pes TMT",
    "maxPrice": "Iň ýokary TMT",
    "movements": {
      "AUTOMATIC": "Awtomatik",
      "QUARTZ": "Kwars",
      "MECHANICAL": "Mehaniki (El bilen burawlanýan)",
      "SOLAR": "Gün energiýaly (Solar)"
    },
    "straps": {
      "STEEL": "Poslamaýan polat",
      "LEATHER": "Hakyky deri",
      "TITANIUM": "Titan",
      "SILICONE": "Silikon / Rezina",
      "FABRIC": "Mata / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Sapfir aýna",
      "MINERAL": "Mineral aýna",
      "HARDLEX": "Hardlex aýna",
      "ACRYLIC": "Akril aýna"
    },
    "categories": {
      "LUXURY": "Lýuks",
      "SPORTS": "Sport we suwasty",
      "DRESS": "Klassik we dabaraly",
      "DAILY": "Gündelik amatly"
    },
    "waterResistances": {
      "3": "3 ATM (30m) - Çabga we damja çydamly",
      "5": "5 ATM (50m) - Gündelik suwa düşmek",
      "10": "10 ATM (100m) - Suw sporty we ýüzmek",
      "20": "20 ATM (200m) - Hünärmen suwasty ýüzüşi",
      "30": "30 ATM (300m+) - Çuň suwasty ekspedisiýa"
    },
    "noResults": "Saýlanan süzgüçlere laýyk gelýän sagat tapylmady.",
    "resetSuggestion": "Süzgüçleri arassalap ýa-da gözleg sözüni üýtgedip görüň."
  },
  "product": {
    "specifications": "Tehniki aýratynlyklar",
    "movement": "Mehanizm",
    "caliber": "Kalibr",
    "powerReserve": "Ätiýaçlyk kuwwaty",
    "caseMaterial": "Korpus materialy",
    "caseDiameter": "Korpus diametri",
    "caseThickness": "Korpus galyňlygy",
    "lugWidth": "Lug giňligi",
    "lugToLug": "Lug-to-Lug aralygy",
    "waterResistance": "Suwa çydamlylyk",
    "dialColor": "Siferblat reňki",
    "crystal": "Aýna görnüşi",
    "caseback": "Yzky gapak",
    "bezel": "Bezel halkasy",
    "strap": "Remen materialy",
    "strapColor": "Remen reňki",
    "clasp": "Gulp görnüşi",
    "functions": "Funksiýalar we aýratynlyklar",
    "warranty": "Kepillik möhleti",
    "origin": "Öndürilen ýurdy",
    "reference": "Salgylanma belgisi (Ref)",
    "addToCart": "Sebede goş",
    "addToWishlist": "Halananlara goş",
    "removeFromWishlist": "Halananlardan aýyr",
    "addedToCartSuccess": "Sagat üstünlikli sebede goşuldy!",
    "relatedWatches": "Meňzeş beýleki sagatlar",
    "reviewsTitle": "Müşderi synlary we baha bermeler",
    "noReviews": "Bu sagat boýunça entek syn ýok. Ilkinji bolup öz pikiriňizi paýlaşyň!",
    "writeReview": "Syn ýazmak",
    "yourRating": "Siziň bahaňyz",
    "yourReview": "Siziň teswiriňiz",
    "reviewAuthor": "Doly adyňyz",
    "submitReview": "Syny iber",
    "reviewSuccess": "Sag boluň! Siziň synyňyz üstünlikli kabul edildi."
  },
  "cart": {
    "title": "Siziň sebediňiz",
    "empty": "Siziň sebediňiz boş.",
    "emptySubtitle": "Lýuks we gündelik sagatlarymyzyň ajaýyp ýygyndysy bilen tanyşyň.",
    "startShopping": "Söwda başlaň",
    "item": "Sagat",
    "price": "Baha",
    "quantity": "Mukdary",
    "total": "Jemi baha",
    "subtotal": "Aralyk jemi",
    "shipping": "Eltip berme hyzmaty",
    "freeShipping": "Mugt eltip bermek",
    "freeShippingThreshold": "1,000 TMT-den ýokary sargytlara Türkmenistan boýunça eltip bermek mugt",
    "grandTotal": "Jemi töleg",
    "proceedCheckout": "Sargydy resmileşdir",
    "continueShopping": "Söwdany dowam et",
    "remove": "Sebetden aýyr",
    "stockLimitReached": "Ammardaky elýeterli iň ýokary mukdardan geçip bolmaýar ({count} sany)"
  },
  "checkout": {
    "title": "Sargydy tassyklamak",
    "deliveryDetails": "Eltip bermek we alyjynyň maglumatlary",
    "fullName": "Alyjynyň doly ady",
    "fullNamePlaceholder": "mysal üçin: Aman Myradow",
    "phone": "Telefon belgisi (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Şäher / Welaýat",
    "cities": {
      "ashgabat": "Aşgabat şäheri",
      "mary": "Mary welaýaty",
      "lebap": "Türkmenabat (Lebap welaýaty)",
      "dashoguz": "Daşoguz welaýaty",
      "balkan": "Balkanabat / Türkmenbaşy (Balkan welaýaty)",
      "ahal": "Ahal welaýaty (Arkadag / Änew)"
    },
    "address": "Köçe, jaý we öý belgisi / Bellik",
    "addressPlaceholder": "Magtymguly şaýoly, 42-nji jaý, 18-nji öý",
    "deliveryNotes": "Sargyt boýunça goşmaça bellikler (hökman däl)",
    "paymentMethod": "Töleg usulyny saýlaň",
    "payments": {
      "cod": "Gowşurylanda nagt töleg",
      "card": "Gowşurylanda bank kartasy bilen töleg (Altyn Asyr POS)"
    },
    "orderSummary": "Sargydyň gysgaça mazmuny",
    "placeOrder": "Sargydy tassyklaň",
    "orderPlacedSuccess": "Sag boluň! Siziň sargydyňyz üstünlikli kabul edildi.",
    "orderReference": "Siziň sargyt belgiňiz:",
    "keepReference": "Sargydyň ýagdaýyny yzarlamak üçin bu belgini belläp goýmagyňyzy haýyş edýäris."
  },
  "orders": {
    "myOrders": "Meniň sargytlarym",
    "orderId": "Sargyt #",
    "date": "Sargyt senesi",
    "status": "Sargydyň ýagdaýy",
    "totalAmount": "Jemi baha",
    "items": "Harytlar",
    "viewDetails": "Giňişleýin gör",
    "noOrders": "Siz entek hiç hili sargyt etmediňiz.",
    "statuses": {
      "PENDING": "Tassyklanmaga garaşylýar",
      "PROCESSING": "Taýýarlanylýar we jemlenilýär",
      "SHIPPED": "Ugradyldy / Ýolda",
      "DELIVERED": "Üstünlikli gowşuryldy",
      "CANCELLED": "Sargyt ýatyryldy"
    }
  },
  "reviews": {
    "title": "Müşderi synlary we baha bermeler",
    "averageRating": "Ortaça baha",
    "basedOnReviews": "{count} syn esasynda",
    "noReviews": "Bu sagat boýunça entek syn ýok. Ilkinji bolup öz pikiriňizi paýlaşyň!",
    "writeReview": "Syn ýazmak",
    "yourRating": "Siziň bahaňyz",
    "yourReview": "Siziň teswiriňiz",
    "reviewPlaceholder": "Dizaýn, anyklyk, amatlylyk we ussatlyk barada öz pikiriňizi paýlaşyň...",
    "reviewAuthor": "Doly adyňyz",
    "authorPlaceholder": "mysal üçin: Batyr Saparow",
    "submitReview": "Syny iber",
    "submitting": "Iberilýär...",
    "reviewSuccess": "Sag boluň! Siziň synyňyz üstünlikli kabul edildi.",
    "ratingRequired": "Haýyş edýäris, 1-den 5 ýyldyza çenli baha saýlaň.",
    "commentRequired": "Haýyş edýäris, syn teswirini ýazyň.",
    "authorRequired": "Haýyş edýäris, adyňyzy giriziň.",
    "verifiedPurchase": "Tassyklanan satyn alyş",
    "stars": "{count} Ýyldyz"
  },
  "admin": {
    "dashboard": "Dolandyryş paneli",
    "analytics": "Söwda we girdeji seljermesi",
    "totalRevenue": "Umumy girdeji (TMT)",
    "totalOrders": "Sargytlaryň umumy sany",
    "averageOrderValue": "Sargydyň ortaça bahasy (AOV)",
    "lowStockAlerts": "Az galan harytlar (<= 3 sany)",
    "topSelling": "Iň köp satylan sagatlar",
    "manageWatches": "Sagatlar goruny dolandyrmak",
    "addNewWatch": "Täze sagat goş",
    "editWatch": "Maglumatlary üýtget",
    "deleteWatch": "Sagady poz",
    "confirmDelete": "Siz hakykatdan hem bu sagady katalogdan hemişelik pozmak isleýärsiňizmi?",
    "manageOrders": "Sargytlary gözden geçirmek we dolandyrmak",
    "orderStatus": "Ýagdaýyny üýtget",
    "manageReviews": "Synlary moderasiýa etmek",
    "approveReview": "Tassykla",
    "deleteReview": "Syny aýyr",
    "filterOrders": "Sargytlary ýagdaýyna görä süzgüçle",
    "table": {
      "id": "ID",
      "image": "Surat",
      "model": "Marka we Model",
      "ref": "Salgylanma #",
      "category": "Kategoriýa",
      "movement": "Mehanizm",
      "price": "Baha (TMT)",
      "stock": "Gor mukdary",
      "actions": "Hereketler"
    }
  },
  "auth": {
    "signInTitle": "Sagat platformasyna hoş geldiňiz",
    "signUpTitle": "Täze agza hasabyny dörediň",
    "email": "E-poçta salgysy",
    "password": "Açar sözi",
    "confirmPassword": "Açar sözüni gaýtalaň",
    "name": "Doly adyňyz",
    "signInButton": "Ulgama gir",
    "signUpButton": "Hasap döret",
    "dontHaveAccount": "Hasabyňyz ýokmy?",
    "alreadyHaveAccount": "Öň agza bolduňyzmy?",
    "invalidCredentials": "E-poçta ýa-da açar sözi nädogry.",
    "emailInUse": "Bu e-poçta salgysy bilen hasap eýýäm bar.",
    "profile": "Müşderi profili"
  },
  "errors": {
    "required": "Bu meýdançany doldurmak hökmanydyr.",
    "invalidEmail": "Dogry e-poçta salgysyny giriziň.",
    "passwordMin": "Açar sözi azyndan 6 simwoldan ybarat bolmaly.",
    "passwordsMustMatch": "Açar sözleri biri-birine gabat gelmeýär.",
    "outOfStock": "Bu sagat häzirki wagtda ammarda ýok.",
    "generic": "Garaşylmadyk ýalňyşlyk ýüze çykdy. Täzeden synanyşyp görüň.",
    "unauthorized": "Rugsat berilmedik giriş. Ulgama giriň.",
    "forbidden": "Bu amaly ýerine ýetirmäge rugsadyňyz ýok.",
    "notFound": "Talap edilýän maglumat tapylmady.",
    "insufficientStock": "Ammarda ýeterlik haryt ýok."
  }
}
```

---

### 4.3 Russian Dictionary: `src/shared/i18n/ru.json`

```json
{
  "common": {
    "appName": "Sagat",
    "tagline": "Неподвластная времени элегантность и точность",
    "search": "Поиск часов по модели, бренду, артикулу...",
    "searchPlaceholder": "Поиск по бренду, модели, калибру...",
    "viewAll": "Смотреть все",
    "loading": "Загрузка...",
    "save": "Сохранить",
    "cancel": "Отмена",
    "delete": "Удалить",
    "edit": "Редактировать",
    "close": "Закрыть",
    "back": "Назад",
    "apply": "Применить",
    "reset": "Сбросить",
    "currency": "TMT",
    "all": "Все",
    "yes": "Да",
    "no": "Нет",
    "inStock": "В наличии",
    "outOfStock": "Нет в наличии",
    "lowStock": "Осталось всего {count} шт.!",
    "itemsCount": "Найдено {count} моделей часов",
    "page": "Страница {page} из {totalPages}"
  },
  "nav": {
    "home": "Главная",
    "catalog": "Каталог",
    "luxury": "Люкс",
    "sports": "Спортивные",
    "dress": "Классические",
    "daily": "Повседневные",
    "brands": "Бренды",
    "wishlist": "Избранное",
    "cart": "Корзина",
    "account": "Личный кабинет",
    "orders": "История заказов",
    "login": "Войти",
    "register": "Регистрация",
    "logout": "Выйти",
    "admin": "Панель администратора",
    "language": "Язык"
  },
  "catalog": {
    "title": "Коллекция наручных часов",
    "filterTitle": "Фильтр коллекции",
    "clearAll": "Сбросить все фильтры",
    "sortBy": "Сортировка",
    "sortNewest": "Новинки",
    "sortPriceAsc": "Цена: по возрастанию",
    "sortPriceDesc": "Цена: по убыванию",
    "sortRating": "По рейтингу покупателей",
    "filterMovement": "Тип механизма",
    "filterBrand": "Бренд",
    "filterCategory": "Категория",
    "filterStrap": "Материал ремешка / браслета",
    "filterCrystal": "Тип стекла",
    "filterDiameter": "Диаметр корпуса (мм)",
    "filterWaterResistance": "Водонепроницаемость",
    "filterPrice": "Ценовой диапазон (TMT)",
    "filterStockOnly": "Только в наличии",
    "minPrice": "Мин. TMT",
    "maxPrice": "Макс. TMT",
    "movements": {
      "AUTOMATIC": "Автоматический",
      "QUARTZ": "Кварцевый",
      "MECHANICAL": "Механический (ручной завод)",
      "SOLAR": "Солнечная батарея (Solar)"
    },
    "straps": {
      "STEEL": "Нержавеющая сталь",
      "LEATHER": "Натуральная кожа",
      "TITANIUM": "Титан",
      "SILICONE": "Силикон / Каучук",
      "FABRIC": "Ткань / NATO"
    },
    "crystals": {
      "SAPPHIRE": "Сапфировое стекло",
      "MINERAL": "Минеральное стекло",
      "HARDLEX": "Hardlex",
      "ACRYLIC": "Акриловое стекло"
    },
    "categories": {
      "LUXURY": "Люкс",
      "SPORTS": "Спортивные и дайверские",
      "DRESS": "Классические и вечерние",
      "DAILY": "Повседневные"
    },
    "waterResistances": {
      "3": "3 ATM (30м) - Защита от брызг",
      "5": "5 ATM (50м) - Повседневное плавание",
      "10": "10 ATM (100м) - Водный спорт и сноркелинг",
      "20": "20 ATM (200м) - Профессиональный дайвинг",
      "30": "30 ATM (300м+) - Глубоководные погружения"
    },
    "noResults": "По выбранным критериям часы не найдены.",
    "resetSuggestion": "Попробуйте сбросить фильтры или изменить поисковый запрос."
  },
  "product": {
    "specifications": "Технические характеристики",
    "movement": "Механизм",
    "caliber": "Калибр",
    "powerReserve": "Запас хода",
    "caseMaterial": "Материал корпуса",
    "caseDiameter": "Диаметр корпуса",
    "caseThickness": "Толщина корпуса",
    "lugWidth": "Ширина ушек",
    "lugToLug": "Длина от ушка до ушка (Lug-to-Lug)",
    "waterResistance": "Водонепроницаемость",
    "dialColor": "Цвет циферблата",
    "crystal": "Тип стекла",
    "caseback": "Задняя крышка",
    "bezel": "Безель",
    "strap": "Ремешок / Браслет",
    "strapColor": "Цвет ремешка",
    "clasp": "Тип застежки",
    "functions": "Функции и усложнения",
    "warranty": "Гарантийный срок",
    "origin": "Страна производства",
    "reference": "Артикул / Референс",
    "addToCart": "Добавить в корзину",
    "addToWishlist": "В избранное",
    "removeFromWishlist": "Удалить из избранного",
    "addedToCartSuccess": "Часы успешно добавлены в корзину!",
    "relatedWatches": "Вам также могут понравиться",
    "reviewsTitle": "Отзывы покупателей и оценки",
    "noReviews": "Пока нет отзывов. Будьте первым, кто поделится впечатлением об этой модели!",
    "writeReview": "Написать отзыв",
    "yourRating": "Ваша оценка",
    "yourReview": "Ваш отзыв",
    "reviewAuthor": "Ваше имя и фамилия",
    "submitReview": "Отправить отзыв",
    "reviewSuccess": "Спасибо! Ваш отзыв успешно отправлен."
  },
  "cart": {
    "title": "Ваша корзина",
    "empty": "Ваша корзина пуста.",
    "emptySubtitle": "Ознакомьтесь с нашей коллекцией швейцарских и японских часов.",
    "startShopping": "Перейти в каталог",
    "item": "Часы",
    "price": "Цена",
    "quantity": "Количество",
    "total": "Сумма",
    "subtotal": "Промежуточный итог",
    "shipping": "Стоимость доставки",
    "freeShipping": "Бесплатная доставка",
    "freeShippingThreshold": "Бесплатная доставка по Туркменистану при заказе от 1 000 TMT",
    "grandTotal": "Итого к оплате",
    "proceedCheckout": "Оформить заказ",
    "continueShopping": "Продолжить покупки",
    "remove": "Удалить из корзины",
    "stockLimitReached": "Превышено максимальное доступное количество ({count} шт.)"
  },
  "checkout": {
    "title": "Оформление заказа",
    "deliveryDetails": "Данные получателя и доставка",
    "fullName": "ФИО получателя",
    "fullNamePlaceholder": "например: Аман Мырадов",
    "phone": "Номер телефона (+993)",
    "phonePlaceholder": "65 123456",
    "city": "Город / Велаят",
    "cities": {
      "ashgabat": "г. Ашхабад",
      "mary": "Марыйский велаят",
      "lebap": "г. Туркменабат (Лебапский велаят)",
      "dashoguz": "Дашогузский велаят",
      "balkan": "г. Балканабат / Туркменбаши (Балканский велаят)",
      "ahal": "Ахалский велаят (г. Аркадаг / Аннау)"
    },
    "address": "Улица, дом, квартира / ориентир",
    "addressPlaceholder": "проспект Махтумкули, д. 42, кв. 18",
    "deliveryNotes": "Примечания к заказу (необязательно)",
    "paymentMethod": "Способ оплаты",
    "payments": {
      "cod": "Наличными при получении",
      "card": "Банковской картой при получении (POS-терминал Алтын Асыр)"
    },
    "orderSummary": "Содержимое заказа",
    "placeOrder": "Подтвердить заказ",
    "orderPlacedSuccess": "Спасибо! Ваш заказ успешно оформлен.",
    "orderReference": "Номер вашего заказа:",
    "keepReference": "Пожалуйста, сохраните номер заказа для отслеживания доставки."
  },
  "orders": {
    "myOrders": "История моих заказов",
    "orderId": "Заказ #",
    "date": "Дата оформления",
    "status": "Статус заказа",
    "totalAmount": "Общая сумма",
    "items": "Товары",
    "viewDetails": "Подробнее",
    "noOrders": "Вы пока не оформили ни одного заказа.",
    "statuses": {
      "PENDING": "Ожидает подтверждения",
      "PROCESSING": "Комплектуется и упаковывается",
      "SHIPPED": "Передан курьеру / В пути",
      "DELIVERED": "Успешно доставлен",
      "CANCELLED": "Заказ отменен"
    }
  },
  "reviews": {
    "title": "Отзывы покупателей и оценки",
    "averageRating": "Средний рейтинг",
    "basedOnReviews": "На основе {count} отзывов",
    "noReviews": "Пока нет отзывов. Будьте первым, кто поделится впечатлением об этой модели!",
    "writeReview": "Написать отзыв",
    "yourRating": "Ваша оценка",
    "yourReview": "Ваш отзыв",
    "reviewPlaceholder": "Поделитесь впечатлениями о дизайне, точности хода, комфорте и качестве сборки...",
    "reviewAuthor": "Ваше имя и фамилия",
    "authorPlaceholder": "например: Батыр Сапаров",
    "submitReview": "Отправить отзыв",
    "submitting": "Отправка...",
    "reviewSuccess": "Спасибо! Ваш отзыв успешно отправлен.",
    "ratingRequired": "Пожалуйста, выберите оценку от 1 до 5 звезд.",
    "commentRequired": "Пожалуйста, напишите текст отзыва.",
    "authorRequired": "Пожалуйста, укажите ваше имя.",
    "verifiedPurchase": "Проверенная покупка",
    "stars": "{count} Звезд"
  },
  "admin": {
    "dashboard": "Панель управления",
    "analytics": "Аналитика продаж и выручки",
    "totalRevenue": "Общая выручка (TMT)",
    "totalOrders": "Всего заказов",
    "averageOrderValue": "Средний чек (AOV)",
    "lowStockAlerts": "Заканчивающиеся товары (<= 3 шт.)",
    "topSelling": "Лидеры продаж",
    "manageWatches": "Управление каталогом часов",
    "addNewWatch": "Добавить новые часы",
    "editWatch": "Редактировать параметры",
    "deleteWatch": "Удалить часы",
    "confirmDelete": "Вы уверены, что хотите удалить эти часы из каталога?",
    "manageOrders": "Управление заказами",
    "orderStatus": "Изменить статус",
    "manageReviews": "Модерация отзывов покупателей",
    "approveReview": "Одобрить",
    "deleteReview": "Удалить отзыв",
    "filterOrders": "Фильтр заказов по статусу",
    "table": {
      "id": "ID",
      "image": "Фото",
      "model": "Бренд и Модель",
      "ref": "Артикул #",
      "category": "Категория",
      "movement": "Механизм",
      "price": "Цена (TMT)",
      "stock": "Остаток",
      "actions": "Действия"
    }
  },
  "auth": {
    "signInTitle": "Вход в Sagat",
    "signUpTitle": "Регистрация нового покупателя",
    "email": "Электронная почта",
    "password": "Пароль",
    "confirmPassword": "Подтверждение пароля",
    "name": "Имя и фамилия",
    "signInButton": "Войти",
    "signUpButton": "Зарегистрироваться",
    "dontHaveAccount": "Еще нет аккаунта?",
    "alreadyHaveAccount": "Уже зарегистрированы?",
    "invalidCredentials": "Неверный адрес электронной почты или пароль.",
    "emailInUse": "Пользователь с такой электронной почтой уже существует.",
    "profile": "Профиль покупателя"
  },
  "errors": {
    "required": "Это поле обязательно для заполнения.",
    "invalidEmail": "Введите корректный адрес электронной почты.",
    "passwordMin": "Пароль должен содержать не менее 6 символов.",
    "passwordsMustMatch": "Пароли не совпадают.",
    "outOfStock": "Данная модель часов временно отсутствует на складе.",
    "generic": "Произошла непредвиденная ошибка. Пожалуйста, повторите попытку.",
    "unauthorized": "Неавторизованный доступ. Пожалуйста, войдите в систему.",
    "forbidden": "У вас нет прав для выполнения этой операции.",
    "notFound": "Запрашиваемый ресурс не найден.",
    "insufficientStock": "Недостаточно товара на складе."
  }
}
```

---

## 5. Automated Verification Code Blueprint

To guarantee 100% key parity across all three languages and prevent missing keys in future milestones, the following unit test suite must be included in `tests/unit/i18n.test.ts`:

```typescript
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
```

---

## 6. Monetary Formatter Unit Test Blueprint

To verify `src/shared/constants.ts` functions (`formatTMT`, `calculateCartTotals`, `generateOrderReference`), the following unit test suite must be included in `tests/unit/constants.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import {
  formatTMT,
  calculateCartTotals,
  generateOrderReference,
  FREE_SHIPPING_THRESHOLD_TMT,
  STANDARD_SHIPPING_FEE_TMT,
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
  });

  it('provides free shipping for orders at or exceeding 1,000 TMT', () => {
    const items = [{ priceTMT: 480, quantity: 3 }]; // 1,440 TMT
    const totals = calculateCartTotals(items);
    expect(totals.subtotalTMT).toBe(1440);
    expect(totals.shippingFeeTMT).toBe(0);
    expect(totals.grandTotalTMT).toBe(1440);
    expect(totals.freeShippingEligible).toBe(true);
  });

  it('returns 0 for empty cart', () => {
    const totals = calculateCartTotals([]);
    expect(totals.subtotalTMT).toBe(0);
    expect(totals.shippingFeeTMT).toBe(0);
    expect(totals.grandTotalTMT).toBe(0);
    expect(totals.itemCount).toBe(0);
  });
});

describe('Order Reference Generator', () => {
  it('generates SAGAT-XXXXXX format with 6 digits', () => {
    const ref = generateOrderReference();
    expect(ref).toMatch(/^SAGAT-\d{6}$/);
  });
});
```

---

## 7. Downstream Implementation Dependencies

This shared layer establishes strict contracts required by all upcoming milestones:

1. **Milestone 1 Database Layer (`schema.sql` & `seed.ts`)**:
   - Column types and enum constraints directly mirror `MovementType`, `CrystalType`, `StrapMaterial`, `WatchCategory`, `OrderStatus`, and `PaymentMethod`.
   - Seed data uses `WatchTechnicalSpecs` attributes and trilingual descriptions (`descriptionEn`, `descriptionTk`, `descriptionRu`).
2. **Milestone 2 Backend REST API**:
   - Express route request/response typing imports `Watch`, `CartItem`, `Order`, `FilterParams`, `CatalogResponse`, `AdminAnalytics`.
   - Query builders use `SORT_OPTIONS` and `FilterParams`.
3. **Milestone 3 & 4 Frontend Client**:
   - React components consume `I18nContextValue`, `TURKMENISTAN_REGIONS`, `formatTMT`, and dictionaries.
   - 100% key parity ensures no component renders fallback or missing key strings in any language.
