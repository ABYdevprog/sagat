# Handoff Report: State Management & Localization Architecture Blueprint (Milestone 3)

**Author**: `explorer_m3_1` (Codebase Explorer)  
**Date**: 2026-10-28T22:38:00Z  
**Target Milestone**: Milestone 3 (Customer Storefront UI)  
**Status**: COMPLETE (Hard Handoff)

---

## 1. Observation

### 1.1 Authoritative Requirements & Environment
- **`ORIGINAL_REQUEST.md` (lines 5-6, 12-20)**:
  - Application must natively support Turkmen (`tk`), Russian (`ru`), and English (`en`) with all pricing and transactions denominated strictly in Turkmenistani Manat (`TMT`).
  - Seamless language switching with all UI labels, catalog, navigation, and messages translated.
  - Multi-faceted catalog filtering and search.
  - Favorites/Wishlist system.
  - Persistent shopping cart supporting additions, inventory-validated quantity updates, item removals, subtotal/shipping/total calculations in TMT.
  - Guest and authenticated user flows with order tracking.
- **`PROJECT.md` (lines 8-10, 56-91, 148, 204-222)**:
  - Frontend stack: Vite + React 18 + TypeScript + Tailwind CSS + Lucide React.
  - State management & localization located at `src/client/context/` (`I18nContext.tsx`, `AuthContext.tsx`, `CartContext.tsx`, `WishlistContext.tsx`) and `src/client/utils/` (`api.ts`, `formatters.ts`).
  - Port 3000 proxies `/api` to port 5000 (`vite.config.ts:14-19`).
- **`src/client/` Directory Status**:
  - `find_by_name` on `src/client` confirmed that the directory does not exist yet. Milestone 3 is responsible for creating and populating this frontend client layer.

### 1.2 Localization & Dictionaries
- **`src/shared/types.ts` (lines 295-315)**:
  - `SupportedLocale = 'tk' | 'ru' | 'en'`
  - 11 namespaces: `'common' | 'nav' | 'catalog' | 'product' | 'cart' | 'checkout' | 'orders' | 'reviews' | 'admin' | 'auth' | 'errors'`
  - `I18nContextValue` defines `{ locale, setLocale, t(keyPath, variables) }`
- **`src/shared/constants.ts` (lines 23-31)**:
  - `DEFAULT_LOCALE = 'tk'`, `FALLBACK_LOCALE = 'en'`, `SUPPORTED_LOCALES = ['tk', 'ru', 'en']`
  - `LOCALE_METADATA`:
    - `tk`: `{ nativeName: 'Türkmençe', englishName: 'Turkmen', flag: '🇹🇲' }`
    - `ru`: `{ nativeName: 'Русский', englishName: 'Russian', flag: '🇷🇺' }`
    - `en`: `{ nativeName: 'English', englishName: 'English', flag: '🇬🇧' }`
- **`src/shared/i18n/*.json`**:
  - Dictionaries exist at `src/shared/i18n/en.json`, `tk.json`, `ru.json`.
  - All 3 files contain 294 lines and 100% key parity across all 11 namespaces (verified in `tests/unit/i18n.test.ts:27-33`).
  - Variables in strings use curly-bracket interpolation syntax: e.g. `"lowStock": "Only {count} left!"`, `"page": "Page {page} of {totalPages}"`, `"itemsCount": "{count} watches found"`.

### 1.3 Backend Authentication & User Contracts
- **`src/server/routes/auth.ts` (lines 52-168, 173-258)**:
  - `POST /api/auth/register`: accepts `{ email, password, fullName, phone, address, city }`; returns HTTP 201 `{ token, accessToken, user }`. Rejects duplicate emails with HTTP 409 Conflict. Requires passwords with min 8 characters, 1 uppercase, 1 lowercase, 1 number.
  - `POST /api/auth/login`: accepts `{ email, password }`; returns HTTP 200 `{ token, accessToken, user }`. Rejects invalid credentials with HTTP 401 Unauthorized.
  - `GET /api/auth/profile` and `GET /api/auth/me`: requires Bearer token, returns `User` DTO.
  - `PUT /api/auth/profile`: updates user profile details and returns updated `User` DTO.
  - Seed credentials:
    - Admin: `admin@sagat.tm` / `Admin123!`
    - Customer: `customer@sagat.tm` / `Customer123!`
