# Milestone 3 Architecture Blueprint: Cart, Checkout, Auth & Frontend Root Setup

## 1. Observation

### 1.1 Inspected File Paths and Core Contracts
1. **`ORIGINAL_REQUEST.md` (lines 18–20, 39–42)**:
   - Demands persistent shopping cart with inventory bounds checking, subtotal/total calculations denominated strictly in Turkmenistani Manat (`TMT`).
   - Demands complete checkout flow collecting delivery and payment details, validating stock, atomically decrementing inventory, generating confirmed order reference `SAGAT-XXXXXX`, and tracking status.
   - Demands customer profile with order history and order cancellation capabilities.
   - Demands trilingual localization in Turkmen (`tk`), Russian (`ru`), and English (`en`).
2. **`PROJECT.md` (lines 56–96, 129–132, 213–222)**:
   - Specifies frontend architecture: Vite + React 18 + TypeScript + Tailwind CSS + Lucide React.
   - Defines `CartDrawer`, `CartPage`, `CheckoutPage`, `OrderConfirmationPage`, `ProfilePage`, `LoginPage`, `RegisterPage`.
   - Outlines `FREE_SHIPPING_THRESHOLD_TMT = 1000` (delivery free for orders >= 1,000 TMT, otherwise 50 TMT standard shipping fee).
   - Standard order reference format: `SAGAT-XXXXXX` (e.g. `SAGAT-482910`).
   - Order status transitions: `PENDING -> PROCESSING -> SHIPPED -> DELIVERED` or `CANCELLED`. Cancellation automatically restocks items.
3. **`src/server/routes/cart.ts` (lines 13–120, 135–299)**:
   - Guest & authenticated cart resolution: supports `x-cart-session-id`, `x-guest-session-id`, `x-guest-id`, query `sessionId`, or JWT bearer token.
   - `GET /api/cart`: returns `{ id, items, itemCount, subtotalTMT, shippingFeeTMT, totalTMT, grandTotalTMT, freeShippingEligible, currency: 'TMT' }`.
   - `POST /api/cart` & `POST /api/cart/items`: payload `{ watchId: string, quantity: number }`. Returns 400 with `{ error: 'InsufficientStock', message, availableStock }` if requested quantity exceeds stock.
   - `PUT /api/cart/:watchId` & `PATCH /api/cart/items/:itemId`: payload `{ quantity: number }`. Quantity <= 0 removes item.
   - `DELETE /api/cart/:watchId` & `DELETE /api/cart/items/:itemId`: deletes single line item.
   - `DELETE /api/cart`: clears active cart.
4. **`src/server/routes/orders.ts` & `src/server/app.ts` (lines 35–36, 74–271, 282–392)**:
   - Endpoints: `POST /api/checkout` and `POST /api/orders` both route to `handleOrderCheckout`.
   - Payload accepts `{ shippingAddress: { fullName, phone, city, addressLine, postalCode }, customer?: { fullName, email, phone }, paymentMethod?: string, notes?: string, items?: [...] }`. If `items` omitted, consumes current session/user cart and deletes cart items upon successful creation.
   - Atomic inventory verification: `UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?`. Throws HTTP 409 Conflict `{ error: 'INSUFFICIENT_STOCK', message: "...", watchId: "..." }` if stock is inadequate.
   - `GET /api/orders/my-orders`: returns customer order history list.
   - `GET /api/orders/track?orderNumber=...`: retrieves public tracking info by order number.
   - `PATCH /api/orders/:id/cancel`: customer or admin cancels order (allowed only if `PENDING` or `PROCESSING`), restoring stock atomically.
5. **`src/server/routes/auth.ts` (lines 52–168, 173–258)**:
   - `POST /api/auth/register`: requires `{ email, password, fullName, phone?, address?, city? }`. Password requires min 8 chars with uppercase, lowercase, and number. Email uniqueness verified case-insensitively (HTTP 409 on conflict).
   - `POST /api/auth/login`: `{ email, password }`. Returns `{ token, accessToken, user }` (HTTP 401 on bad credentials).
   - `GET /api/auth/me` & `GET /api/auth/profile`: returns profile.
   - `PUT /api/auth/profile`: updates name, phone, savedAddress.
6. **`src/shared/constants.ts` & `src/shared/types.ts`**:
   - `TURKMENISTAN_REGIONS`: `ashgabat`, `ahal`, `balkan`, `dashoguz`, `lebap`, `mary`.
   - `FREE_SHIPPING_THRESHOLD_TMT = 1000`.
   - `STANDARD_SHIPPING_FEE_TMT = 50`.
   - `PAYMENT_METHODS`: `'COD'` (Cash on Delivery), `'CARD'` (Altyn Asyr POS Card on Delivery).
   - `ORDER_STATUSES`: `'PENDING'`, `'PROCESSING'`, `'SHIPPED'`, `'DELIVERED'`, `'CANCELLED'`.
   - `formatTMT(amount: number, forceDecimals?: boolean)`: outputs e.g. `"12,800 TMT"`.
7. **`tailwind.config.js`**:
   - Custom palette: `gold` (50..900, brand anchor `#C59A27`), `obsidian` (800 `#1A1D20`, 900 `#111315`, 950 `#0A0B0D`).
   - Fonts: `serif: ['Cinzel', 'Playfair Display', 'Georgia', 'serif']`, `sans: ['Inter', 'system-ui', 'sans-serif']`.

### 1.2 Build and Lint Status Checks
- `npm run lint` (`tsc --noEmit`): **Exited with code 0** (compilation is currently clean across existing shared and server code).
- `npm run test` (`vitest run tests/unit`): **Passed 4/4 test files, 42/42 tests passing**.
- `npm run build:client` (`vite build`): **Exited with code 1** with verbatim error:
  `Could not resolve entry module "index.html"` because `index.html` and `src/client/` have not yet been instantiated.

---

## 2. Logic Chain

