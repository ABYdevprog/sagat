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