- **`src/server/middleware/auth.ts` (lines 47-113)**:
  - Expects `Authorization: Bearer <token>`.
  - Token signed with `JWT_SECRET`, expires in 7 days, contains `{ id, email, role, fullName }`.
  - `optionalAuth` extracts `req.user` if valid token is provided, without failing if omitted.

### 1.4 Backend Cart & Wishlist Contracts
- **`src/server/routes/cart.ts` (lines 15-49, 126-300)**:
  - Cart identification in `getOrCreateCart`:
    - If authenticated (`req.user?.id`), associates cart with `userId`.
    - If unauthenticated guest, inspects `x-cart-session-id`, `x-guest-session-id`, `x-guest-id`, `body.sessionId`, `query.sessionId`.
  - Endpoints:
    - `GET /api/cart`: returns `{ id, items, itemCount, subtotalTMT, shippingFeeTMT, totalTMT, grandTotalTMT, freeShippingEligible, currency }`.
    - `POST /api/cart` & `POST /api/cart/items`: accepts `{ watchId, quantity }`. Validates `quantity <= availableStock`. Returns updated cart payload.
    - `PUT /api/cart/:watchId` & `PATCH /api/cart/items/:itemId`: accepts `{ quantity }`. If `quantity <= 0`, removes item. Rejects `quantity > availableStock` with HTTP 400 InsufficientStock.
    - `DELETE /api/cart/:watchId` & `DELETE /api/cart/items/:itemId`: removes item and returns updated cart.
    - `DELETE /api/cart`: clears cart.
- **`src/server/routes/wishlist.ts` (lines 10-161)**:
  - Guarded with `authenticateToken` (HTTP 401 if unauthenticated).
  - `GET /api/wishlist`: returns `{ items: Watch[], count }`.
  - `POST /api/wishlist`: accepts `{ watchId }`, idempotent insert with `ON CONFLICT DO NOTHING`.
  - `POST /api/wishlist/sync`: accepts `{ watchIds: string[] }`, batch migrates client/guest favorites to authenticated user.
  - `DELETE /api/wishlist/:watchId`: removes watch from wishlist.
- **`src/shared/constants.ts` (lines 46-47, 124-171)**:
  - `FREE_SHIPPING_THRESHOLD_TMT = 1000`
  - `STANDARD_SHIPPING_FEE_TMT = 50`
  - `formatTMT(amount, forceDecimals)`: formats monetary amounts strictly as e.g. `"175,000 TMT"` or `"175,000.00 TMT"`.
  - `calculateCartTotals(items)`: deterministic calculation of subtotal, shipping fee, grand total, and free shipping eligibility.
  - `HorologicalValidators.isTMTFormatted` in `tests/e2e/test-client.ts:176-179` strictly validates:
    `/^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/`

---

## 2. Logic Chain

1. **Context Hierarchy**:
   The application requires language, authentication, cart, and wishlist state to be accessible across any view (storefront navbar, catalog filters, PDP, drawer, checkout, and admin panel). The logical provider nesting order must be:
   `I18nProvider` -> `AuthProvider` -> `CartProvider` -> `WishlistProvider` -> Router (`App`).
   - `I18nProvider` is outermost because all subsequent contexts and error messages rely on trilingual strings.
   - `AuthProvider` wraps `CartProvider` and `WishlistProvider` so that login/logout state transitions can trigger automated cart and wishlist synchronization.

2. **Guest vs Authenticated State Partitioning**:
   - For guests, the frontend must generate and persist a stable UUID in `localStorage` (`'sagat_cart_session_id'`). This session ID must be passed on all API requests via header `x-cart-session-id`.
   - For wishlists, since the backend `/api/wishlist` requires authentication (HTTP 401), guest wishlists must be maintained in `localStorage` (`'sagat_guest_wishlist'`) as an array of watch IDs.
   - Upon successful login or registration, the frontend must:
     a) Trigger `POST /api/wishlist/sync` with `{ watchIds: guestWishlist }` and clear local guest wishlist.
     b) Merge guest cart items into the authenticated user's cart by calling `POST /api/cart` for each item, reconciling quantities with available inventory.