```
[Observation: Empty src/client & missing index.html]
    │
    ▼
(Step 1: Frontend Root Setup)
    ├── Create `index.html` with title "Sagat - Luxury & Lifestyle Watches", Cinzel/Inter typography, and `<div id="root"></div>`
    ├── Create `src/client/main.tsx` mounting `<App />` via React 18 `createRoot`
    ├── Create `src/client/index.css` importing Tailwind directives & horological luxury styling
    └── Create `src/client/App.tsx` configuring Provider hierarchy (I18n -> Auth -> Wishlist -> Cart -> Router)
    │
    ▼
(Step 2: Cart System Dual Interface)
    ├── `CartDrawer.tsx`: Global slide-over overlay triggered from navigation or "Add to Cart"
    │   ├── Stock bounds guard on (+) button (`disabled` if `quantity >= availableStock`)
    │   ├── Free shipping progress bar (`subtotal / 1000 * 100%`) showing remaining TMT
    │   └── One-click navigation to `/checkout` or full `/cart`
    └── `CartPage.tsx`: Dedicated responsive view with 2/3 items table and 1/3 sticky order summary
    │
    ▼
(Step 3: Atomic Checkout & Conflict Recovery)
    ├── `CheckoutPage.tsx`: Multi-step form for Turkmenistan regions, contact info, and payment mode
    ├── Form values pre-filled from authenticated user profile (`AuthContext`)
    ├── Submits to `POST /api/checkout`
    └── On HTTP 409 Conflict (`INSUFFICIENT_STOCK`):
        ├── Preserves user-entered address & payment state
        ├── Displays non-destructive conflict alert with the offending watch model
        └── Provides "Refresh Cart" CTA to synchronize line items with latest inventory
    │
    ▼
(Step 4: Post-Checkout & Customer Order Management)
    ├── `OrderConfirmationPage.tsx`:
    │   ├── Prominent `SAGAT-XXXXXX` order reference box with one-click copy
    │   ├── 4-stage tracking timeline (Pending -> Processing -> Shipped -> Delivered)
    │   └── Complete line items and TMT financial summary
    └── `ProfilePage.tsx`:
        ├── Personal details editor (`PUT /api/auth/profile`)
        ├── Order history list with semantic status pills (Amber, Blue, Indigo, Green, Rose)
        └── Cancellation trigger invoking `PATCH /api/orders/:id/cancel` (re-stocks inventory)
    │
    ▼
(Step 5: Customer Authentication)
    ├── `LoginPage.tsx`: Email/password form with trilingual error feedback & quick test credentials
    └── `RegisterPage.tsx`: Strong password validation matching server rules (8+ chars, upper/lower/digits)
```

---

## 3. Caveats

1. **Read-Only Scope**: This report provides architectural specifications and complete drop-in blueprints. In accordance with agent rules, no production source code has been written or modified in `src/client` during this exploration turn.
2. **Integration with Peer Explorers**:
   - `explorer_m3_1` is specifying `I18nContext`, `AuthContext`, `CartContext`, `WishlistContext`, `api.ts`, and `formatters.ts`. The blueprints herein are designed to consume those contracts seamlessly.
   - `explorer_m3_2` is specifying `CatalogPage`, `FilterSidebar`, `WatchCard`, and `ProductDetailPage`. Both `CartDrawer` and `CartPage` cross-link smoothly with `/catalog` and `/watch/:id`.
3. **Turkmenistan Delivery Constraints**: Regional selection is strictly locked to the 6 official administrative divisions (`TURKMENISTAN_REGIONS` from `src/shared/constants.ts`) to ensure operational consistency with local logistics.

---

## 4. Conclusion & Architectural Blueprints

### Blueprint 1: Root Setup

#### 1.1 `index.html`
**Location**: `index.html` (Repository Root)
```html
<!DOCTYPE html>
<html lang="tk" class="dark">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23C59A27' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='7'/><polyline points='12 9 12 12 13.5 13.5'/><path d='M16.51 17.35l-.35 3.83a2 2 0 0 1-2 1.82H9.83a2 2 0 0 1-2-1.82l-.35-3.83m.01-10.7l.35-3.83A2 2 0 0 1 9.83 1h4.35a2 2 0 0 1 2 1.82l.35 3.83'/></svg>" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Sagat - Turkmenistan's Premier Luxury & Lifestyle Watch Platform. Curated horological masterpieces denominated in Turkmenistani Manat (TMT)." />
    <meta name="theme-color" content="#0A0B0D" />
    <title>Sagat - Luxury & Lifestyle Watches | Wagtyň dowamynda öçmejek gözellik</title>

    <!-- Google Fonts: Cinzel (Luxury Serif) & Inter (Modern Sans) -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
  </head>
  <body class="bg-obsidian-950 text-gray-100 antialiased selection:bg-gold-500 selection:text-obsidian-950 min-h-screen">
    <div id="root"></div>
    <script type="module" src="/src/client/main.tsx"></script>
  </body>
</html>
```

#### 1.2 `src/client/index.css`
**Location**: `src/client/index.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background-color: #0A0B0D;
    color: #F3F4F6;
    overflow-x: hidden;
  }

  h1, h2, h3, .font-serif {
    font-family: 'Cinzel', 'Playfair Display', Georgia, serif;
  }
}

/* Custom Luxury Gold Scrollbar */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #111315;
}

::-webkit-scrollbar-thumb {
  background: #7E5916;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #C59A27;
}

/* Animation utilities for slide-overs */
@keyframes slideInRight {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

.animate-slide-in-right {
  animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```

#### 1.3 `src/client/main.tsx`
**Location**: `src/client/main.tsx`
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Failed to find the root element in index.html');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

#### 1.4 `src/client/App.tsx`
**Location**: `src/client/App.tsx`
```tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { I18nProvider } from './context/I18nContext';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import { CartProvider } from './context/CartContext';

import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import CartDrawer from './components/cart/CartDrawer';

import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import WishlistPage from './pages/WishlistPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <BrowserRouter>
              <div className="flex flex-col min-h-screen bg-obsidian-950 text-gray-100">
                <Header />
                <main className="flex-grow">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/catalog" element={<CatalogPage />} />
                    <Route path="/watch/:id" element={<ProductDetailPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
                    <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
                <Footer />
                <CartDrawer />
              </div>
            </BrowserRouter>
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
```

---

### Blueprint 2: `CartDrawer.tsx` & `CartPage.tsx`

