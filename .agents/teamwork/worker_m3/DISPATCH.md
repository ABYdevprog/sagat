## 2026-10-28T22:37:32Z

You are worker_m3 (Worker - Frontend Implementation).
Your working directory is C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\worker_m3.

You MUST read the following authoritative files first:
1. C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
2. C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md
3. State & i18n Blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_1\handoff.md
4. Catalog & PDP Blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_2\handoff.md
5. Cart, Checkout & Root Blueprint: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m3_3\handoff.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

TASK & WRITE OWNERSHIP:
You have exclusive write ownership over:
- `index.html`
- `src/client/` (all subdirectories: contexts, components, pages, utils, styles, main.tsx, App.tsx)
- Frontend unit tests under `tests/unit/`

Implement Milestone 3 (Customer Storefront UI):
1. Root setup:
   - Create `index.html` at project root with title "Sagat - Luxury & Lifestyle Watches", viewport meta, and `#root` container.
   - `src/client/index.css`: Tailwind directives and custom luxury horology accents.
   - `src/client/main.tsx`: React 18 createRoot mounting `App`.
   - `src/client/App.tsx`: BrowserRouter routing all storefront pages (`/`, `/catalog`, `/watch/:id`, `/wishlist`, `/cart`, `/checkout`, `/order-confirmation/:id`, `/profile`, `/login`, `/register`).
2. Utilities (`src/client/utils/`):
   - `api.ts`: Fetch wrapper with baseUrl `/api`, Bearer token injection, guest session headers (`x-cart-session-id`), error normalization.
   - `formatters.ts`: `formatTMT(amount, lang)` formatting in Turkmenistani Manat ("45,000 TMT"), date and order reference formatters.
3. State Contexts (`src/client/context/`):
   - `I18nContext.tsx`: Dynamic trilingual switching (`tk`, `ru`, `en`), loading `src/shared/i18n/*.json`, `{param}` interpolation, localStorage persistence, `useI18n()` hook.
   - `AuthContext.tsx`: Customer and Admin authentication, login, register, profile update, logout, token management, `useAuth()` hook.
   - `CartContext.tsx`: Cart state, add/update/remove items, inventory bounds checking, guest vs authenticated sessions, TMT totals, `useCart()` hook.
   - `WishlistContext.tsx`: Favorites management, toggle, sync on login, `useWishlist()` hook.
4. Components (`src/client/components/`):
   - `Header.tsx` & `Navbar.tsx`: Responsive luxury navigation, category links, search input, language switcher (`tk`/`ru`/`en`), cart & wishlist count badges, customer profile dropdown.
   - `Footer.tsx`: Brand statement, trilingual policy links, currency notice (All prices in TMT).
   - `LanguageSwitcher.tsx`: Elegant language toggle between Turkmen (`TK`), Russian (`RU`), and English (`EN`).
   - `FilterSidebar.tsx`: Multi-faceted filtering with movement checkboxes, brand checkboxes, category, strap material, case diameter slider, water resistance ATM, price range in TMT, in-stock toggle, and dynamic facet counts.
   - `WatchCard.tsx`: Product card with image, brand, model, price in TMT, horological specs badges, wishlist toggle, quick add to cart button.
   - `ImageGallery.tsx`: Multi-angle watch imagery with active thumbnail selector and zoom.
   - `SpecsTable.tsx`: Full technical specifications table covering 20+ attributes (movement, caliber, power reserve, case diameter, water resistance, crystal, etc.).
   - `ReviewList.tsx` & `ReviewForm.tsx`: Customer reviews list with average star rating breakdown and review submission form with duplicate 409 conflict feedback.
   - `CartDrawer.tsx`: Slide-out cart drawer with stock-checked quantity controls, free shipping indicator (>= 1,000 TMT), and checkout button.
5. Pages (`src/client/pages/`):
   - `HomePage.tsx`: Hero section, featured luxury collections, curated brands, brand value propositions.
   - `CatalogPage.tsx`: Interactive catalog with responsive FilterSidebar, sort dropdown, search bar, watch grid, and pagination.
   - `ProductDetailPage.tsx`: Single watch view with ImageGallery, SpecsTable, live stock indicator, reviews section, and related watches.
   - `WishlistPage.tsx`: Saved watches view with remove and move-to-cart actions.
   - `CartPage.tsx`: Full shopping cart page with order breakdown in TMT.
   - `CheckoutPage.tsx`: Customer delivery form in Turkmenistan (Ashgabat, Mary, etc.), payment method selection, atomic checkout submission to `POST /api/checkout`.
   - `OrderConfirmationPage.tsx`: `SAGAT-XXXXXX` order reference, delivery details, items, order tracking status.
   - `ProfilePage.tsx`: Customer profile information, personal order history with status pills and cancellation button.
   - `LoginPage.tsx` & `RegisterPage.tsx`: Authentication pages with validation, error messages, and quick-fill test credentials.
6. Verification & Automated Testing:
   - Add frontend unit tests in `tests/unit/client.test.ts` verifying i18n translation, formatters, and context calculations.
   - Run `npm run lint` -> 0 errors.
   - Run `npm run build:client` -> 0 errors.
   - Run `npm run build` -> 0 errors (clean compilation of both server and client).
   - Run `npm run test:all` -> 100% passing.
   - Run `npm run test:e2e` -> 154/154 passing.
   - Run `npm run test:coverage` -> all metrics > 70%.