3. **Optimistic Updates & Resilience**:
   - E-commerce user experience requires immediate feedback when clicking "Add to Cart", altering quantity, or toggling wishlist stars.
   - The UI must optimistically update local state while dispatching the background API request.
   - If the API returns an error (e.g. `InsufficientStock` or network drop), the context must revert the optimistic change and notify the user with a localized error string from `errors.insufficientStock` or `errors.generic`.

4. **Monetary & Date Formatting Determinism**:
   - Requirements strictly mandate all pricing in `TMT`. E2E tests specifically reject foreign currency identifiers (USD, EUR) and validate exact comma-separated strings matching `/^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/`.
   - Therefore, `src/client/utils/formatters.ts` must directly reuse `formatTMT` and `calculateCartTotals` from `src/shared/constants.ts` to prevent any financial divergence between backend and frontend.

---

## 3. Caveats

1. **Single-Page Application Reloads**:
   Token expiration (7 days) and cart sessions must be resilient to browser reloads. Initial context states must read synchronously from `localStorage` during React state initialization to avoid layout/auth flashing.
2. **Guest Cart Merging Limit**:
   When replaying guest cart items to the user cart upon login, if an item already exists in the user's cart, the combined quantity could exceed `stockCount`. The merge routine must clamp the added quantity to `watch.stockCount - existingQty` or report an inventory warning.
3. **No Direct Source Changes in this Phase**:
   Per the agent instructions, this report is strictly a design blueprint. No files under `src/client/` were written or altered during this turn.

---

## 4. Conclusion: State Management & Localization Blueprint

### Blueprint 1: `I18nContext.tsx` (`src/client/context/I18nContext.tsx`)

#### Purpose
Manages trilingual UI localization across Turkmen (`tk`), Russian (`ru`), and English (`en`), with instant client-side switching, `localStorage` persistence, dot-notation key lookup, and parameter interpolation.

#### Data Structures & Contracts
```typescript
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
  currentLocaleMeta: typeof LOCALE_METADATA[SupportedLocale];
}
```

#### Key Implementation Details
1. **Dictionary Storage**:
   Store imported JSON dictionaries in a static map:
   ```typescript
   const DICTIONARIES: Record<SupportedLocale, Record<string, any>> = {
     tk: tkDict,
     ru: ruDict,
     en: enDict,
   };
   ```
2. **Persistence & HTML sync**:
   - Key: `'sagat_locale'`.
   - Initializer checks `localStorage.getItem('sagat_locale')`. If matches `'tk' | 'ru' | 'en'`, uses it; otherwise falls back to `DEFAULT_LOCALE` (`'tk'`).
   - `useEffect` synchronizes `document.documentElement.lang = locale` and `localStorage.setItem('sagat_locale', locale)`.
3. **Keypath Resolution & Interpolation Algorithm**:
   ```typescript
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
   ```
   `t(keyPath, variables)`:
   - Check `resolveKey(DICTIONARIES[locale], keyPath)`.
   - If null, fallback to `resolveKey(DICTIONARIES[FALLBACK_LOCALE], keyPath)`.
   - If still null, return `keyPath`.
   - Apply `interpolate(template, variables)`.
4. **Custom Hook**:
   ```typescript
   export function useI18n(): I18nContextType {
     const context = useContext(I18nContext);
     if (!context) {
       throw new Error('useI18n must be used within an I18nProvider');
     }
     return context;
   }
   ```

---

### Blueprint 2: `AuthContext.tsx` (`src/client/context/AuthContext.tsx`)

#### Purpose
Maintains user authentication state, token persistence, login/registration workflows, customer profile synchronization, and role-based permissions (`isAdmin`, `isCustomer`).