#### 2.1 `src/client/components/cart/CartDrawer.tsx`
**Location**: `src/client/components/cart/CartDrawer.tsx`
```tsx
import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useI18n } from '../../context/I18nContext';
import { formatTMT, FREE_SHIPPING_THRESHOLD_TMT } from '../../../shared/constants';

export default function CartDrawer() {
  const { isDrawerOpen, closeDrawer, items, subtotalTMT, shippingFeeTMT, grandTotalTMT, freeShippingEligible, updateQuantity, removeItem } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpen) closeDrawer();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const freeShippingProgress = Math.min(100, Math.round((subtotalTMT / FREE_SHIPPING_THRESHOLD_TMT) * 100));
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_TMT - subtotalTMT);

  const handleCheckoutClick = () => {
    closeDrawer();
    navigate('/checkout');
  };

  const handleViewCartClick = () => {
    closeDrawer();
    navigate('/cart');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-300"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-obsidian-900 border-l border-gold-500/20 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out">
          
          {/* Drawer Header */}
          <div className="p-5 border-b border-gold-500/10 flex items-center justify-between bg-obsidian-950/50">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-5 h-5 text-gold-400" />
              <h2 className="font-serif text-lg font-bold text-white tracking-wide">
                {t('cart.title')}
              </h2>
              <span className="bg-gold-500/20 text-gold-300 text-xs px-2 py-0.5 rounded-full font-mono font-semibold">
                {items.length}
              </span>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-obsidian-800 transition"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Indicator */}
          <div className="bg-obsidian-950 px-5 py-3 border-b border-gold-500/10">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 text-gray-300">
                <Truck className="w-3.5 h-3.5 text-gold-400" />
                {freeShippingEligible ? (
                  <span className="text-emerald-400 font-medium">{t('cart.freeShipping')}!</span>
                ) : (
                  <span>
                    Add <strong className="text-gold-400 font-mono">{formatTMT(amountToFreeShipping)}</strong> for free delivery
                  </span>
                )}
              </span>
              <span className="font-mono text-gray-400">{freeShippingProgress}%</span>
            </div>
            <div className="w-full bg-obsidian-800 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-gradient-to-r from-gold-600 to-gold-400 h-full transition-all duration-300 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Drawer Body - Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 divide-y divide-gold-500/10">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-obsidian-800/80 border border-gold-500/20 flex items-center justify-center mb-4 text-gold-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-lg font-medium text-white mb-1">
                  {t('cart.empty')}
                </h3>
                <p className="text-sm text-gray-400 max-w-xs mb-6">
                  {t('cart.emptySubtitle')}
                </p>
                <button
                  onClick={() => { closeDrawer(); navigate('/catalog'); }}
                  className="px-5 py-2.5 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-semibold rounded-lg transition shadow-lg text-sm"
                >
                  {t('cart.startShopping')}
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id || item.watchId} className="pt-4 first:pt-0 flex gap-4">
                  {/* Watch Thumbnail */}
                  <div className="w-18 h-18 rounded-lg bg-obsidian-950 border border-gold-500/10 overflow-hidden flex-shrink-0">
                    <img
                      src={item.thumbnailUrl || (item as any).mainImage || '/placeholder-watch.png'}
                      alt={item.modelName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  {/* Watch Information */}
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold block">
                      {item.brand}
                    </span>
                    <Link
                      to={`/watch/${item.watchId}`}
                      onClick={closeDrawer}
                      className="text-sm font-medium text-white hover:text-gold-300 transition line-clamp-1 block"
                    >
                      {item.modelName}
                    </Link>
                    <span className="text-xs text-gray-400 font-mono block mb-2">
                      {item.referenceNumber}
                    </span>

                    <div className="flex items-center justify-between mt-auto">
                      {/* Quantity Controls Guarded by Stock */}
                      <div className="flex items-center border border-gold-500/20 rounded-md bg-obsidian-950">
                        <button
                          onClick={() => updateQuantity(item.watchId, item.quantity - 1)}
                          className="p-1 text-gray-400 hover:text-white transition"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-mono text-white font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.watchId, item.quantity + 1)}
                          disabled={item.quantity >= item.availableStock}
                          className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition"
                          title={item.quantity >= item.availableStock ? t('cart.stockLimitReached', { count: item.availableStock }) : 'Increase quantity'}
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Price and Remove */}
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-mono font-semibold text-gold-400">
                          {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                        </span>
                        <button
                          onClick={() => removeItem(item.watchId)}
                          className="text-gray-500 hover:text-rose-400 transition p-1"
                          aria-label={t('cart.remove')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer with Financial Summary */}
          {items.length > 0 && (
            <div className="p-5 border-t border-gold-500/10 bg-obsidian-950 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-400">
                  <span>{t('cart.subtotal')}</span>
                  <span className="font-mono text-white">{formatTMT(subtotalTMT)}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>{t('cart.shipping')}</span>
                  <span className="font-mono text-white">
                    {freeShippingEligible ? (
                      <span className="text-emerald-400">{t('cart.freeShipping')}</span>
                    ) : (
                      formatTMT(shippingFeeTMT)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-white pt-2 border-t border-gold-500/10">
                  <span>{t('cart.grandTotal')}</span>
                  <span className="font-mono text-gold-400 text-lg">{formatTMT(grandTotalTMT)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleCheckoutClick}
                  className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-lg flex items-center justify-center gap-2"
                >
                  <span>{t('cart.proceedCheckout')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleViewCartClick}
                  className="w-full py-2.5 border border-gold-500/30 text-gold-300 hover:bg-gold-500/10 rounded-lg transition text-sm font-medium"
                >
                  {t('cart.title')}
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
                <span>100% Authentic Watches & Official Warranty</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

#### 2.2 `src/client/pages/CartPage.tsx`
**Location**: `src/client/pages/CartPage.tsx`
```tsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShieldCheck, ShoppingBag, Truck, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT, FREE_SHIPPING_THRESHOLD_TMT } from '../../shared/constants';