#### Data Structures & Contracts
```typescript
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, LoginPayload, RegisterPayload, UpdateProfilePayload, AuthResponse } from '../../shared/types';
import { api, setAuthToken, clearAuthToken } from '../utils/api';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (credentials: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  updateProfile: (data: UpdateProfilePayload) => Promise<User>;
  refreshProfile: () => Promise<User | null>;
}
```

#### Key Implementation Details
1. **Persistence Keys**:
   - Token: `'sagat_token'`
   - Cached User: `'sagat_user'`
2. **Initialization Lifecycle**:
   - On mount, reads initial token from `localStorage.getItem('sagat_token')`.
   - If token exists, sets in-memory API authorization header via `setAuthToken(token)`.
   - Asynchronously calls `GET /api/auth/profile` to validate token freshness:
     - If successful (200), updates `user` state and updates cached `'sagat_user'`.
     - If 401 Unauthorized, automatically triggers `logout()`.
     - Marks `isLoading = false` after check completes.
3. **Login & Registration Flow**:
   - `login(payload)`:
     - Dispatches `POST /api/auth/login`.
     - Extracts `token` and `user` from response.
     - Saves token to `localStorage` and `setAuthToken(token)`.
     - Updates `user` state.
     - Returns `user`.
   - `register(payload)`:
     - Dispatches `POST /api/auth/register`.
     - Sets token and user state identically.
4. **Logout**:
   - Removes `'sagat_token'` and `'sagat_user'`.
   - Calls `clearAuthToken()`.
   - Resets `user` state to `null`.
5. **Computed Helpers**:
   - `isAuthenticated = Boolean(user && token)`
   - `isAdmin = Boolean(user && user.role?.toUpperCase() === 'ADMIN')`
6. **Custom Hook**:
   ```typescript
   export function useAuth(): AuthContextType {
     const context = useContext(AuthContext);
     if (!context) {
       throw new Error('useAuth must be used within an AuthProvider');
     }
     return context;
   }
   ```

---

### Blueprint 3: `CartContext.tsx` & `WishlistContext.tsx`

#### 3.1 `CartContext.tsx` (`src/client/context/CartContext.tsx`)

##### Purpose
Orchestrates shopping cart state for both anonymous guests and registered customers, handles optimistic inventory bounds checking, merges carts upon authentication, and deterministically computes totals in TMT.

##### Data Structures & Contracts
```typescript
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Watch, CartItem, CartCalculation } from '../../shared/types';
import { calculateCartTotals } from '../../shared/constants';
import { api, getCartSessionId } from '../utils/api';
import { useAuth } from './AuthContext';

export interface ExtendedCartItem extends CartItem {
  brand?: string;
  modelName?: string;
  referenceNumber?: string;
  priceTMT: number;
  itemTotalTMT: number;
  availableStock: number;
  thumbnailUrl: string;
}

export interface CartContextType {
  cart: CartCalculation | null;
  items: ExtendedCartItem[];
  itemCount: number;
  subtotalTMT: number;
  shippingFeeTMT: number;
  grandTotalTMT: number;
  freeShippingEligible: boolean;
  isLoading: boolean;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  addItem: (watch: Watch, quantity?: number) => Promise<boolean>;
  updateQuantity: (watchId: string, quantity: number) => Promise<boolean>;
  removeItem: (watchId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refreshCart: () => Promise<void>;
}
```

##### Key Operational Mechanisms
1. **Session Handling**:
   - `getCartSessionId()` guarantees a non-empty guest session token (`sagat_cart_session_id`) attached to all cart requests via `x-cart-session-id`.
2. **Optimistic Updates & Inventory Bounds Checking**:
   - `addItem(watch, quantity = 1)`:
     - Check local stock: find item in current `items`. `currentQty = existing ? existing.quantity : 0`.
     - `targetQty = currentQty + quantity`.
     - If `targetQty > watch.stockCount`, return `false` or reject with `InsufficientStock` error without hitting API.
     - Optimistically mutate `items` array and recalculate totals locally with `calculateCartTotals`.
     - Execute `POST /api/cart` with `{ watchId: watch.id, quantity }`.
     - On success: sync state with server payload.
     - On failure: roll back `items` to previous snapshot.
   - `updateQuantity(watchId, newQty)`:
     - If `newQty <= 0`, delegates to `removeItem`.
     - Validates `newQty <= item.availableStock`.
     - Optimistically updates `item.quantity`, recalculates `calculateCartTotals`.
     - Executes `PUT /api/cart/${watchId}` with `{ quantity: newQty }`.
     - Syncs server response or rolls back.