export default function CartPage() {
  const { items, subtotalTMT, shippingFeeTMT, grandTotalTMT, freeShippingEligible, updateQuantity, removeItem, clearCart } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();

  const freeShippingProgress = Math.min(100, Math.round((subtotalTMT / FREE_SHIPPING_THRESHOLD_TMT) * 100));
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_TMT - subtotalTMT);

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-obsidian-900 border border-gold-500/20 flex items-center justify-center mx-auto mb-6 text-gold-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('cart.empty')}</h1>
        <p className="text-gray-400 max-w-md mx-auto mb-8">{t('cart.emptySubtitle')}</p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-xl"
        >
          <span>{t('cart.startShopping')}</span>
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-gray-400 mb-6 font-mono">
        <Link to="/" className="hover:text-gold-400 transition">{t('nav.home')}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gold-400">{t('cart.title')}</span>
      </nav>

      <div className="flex items-center justify-between mb-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-wide">
          {t('cart.title')} ({items.length})
        </h1>
        <button
          onClick={clearCart}
          className="text-xs text-gray-400 hover:text-rose-400 transition underline underline-offset-4"
        >
          {t('common.reset')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Line Items */}
        <div className="lg:col-span-2 space-y-4">
          {/* Free Shipping Alert Banner */}
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="flex items-center gap-2 text-gray-200">
                <Truck className="w-4 h-4 text-gold-400" />
                {freeShippingEligible ? (
                  <span className="text-emerald-400 font-medium">
                    {t('cart.freeShipping')} across Turkmenistan unlocked!
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-gold-400 font-mono">{formatTMT(amountToFreeShipping)}</strong> more to get free delivery
                  </span>
                )}
              </span>
              <span className="font-mono text-gray-400">{freeShippingProgress}%</span>
            </div>
            <div className="w-full bg-obsidian-950 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-gradient-to-r from-gold-600 to-gold-400 h-full transition-all duration-300 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Items Card List */}
          <div className="bg-obsidian-900 border border-gold-500/10 rounded-xl divide-y divide-gold-500/10 overflow-hidden">
            {items.map((item) => (
              <div key={item.id || item.watchId} className="p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                <img
                  src={item.thumbnailUrl || (item as any).mainImage || '/placeholder-watch.png'}
                  alt={item.modelName}
                  className="w-24 h-24 object-cover rounded-lg bg-obsidian-950 border border-gold-500/10 flex-shrink-0"
                />

                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <span className="text-xs uppercase tracking-widest text-gold-400 font-semibold block">
                    {item.brand}
                  </span>
                  <Link
                    to={`/watch/${item.watchId}`}
                    className="font-serif text-lg font-medium text-white hover:text-gold-300 transition block mb-1"
                  >
                    {item.modelName}
                  </Link>
                  <span className="text-xs text-gray-400 font-mono block mb-3">
                    Ref: {item.referenceNumber}
                  </span>

                  <div className="flex items-center justify-center sm:justify-start gap-4">
                    <span className="text-xs text-gray-400">Unit Price:</span>
                    <span className="text-sm font-mono font-semibold text-gray-200">
                      {formatTMT(item.unitPriceTMT)}
                    </span>
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-4">
                  <div className="flex items-center border border-gold-500/20 rounded-md bg-obsidian-950">
                    <button
                      onClick={() => updateQuantity(item.watchId, item.quantity - 1)}
                      className="p-1.5 text-gray-400 hover:text-white transition"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-mono text-white font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.watchId, item.quantity + 1)}
                      disabled={item.quantity >= item.availableStock}
                      className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition"
                      title={item.quantity >= item.availableStock ? t('cart.stockLimitReached', { count: item.availableStock }) : 'Increase quantity'}
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-mono font-bold text-gold-400 block">
                      {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                    </span>
                    <button
                      onClick={() => removeItem(item.watchId)}
                      className="text-xs text-gray-500 hover:text-rose-400 transition inline-flex items-center gap-1 mt-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('cart.remove')}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <Link
              to="/catalog"
              className="text-sm text-gold-400 hover:text-gold-300 transition font-medium inline-flex items-center gap-1.5"
            >
              <span>&larr; {t('cart.continueShopping')}</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Order Financial Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6 sticky top-24 space-y-6">
            <h2 className="font-serif text-xl font-bold text-white border-b border-gold-500/10 pb-4">
              {t('checkout.orderSummary')}
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>{t('cart.subtotal')}</span>
                <span className="font-mono text-white">{formatTMT(subtotalTMT)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{t('cart.shipping')}</span>
                <span className="font-mono text-white">
                  {freeShippingEligible ? (
                    <span className="text-emerald-400">{t('cart.freeShipping')}</span>
                  ) : (
                    formatTMT(shippingFeeTMT)
                  )}
                </span>
              </div>
              <div className="pt-3 border-t border-gold-500/10 flex justify-between items-baseline text-white">
                <span className="font-semibold">{t('cart.grandTotal')}</span>
                <span className="font-mono text-2xl font-bold text-gold-400">
                  {formatTMT(grandTotalTMT)}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-4 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-xl flex items-center justify-center gap-2 text-base"
            >
              <span>{t('cart.proceedCheckout')}</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="space-y-2 pt-2 border-t border-gold-500/10 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>Original Swiss & Japanese Timepieces with Certificate</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-gold-400 flex-shrink-0" />
                <span>Insured Door-to-Door Courier Delivery in Turkmenistan</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

### Blueprint 3: `CheckoutPage.tsx`

**Location**: `src/client/pages/CheckoutPage.tsx`
```tsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Truck, CreditCard, Banknote, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { TURKMENISTAN_REGIONS, formatTMT } from '../../shared/constants';
import { api } from '../utils/api';

export default function CheckoutPage() {
  const { items, subtotalTMT, shippingFeeTMT, grandTotalTMT, freeShippingEligible, clearCart } = useCart();
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  // Form State initialized with authenticated user data if available
  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '+993 ',
    city: user?.city || 'Ashgabat',
    addressLine: user?.address || (user as any)?.savedAddress?.addressLine1 || '',
    postalCode: (user as any)?.savedAddress?.postalCode || '744000',
    deliveryNotes: '',
    paymentMethod: 'CASH_ON_DELIVERY' as 'CASH_ON_DELIVERY' | 'CARD',
  });

  const [loading, setLoading] = useState(false);
  const [stockConflictError, setStockConflictError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="font-serif text-2xl font-bold text-white mb-4">{t('cart.empty')}</h2>
        <p className="text-gray-400 mb-6">{t('cart.emptySubtitle')}</p>
        <Link to="/catalog" className="px-6 py-3 bg-gold-500 text-obsidian-950 font-bold rounded-lg">
          {t('cart.startShopping')}
        </Link>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setStockConflictError(null);

    // Client-side validation
    if (!formData.fullName.trim()) {
      setValidationError('Full recipient name is required.');
      return;
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 8) {
      setValidationError('A valid Turkmenistan phone number is required (e.g. +993 65 123456).');
      return;
    }
    if (!formData.addressLine.trim()) {
      setValidationError('Delivery address line is required.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customer: {
          fullName: formData.fullName.trim(),
          email: formData.email.trim() || 'customer@sagat.tm',
          phone: formData.phone.trim(),
        },
        shippingAddress: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          city: formData.city,
          addressLine: formData.addressLine.trim(),
          postalCode: formData.postalCode.trim() || '744000',
        },
        paymentMethod: formData.paymentMethod,
        notes: formData.deliveryNotes.trim() || undefined,
      };

      // Atomic Checkout Endpoint
      const response = await api.post<any>('/checkout', payload);

      if (response && (response.orderReference || response.id)) {
        const orderRef = response.orderReference || response.orderNumber;
        await clearCart();
        navigate(`/order-confirmation/${orderRef}`, { state: { order: response } });
      }
    } catch (err: any) {
      if (err.status === 409 || err.code === 'INSUFFICIENT_STOCK') {
        // Graceful handling of concurrent inventory conflict without clearing user inputs
        setStockConflictError(
          err.message || 'One or more watches in your cart became unavailable during checkout. Please review inventory.'
        );
      } else {
        setValidationError(err.message || 'Failed to place order. Please review your details and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-3xl font-bold text-white mb-8 tracking-wide">
        {t('checkout.title')}
      </h1>

      {/* Stock Conflict Recovery Banner */}
      {stockConflictError && (
        <div className="mb-8 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-rose-200">Inventory Conflict (409)</h4>
              <p className="text-sm mt-0.5">{stockConflictError}</p>
            </div>
          </div>
          <Link
            to="/cart"
            className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded text-xs font-semibold flex items-center gap-1 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update Cart</span>
          </Link>
        </div>
      )}

      {/* Validation Error Banner */}
      {validationError && (
        <div className="mb-8 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-400" />
          <span className="text-sm font-medium">{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Accordion Checkout Details */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section 1: Delivery & Contact Details */}
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6">
            <h2 className="font-serif text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-gold-500 text-obsidian-950 text-xs flex items-center justify-center font-bold">1</span>
              <span>{t('checkout.deliveryDetails')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('checkout.fullName')} *
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder={t('checkout.fullNamePlaceholder')}
                  required
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('checkout.phone')} *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+993 65 123456"
                  required
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-gold-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('auth.email')}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="name@domain.tm"
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('checkout.city')} *
                </label>
                <select
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
                >
                  {TURKMENISTAN_REGIONS.map((r) => {
                    const label = locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn;
                    return (
                      <option key={r.id} value={r.nameEn}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('checkout.address')} *
                </label>
                <input
                  type="text"
                  name="addressLine"
                  value={formData.addressLine}
                  onChange={handleInputChange}
                  placeholder={t('checkout.addressPlaceholder')}
                  required
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                  {t('checkout.deliveryNotes')}
                </label>
                <textarea
                  name="deliveryNotes"
                  value={formData.deliveryNotes}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="Gate code, convenient delivery hour, landmark..."
                  className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Payment Method */}
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6">
            <h2 className="font-serif text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-gold-500 text-obsidian-950 text-xs flex items-center justify-center font-bold">2</span>
              <span>{t('checkout.paymentMethod')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label 
                className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                  formData.paymentMethod === 'CASH_ON_DELIVERY'
                    ? 'border-gold-500 bg-gold-500/10'
                    : 'border-gold-500/10 bg-obsidian-950 hover:border-gold-500/30'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CASH_ON_DELIVERY"
                  checked={formData.paymentMethod === 'CASH_ON_DELIVERY'}
                  onChange={handleInputChange}
                  className="mt-1 text-gold-500 focus:ring-gold-500"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white text-sm mb-1">
                    <Banknote className="w-4 h-4 text-gold-400" />
                    <span>{t('checkout.payments.cod')}</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    Pay in Turkmenistani Manat cash upon parcel arrival and inspection.
                  </p>
                </div>
              </label>

              <label 
                className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3.5 ${
                  formData.paymentMethod === 'CARD'
                    ? 'border-gold-500 bg-gold-500/10'
                    : 'border-gold-500/10 bg-obsidian-950 hover:border-gold-500/30'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="CARD"
                  checked={formData.paymentMethod === 'CARD'}
                  onChange={handleInputChange}
                  className="mt-1 text-gold-500 focus:ring-gold-500"
                />
                <div>
                  <div className="flex items-center gap-2 font-medium text-white text-sm mb-1">
                    <CreditCard className="w-4 h-4 text-gold-400" />
                    <span>{t('checkout.payments.card')}</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    Our courier will bring an Altyn Asyr bank card wireless POS terminal.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Review Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6 sticky top-24 space-y-5">
            <h3 className="font-serif text-lg font-bold text-white border-b border-gold-500/10 pb-3">
              {t('checkout.orderSummary')} ({items.length})
            </h3>

            {/* Compact items list */}
            <div className="max-h-60 overflow-y-auto space-y-3 pr-1 divide-y divide-gold-500/10">
              {items.map((item) => (
                <div key={item.id || item.watchId} className="pt-3 first:pt-0 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.thumbnailUrl || (item as any).mainImage}
                      alt={item.modelName}
                      className="w-10 h-10 object-cover rounded bg-obsidian-950 border border-gold-500/10 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">{item.modelName}</p>
                      <p className="text-gray-400 font-mono">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <span className="font-mono text-gold-400 font-medium ml-2">
                    {formatTMT(item.itemTotalTMT || item.unitPriceTMT * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-gold-500/10 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>{t('cart.subtotal')}</span>
                <span className="font-mono text-white">{formatTMT(subtotalTMT)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{t('cart.shipping')}</span>
                <span className="font-mono text-white">
                  {freeShippingEligible ? (
                    <span className="text-emerald-400">{t('cart.freeShipping')}</span>
                  ) : (
                    formatTMT(shippingFeeTMT)
                  )}
                </span>
              </div>
              <div className="pt-2 border-t border-gold-500/10 flex justify-between items-baseline text-white">
                <span className="font-semibold">{t('cart.grandTotal')}</span>
                <span className="font-mono text-2xl font-bold text-gold-400">
                  {formatTMT(grandTotalTMT)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 text-base"
            >
              {loading ? (
                <span>{t('common.loading')}</span>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{t('checkout.placeOrder')}</span>
                </>
              )}
            </button>

            <div className="text-[11px] text-gray-500 text-center flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-4 h-4 text-gold-400" />
              <span>Safe & Guaranteed Authentic Timepieces</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
```

---

### Blueprint 4: `OrderConfirmationPage.tsx` & `ProfilePage.tsx`

#### 4.1 `src/client/pages/OrderConfirmationPage.tsx`
**Location**: `src/client/pages/OrderConfirmationPage.tsx`
```tsx
import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, Copy, Check, Clock, Package, Truck, Home, ArrowRight, Printer } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { formatTMT } from '../../shared/constants';
import { api } from '../utils/api';

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { t } = useI18n();

  const [order, setOrder] = useState<any>(location.state?.order || null);
  const [loading, setLoading] = useState(!order);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order && orderNumber) {
      api.get<any>(`/orders/track?orderNumber=${encodeURIComponent(orderNumber)}`)
        .then((res) => setOrder(res))
        .catch((err) => console.error('Failed to load order', err))
        .finally(() => setLoading(false));
    }
  }, [order, orderNumber]);

  const copyToClipboard = () => {
    const ref = order?.orderReference || order?.orderNumber || orderNumber;
    if (ref) {
      navigator.clipboard.writeText(ref);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <div className="animate-spin w-10 h-10 border-2 border-gold-400 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-gray-400 font-mono">{t('common.loading')}</p>
      </div>
    );
  }

  const orderRef = order?.orderReference || order?.orderNumber || orderNumber || 'SAGAT-XXXXXX';
  const status = (order?.status || 'PENDING').toUpperCase();

  const steps = [
    { key: 'PENDING', label: 'Order Confirmed', icon: CheckCircle2 },
    { key: 'PROCESSING', label: 'Processing & Quality Check', icon: Clock },
    { key: 'SHIPPED', label: 'Dispatched with Courier', icon: Truck },
    { key: 'DELIVERED', label: 'Delivered', icon: Home },
  ];

  const statusIndexMap: Record<string, number> = {
    PENDING: 0,
    PROCESSING: 1,
    SHIPPED: 2,
    DELIVERED: 3,
    CANCELLED: -1,
  };

  const currentStep = statusIndexMap[status] ?? 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Celebration Header */}
      <div className="text-center mb-10">
        <div className="w-18 h-18 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mx-auto mb-5 text-emerald-400">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white mb-2">
          {t('checkout.orderPlacedSuccess')}
        </h1>
        <p className="text-gray-400 text-sm max-w-lg mx-auto mb-6">
          {t('checkout.keepReference')}
        </p>

        {/* Order Reference Monospace Badge */}
        <div className="inline-flex items-center gap-3 px-6 py-3.5 bg-obsidian-900 border border-gold-500/30 rounded-xl shadow-lg">
          <span className="text-xs uppercase text-gray-400 tracking-wider">Ref:</span>
          <span className="font-mono text-2xl font-bold text-gold-400 tracking-widest">{orderRef}</span>
          <button
            onClick={copyToClipboard}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gold-300 hover:bg-obsidian-800 transition"
            title="Copy reference code"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 4-Step Order Status Tracker */}
      <div className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6 sm:p-8 mb-8">
        <h2 className="font-serif text-sm uppercase tracking-wider text-gold-400 font-semibold mb-6">
          Order Status Tracker
        </h2>

        {status === 'CANCELLED' ? (
          <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-center font-medium">
            This order has been cancelled. Reserved watch stock was returned to inventory.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isPast = idx <= currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center mb-2.5 transition-all ${
                      isCurrent
                        ? 'bg-gold-500 text-obsidian-950 ring-4 ring-gold-500/20 shadow-lg'
                        : isPast
                        ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40'
                        : 'bg-obsidian-950 text-gray-600 border border-obsidian-800'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-medium ${isPast ? 'text-white' : 'text-gray-500'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Delivery Details */}
        <div className="bg-obsidian-900 border border-gold-500/10 rounded-xl p-6 space-y-3">
          <h3 className="font-serif text-base font-bold text-white border-b border-gold-500/10 pb-2">
            Delivery & Recipient
          </h3>
          <div className="text-sm space-y-1.5 text-gray-300">
            <p><strong className="text-white">Name:</strong> {order?.shippingAddress?.fullName || order?.customerName}</p>
            <p><strong className="text-white">Phone:</strong> {order?.shippingAddress?.phone || order?.customerPhone}</p>
            <p><strong className="text-white">City:</strong> {order?.shippingAddress?.city}</p>
            <p><strong className="text-white">Address:</strong> {order?.shippingAddress?.addressLine || order?.shippingAddress?.addressLine1}</p>
            <p><strong className="text-white">Payment:</strong> {order?.paymentMethod === 'CARD' ? 'Bank Card upon Delivery' : 'Cash on Delivery'}</p>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="bg-obsidian-900 border border-gold-500/10 rounded-xl p-6 space-y-3">
          <h3 className="font-serif text-base font-bold text-white border-b border-gold-500/10 pb-2">
            Order Total
          </h3>
          <div className="text-sm space-y-2 text-gray-300">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-mono text-white">{formatTMT(order?.subtotalTMT)}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee:</span>
              <span className="font-mono text-white">
                {order?.shippingFeeTMT === 0 ? <span className="text-emerald-400">FREE</span> : formatTMT(order?.shippingFeeTMT)}
              </span>
            </div>
            <div className="pt-2 border-t border-gold-500/10 flex justify-between font-bold text-base text-white">
              <span>Grand Total:</span>
              <span className="font-mono text-gold-400 text-xl">{formatTMT(order?.totalTMT || order?.totalAmountTMT)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Ordered Line Items List */}
      {order?.items && order.items.length > 0 && (
        <div className="bg-obsidian-900 border border-gold-500/10 rounded-xl p-6 mb-8">
          <h3 className="font-serif text-base font-bold text-white mb-4">
            Items in this Order ({order.items.length})
          </h3>
          <div className="divide-y divide-gold-500/10">
            {order.items.map((item: any) => (
              <div key={item.id || item.watchId} className="py-3.5 first:pt-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={item.mainImage || item.thumbnailUrl || '/placeholder-watch.png'}
                    alt={item.model || item.modelName}
                    className="w-12 h-12 object-cover rounded bg-obsidian-950 border border-gold-500/10"
                  />
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-gold-400 font-semibold block">{item.brand}</span>
                    <span className="text-sm font-medium text-white">{item.model || item.modelName}</span>
                    <span className="text-xs text-gray-400 font-mono block">Qty: {item.quantity}</span>
                  </div>
                </div>
                <span className="font-mono font-semibold text-gold-400 text-sm">
                  {formatTMT(item.subtotalTMT || item.totalPriceTMT || item.unitPriceTMT * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          to="/catalog"
          className="px-6 py-3 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold rounded-lg transition shadow-lg flex items-center gap-2"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <button
          onClick={() => window.print()}
          className="px-6 py-3 border border-gold-500/30 text-gold-300 hover:bg-gold-500/10 rounded-lg transition flex items-center gap-2 text-sm font-medium"
        >
          <Printer className="w-4 h-4" />
          <span>Print Receipt</span>
        </button>
      </div>
    </div>
  );
}
```

#### 4.2 `src/client/pages/ProfilePage.tsx`
**Location**: `src/client/pages/ProfilePage.tsx`
```tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Package, Calendar, MapPin, Phone, Mail, AlertTriangle, ChevronRight, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { formatTMT, TURKMENISTAN_REGIONS } from '../../shared/constants';
import { api } from '../utils/api';

export default function ProfilePage() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'orders' | 'settings'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [cancelModalOrder, setCancelModalOrder] = useState<any | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Profile Edit State
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || user?.name || '',
    phone: user?.phone || '',
    city: user?.city || 'Ashgabat',
    address: user?.address || (user as any)?.savedAddress?.addressLine1 || '',
  });
  const [profileSuccess, setProfileSuccess] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/profile');
      return;
    }

    // Fetch order history
    api.get<any[]>('/orders/my-orders')
      .then((res) => setOrders(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Failed to load orders', err))
      .finally(() => setLoadingOrders(false));
  }, [isAuthenticated, navigate]);

  const handleCancelOrder = async () => {
    if (!cancelModalOrder) return;
    setCancelling(true);
    try {
      const res = await api.patch<any>(`/orders/${cancelModalOrder.id}/cancel`, {});
      // Update local status to CANCELLED in real-time
      setOrders((prev) =>
        prev.map((o) => (o.id === cancelModalOrder.id ? { ...o, status: 'CANCELLED' } : o))
      );
      setCancelModalOrder(null);
    } catch (err: any) {
      alert(err.message || 'Failed to cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update profile.');
    }
  };

  const getStatusPill = (status: string) => {
    const s = (status || 'PENDING').toUpperCase();
    switch (s) {
      case 'PENDING':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Pending</span>;
      case 'PROCESSING':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">Processing</span>;
      case 'SHIPPED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">Dispatched</span>;
      case 'DELIVERED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Delivered</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-800 text-gray-300">{s}</span>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Customer Header */}
      <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 sm:p-8 mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gold-500/10 border-2 border-gold-500/30 flex items-center justify-center text-gold-400">
            <User className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-white">{user?.fullName || user?.name}</h1>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-gold-500/20 text-gold-300 border border-gold-500/30">
                {user?.role}
              </span>
            </div>
            <p className="text-sm text-gray-400 flex items-center gap-2 mt-1">
              <Mail className="w-3.5 h-3.5" />
              <span>{user?.email}</span>
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="px-4 py-2 text-xs border border-gold-500/20 text-gray-400 hover:text-white hover:bg-obsidian-800 rounded-lg transition"
        >
          {t('nav.logout')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gold-500/10 mb-8 gap-8">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 font-serif text-sm tracking-wide font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'orders'
              ? 'border-gold-400 text-gold-400'
              : 'border-transparent text-gray-400 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t('orders.myOrders')} ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 font-serif text-sm tracking-wide font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-gold-400 text-gold-400'
              : 'border-transparent text-gray-400 hover:text-white'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>{t('profile.personalInfo')}</span>
        </button>
      </div>

      {/* Tab 1: Orders History */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="text-center py-12 text-gray-400 font-mono">{t('common.loading')}</div>
          ) : orders.length === 0 ? (
            <div className="bg-obsidian-900 border border-gold-500/10 rounded-xl p-12 text-center">
              <Package className="w-12 h-12 text-gold-500/30 mx-auto mb-3" />
              <p className="text-gray-400 text-sm mb-4">{t('orders.noOrders')}</p>
              <Link to="/catalog" className="px-5 py-2.5 bg-gold-500 text-obsidian-950 font-bold rounded-lg text-sm">
                Explore Watches
              </Link>
            </div>
          ) : (
            orders.map((ord) => {
              const canCancel = ord.status === 'PENDING' || ord.status === 'PROCESSING';

              return (
                <div key={ord.id} className="bg-obsidian-900 border border-gold-500/10 rounded-xl p-5 hover:border-gold-500/30 transition">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gold-500/10 pb-4 mb-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-gold-400 tracking-wider">
                        {ord.orderReference || ord.orderNumber}
                      </span>
                      {getStatusPill(ord.status)}
                    </div>
                    <span className="text-xs text-gray-400 font-mono">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    {ord.items?.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center text-xs">
                        <span className="text-gray-300">
                          {item.brand} {item.model || item.modelName} (x{item.quantity})
                        </span>
                        <span className="font-mono text-white">
                          {formatTMT(item.subtotalTMT || item.unitPriceTMT * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-3 border-t border-gold-500/10">
                    <div>
                      <span className="text-xs text-gray-400 mr-2">Total Amount:</span>
                      <span className="font-mono text-lg font-bold text-gold-400">
                        {formatTMT(ord.totalTMT || ord.totalAmountTMT)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {canCancel && (
                        <button
                          onClick={() => setCancelModalOrder(ord)}
                          className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/30 rounded-lg transition"
                        >
                          Cancel Order
                        </button>
                      )}
                      <Link
                        to={`/order-confirmation/${ord.orderReference || ord.orderNumber}`}
                        className="px-3 py-1.5 text-xs bg-gold-500/20 text-gold-300 hover:bg-gold-500/30 rounded-lg transition font-medium"
                      >
                        Track Details &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Settings Form */}
      {activeTab === 'settings' && (
        <form onSubmit={handleProfileSave} className="bg-obsidian-900 border border-gold-500/20 rounded-xl p-6 sm:p-8 max-w-2xl space-y-5">
          {profileSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm rounded-lg">
              {t('profile.updateSuccess')}
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-300 mb-1.5">{t('auth.name')}</label>
            <input
              type="text"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5">{t('checkout.phone')}</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-gold-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5">{t('checkout.city')}</label>
            <select
              value={profileForm.city}
              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
            >
              {TURKMENISTAN_REGIONS.map((r) => (
                <option key={r.id} value={r.nameEn}>
                  {locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5">{t('checkout.address')}</label>
            <input
              type="text"
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
            />
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-gold-500 hover:bg-gold-400 text-obsidian-950 font-bold rounded-lg transition"
          >
            {t('common.save')}
          </button>
        </form>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-obsidian-900 border border-gold-500/20 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400 mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-serif text-lg font-bold text-white">Confirm Order Cancellation</h3>
            </div>
            <p className="text-sm text-gray-300 mb-6">
              Are you sure you want to cancel order <strong className="font-mono text-gold-400">{cancelModalOrder.orderReference || cancelModalOrder.orderNumber}</strong>? Reserved watch inventory will be returned to stock immediately.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setCancelModalOrder(null)}
                className="px-4 py-2 text-xs border border-gray-600 text-gray-300 rounded-lg hover:bg-obsidian-800"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="px-5 py-2 text-xs bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-lg transition"
              >
                {cancelling ? t('common.loading') : 'Yes, Cancel Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

---

### Blueprint 5: `LoginPage.tsx` & `RegisterPage.tsx`

#### 5.1 `src/client/pages/LoginPage.tsx`
**Location**: `src/client/pages/LoginPage.tsx`
```tsx
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate(redirect, { replace: true });
    } catch (err: any) {
      setError(err.message || t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPassword(userPass);
    setError(null);
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-obsidian-900 border border-gold-500/20 rounded-2xl p-8 shadow-2xl relative">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('auth.signInTitle')}</h1>
          <p className="text-xs text-gray-400">Timeless Elegance & Precision Timepieces in Turkmenistan</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-300 mb-1.5 font-medium">{t('auth.email')}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@sagat.tm"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5 font-medium">{t('auth.password')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-gold-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-gray-500 hover:text-gray-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-lg flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {loading ? <span>{t('common.loading')}</span> : <span>{t('auth.signInButton')}</span>}
          </button>
        </form>

        {/* Quick Demo Fill Buttons */}
        <div className="mt-6 pt-5 border-t border-gold-500/10">
          <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-2 font-mono text-center">
            Demo Test Credentials
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => fillCredentials('customer@sagat.tm', 'Customer123!')}
              className="py-1.5 px-2 bg-obsidian-950 border border-gold-500/10 hover:border-gold-500/30 text-gray-300 rounded text-[11px] font-mono transition"
            >
              Fill Customer
            </button>
            <button
              type="button"
              onClick={() => fillCredentials('admin@sagat.tm', 'Admin123!')}
              className="py-1.5 px-2 bg-obsidian-950 border border-gold-500/10 hover:border-gold-500/30 text-gray-300 rounded text-[11px] font-mono transition"
            >
              Fill Admin
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400">
          <span>{t('auth.dontHaveAccount')} </span>
          <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-gold-400 hover:underline font-medium">
            {t('nav.register')}
          </Link>
        </div>
      </div>
    </div>
  );
}
```

#### 5.2 `src/client/pages/RegisterPage.tsx`
**Location**: `src/client/pages/RegisterPage.tsx`
```tsx
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, Phone, MapPin, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { TURKMENISTAN_REGIONS } from '../../shared/constants';

export default function RegisterPage() {
  const { register } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '+993 ',
    city: 'Ashgabat',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError(t('errors.passwordMin'));
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError(t('errors.passwordsMustMatch'));
      return;
    }

    // Check uppercase, lowercase, and digit to match backend validation rule
    const hasUpper = /[A-Z]/.test(form.password);
    const hasLower = /[a-z]/.test(form.password);
    const hasNumber = /[0-9]/.test(form.password);
    if (!hasUpper || !hasLower || !hasNumber) {
      setError('Password must contain uppercase, lowercase, and numeric characters.');
      return;
    }

    setLoading(true);

    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city,
      });
      navigate(redirect, { replace: true });
    } catch (err: any) {
      if (err.status === 409 || err.code === 'Conflict') {
        setError(t('auth.emailInUse'));
      } else {
        setError(err.message || t('errors.generic'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-obsidian-900 border border-gold-500/20 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-white mb-2">{t('auth.signUpTitle')}</h1>
          <p className="text-xs text-gray-400">Join Sagat for Exclusive Horological Access in Turkmenistan</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('auth.name')} *</label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aman Myradow"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('auth.email')} *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@domain.tm"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('checkout.phone')}</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+993 65 123456"
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-4 py-2 text-sm text-white font-mono focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('checkout.city')}</label>
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
            >
              {TURKMENISTAN_REGIONS.map((r) => (
                <option key={r.id} value={r.nameEn}>
                  {locale === 'tk' ? r.nameTk : locale === 'ru' ? r.nameRu : r.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('auth.password')} *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-10 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-gray-500 hover:text-gray-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1 font-medium">{t('auth.confirmPassword')} *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••••"
                required
                className="w-full bg-obsidian-950 border border-gold-500/20 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-obsidian-950 font-bold rounded-lg transition shadow-lg flex items-center justify-center gap-2 mt-3 disabled:opacity-50 text-sm"
          >
            {loading ? <span>{t('common.loading')}</span> : <span>{t('auth.signUpButton')}</span>}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-gray-400">
          <span>{t('auth.alreadyHaveAccount')} </span>
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="text-gold-400 hover:underline font-medium">
            {t('nav.login')}
          </Link>
        </div>
      </div>
    </div>
  );
}
```

---

## 5. Verification Method

To verify the correctness of the blueprint implementation in Milestone 3, execute the following steps:

1. **Verify TypeScript Compilation & Linting**:
   ```bash
   npm run lint
   ```
   *Expected Result*: Compiles with zero diagnostics and exits with code 0 (`tsc --noEmit`).

2. **Verify Frontend Bundle Production Build**:
   ```bash
   npm run build:client
   ```
   *Expected Result*: Vite transforms `index.html`, resolves `@/` alias, bundles React components, and outputs static assets to `dist/client/` with exit code 0.

3. **Verify Existing Server & Business Logic Tests**:
   ```bash
   npm run test
   ```
   *Expected Result*: All 42 unit tests pass deterministically.

4. **Interactive Component Acceptance Verification**:
   - **Cart Drawer & Page**:
     - Incrementing item count is disabled when `quantity === availableStock`.
     - Free shipping progress bar updates dynamically as items are added: shows remaining amount when `< 1,000 TMT`, and unlocks free delivery when `>= 1,000 TMT`.
   - **Checkout Page**:
     - Delivery dropdown offers all 6 regions (`Ashgabat`, `Ahal`, `Balkan`, `Dashoguz`, `Lebap`, `Mary`).
     - Simulating a 409 Conflict returns a non-destructive alert without losing the user's entered form data.
   - **Order Confirmation**:
     - Renders unique `SAGAT-XXXXXX` reference with copy-to-clipboard button.
     - 4-step tracking bar lights up corresponding to order status (`PENDING` -> `PROCESSING` -> `SHIPPED` -> `DELIVERED`).
   - **Profile & Cancellation**:
     - Customer can view order history and cancel `PENDING` or `PROCESSING` orders, triggering the restock mechanism.
   - **Auth Pages**:
     - Registration enforces password rules (min 8 chars, uppercase, lowercase, numeric).
     - Demo credential buttons immediately populate fields for rapid evaluation.