3. **Guest to Authenticated Cart Sync**:
   - In `useEffect` monitoring `user`:
   - When transitioning from guest (`previousUser === null`) to authenticated (`user !== null`):
     - Take snapshot of local guest cart items.
     - Fetch user's server cart (`GET /api/cart`).
     - For any watch that existed in guest cart but not in user's cart (or has higher quantity), issue `POST /api/cart` to merge.
     - Reload final consolidated cart.

---

#### 3.2 `WishlistContext.tsx` (`src/client/context/WishlistContext.tsx`)

##### Purpose
Manages customer saved watches (favorites) with instant star-toggle responsiveness, guest localStorage fallback, and automatic migration via `POST /api/wishlist/sync` upon authentication.

##### Data Structures & Contracts
```typescript
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Watch } from '../../shared/types';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

export interface WishlistContextType {
  wishlistIds: Set<string>;
  wishlistWatches: Watch[];
  wishlistCount: number;
  isLoading: boolean;
  isInWishlist: (watchId: string) => boolean;
  toggleWishlist: (watch: Watch) => Promise<void>;
  addToWishlist: (watch: Watch) => Promise<void>;
  removeFromWishlist: (watchId: string) => Promise<void>;
  moveToCart: (watch: Watch) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}
```

##### Key Operational Mechanisms
1. **Dual Storage Architecture**:
   - **Guest Mode (`!isAuthenticated`)**:
     - Persists watch IDs array in `localStorage` under `'sagat_guest_wishlist'`.
     - Populates `wishlistWatches` from cached data or on-demand catalog fetch.
   - **Authenticated Mode (`isAuthenticated`)**:
     - Dispatches directly to `/api/wishlist` endpoints (`GET`, `POST`, `DELETE`).
2. **Synchronization on Login**:
   - When `user` logs in and `sagat_guest_wishlist` has IDs:
     - Calls `POST /api/wishlist/sync` with `{ watchIds: guestList }`.
     - Clears `'sagat_guest_wishlist'` from `localStorage`.
     - Refreshes server wishlist (`GET /api/wishlist`).
3. **Move to Cart**:
   - `moveToCart(watch)`: invokes `addItem(watch, 1)` from `CartContext`, then removes from wishlist upon success.

---

### Blueprint 4: API Client Utility (`src/client/utils/api.ts`)

#### Purpose
Unified HTTP request layer providing automatic `/api` base routing, Bearer JWT injection, guest cart session propagation, and standardized error normalization.

#### Structure & Methods
```typescript
export interface ApiResponse<T = any> {
  data: T;
  status: number;
  ok: boolean;
  headers: Headers;
}

export interface ApiError {
  status: number;
  code: string;       // e.g. 'ValidationError' | 'InsufficientStock' | 'Unauthorized' | 'NotFound' | 'NetworkError'
  message: string;
  details?: any;
  availableStock?: number;
  requested?: number;
  watchId?: string;
}

export function getCartSessionId(): string {
  let id = localStorage.getItem('sagat_cart_session_id');
  if (!id) {
    id = 'guest_' + crypto.randomUUID();
    localStorage.setItem('sagat_cart_session_id', id);
  }
  return id;
}

export function setAuthToken(token: string): void {
  localStorage.setItem('sagat_token', token);
}

export function clearAuthToken(): void {
  localStorage.removeItem('sagat_token');
  localStorage.removeItem('sagat_user');
}
```

#### Request Handling & Error Normalization
```typescript
class ApiClient {
  private baseUrl: string = '/api';

  async request<T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    endpoint: string,
    body?: any,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
    const token = localStorage.getItem('sagat_token');
    const sessionId = getCartSessionId();

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'x-cart-session-id': sessionId,
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (body !== undefined && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
        ...options,
      });
    } catch (err: any) {
      const netError: ApiError = {
        status: 0,
        code: 'NetworkError',
        message: err.message || 'Unable to connect to the server. Please check your internet connection.',
      };
      throw netError;
    }

    let data: any = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    if (!response.ok) {
      const errorObj: ApiError = {
        status: response.status,
        code: data?.error || (response.status === 401 ? 'Unauthorized' : response.status === 403 ? 'Forbidden' : 'ApiError'),
        message: data?.message || data?.error || `HTTP error ${response.status}`,
        details: data,
        availableStock: data?.availableStock,
        requested: data?.requested,
        watchId: data?.watchId,
      };

      // Auto-clear invalid token on 401
      if (response.status === 401 && token) {
        clearAuthToken();
      }

      throw errorObj;
    }

    return data as T;
  }

  get<T = any>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let qs = '';
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          if (Array.isArray(v)) {
            v.forEach(val => searchParams.append(k, String(val)));
          } else {
            searchParams.append(k, String(v));
          }
        }
      });
      const str = searchParams.toString();
      if (str) qs = `?${str}`;
    }
    return this.request<T>('GET', `${endpoint}${qs}`);
  }

  post<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  put<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('PUT', endpoint, body);
  }

  patch<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('PATCH', endpoint, body);
  }

  delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>('DELETE', endpoint);
  }
}

export const api = new ApiClient();
```

---

### Blueprint 5: Client Formatters Utility (`src/client/utils/formatters.ts`)

#### Purpose
Centralized horological, monetary, and date formatting utilities for client rendering, ensuring 100% test compatibility with `HorologicalValidators.isTMTFormatted`.

#### Functions & Implementations
```typescript
import { SupportedLocale } from '../../shared/types';
import { formatTMT as sharedFormatTMT, TURKMENISTAN_REGIONS } from '../../shared/constants';

/**
 * Standardized TMT currency formatter.
 * Produces e.g. "45,000 TMT", "12,800.00 TMT", "550 TMT"
 * Strictly complies with E2E regex: /^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/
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
  const match = TURKMENISTAN_REGIONS.find(r => r.id.toLowerCase() === regionId.toLowerCase());
  if (!match) return regionId;
  if (locale === 'tk') return match.nameTk;
  if (locale === 'ru') return match.nameRu;
  return match.nameEn;
}
```

---

## 5. Verification Method

### 5.1 Verification Commands
To verify the implementation once coded:

1. **Static Analysis & Type Checking**:
   ```bash
   npm run lint
   # executes: tsc --noEmit
   ```
   *Expected outcome*: 0 TypeScript errors across client and server files.

2. **Unit Tests (Localization & Constants)**:
   ```bash
   npx vitest run tests/unit/i18n.test.ts tests/unit/constants.test.ts
   ```
   *Expected outcome*: 100% pass, verifying dictionary parity and `formatTMT` calculation logic.

3. **E2E Customer Workflows & Localization Tests**:
   ```bash
   npx vitest run tests/e2e/tier1-catalog-localization.test.ts
   npx vitest run tests/e2e/tier1-customer-workflows.test.ts
   npx vitest run tests/e2e/tier4-scenarios.test.ts
   ```
   *Expected outcome*: All test suites pass with backend server running.

### 5.2 Files to Inspect
- `src/client/context/I18nContext.tsx`
- `src/client/context/AuthContext.tsx`
- `src/client/context/CartContext.tsx`
- `src/client/context/WishlistContext.tsx`
- `src/client/utils/api.ts`
- `src/client/utils/formatters.ts`

### 5.3 Invalidation Conditions
- Any changes to `src/shared/types.ts` modifying `SupportedLocale`, `Watch`, `CartItem`, `Order`, or `User`.
- Modification to `src/server/routes/cart.ts` changing session header names or cart response payload shapes.
- Modifying `src/shared/constants.ts:formatTMT` to omit the `" TMT"` suffix or altering thousand separator rules.
