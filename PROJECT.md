# Project: Sagat Watch E-Commerce Platform

## Architecture
- **Platform Overview**: "Sagat" is a production-ready, full-stack horological e-commerce platform featuring an interactive customer storefront, multi-faceted technical filtering, persistent cart, atomic inventory checkout, reviews & ratings, and a role-protected administrative operations dashboard.
- **Runtimes & Environment**: Node.js v24.19.0, npm 11.17.0 on Windows x64.
- **Database & Persistence**: Node.js native embedded SQLite 3.53.3 via standard library `node:sqlite` (`DatabaseSync`), targeting persistent storage at `data/sagat.db` for production/development and in-memory (`:memory:`) for automated testing. Zero native C++ compilation dependency, guaranteed zero-configuration on Windows.
- **Backend**: Express + TypeScript REST API running on port 5000 (configurable via `PORT` environment variable). Full middleware stack for CORS, JSON parsing, JWT authentication, and structured error responses.
- **Frontend**: Vite + React 18 + TypeScript + Tailwind CSS + Lucide React running on port 3000 (with proxy to backend API at `/api`).
- **State Management & Localization**: Custom trilingual i18n context (`tk`, `ru`, `en`) with instant client-side switching and zero untranslated strings. Cart and Wishlist local + server persistence.
- **Currency & Finance**: Turkmenistani Manat (`TMT`) strictly across the entire application (storefront, cart, checkout, orders, admin metrics).

## Code Layout
```
C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\
├── package.json               # Root scripts (build, test, test:coverage, dev, lint)
├── tsconfig.json              # Shared TypeScript compiler config
├── tsconfig.server.json       # Backend TypeScript config
├── vite.config.ts             # Vite frontend config with API proxy
├── tailwind.config.js         # Tailwind styling with luxury horological palette
├── index.html                 # Frontend HTML entry point
├── data/                      # Persistent database directory
│   └── sagat.db               # SQLite database file
├── src/
│   ├── shared/                # Shared types and constants
│   │   ├── types.ts           # Watch, User, Cart, Order, Review, Filter types
│   │   ├── constants.ts       # Supported languages, currencies, categories
│   │   └── i18n/              # Trilingual dictionaries
│   │       ├── en.json        # English dictionary (11 namespaces)
│   │       ├── tk.json        # Turkmen dictionary (Latin script)
│   │       └── ru.json        # Russian dictionary
│   ├── server/                # Backend API implementation
│   │   ├── app.ts             # Express app setup and middleware
│   │   ├── index.ts           # Server entry point
│   │   ├── db/
│   │   │   ├── connection.ts  # DatabaseSync connection & transaction helpers
│   │   │   ├── schema.sql     # DDL table creation and indexes
│   │   │   ├── seed.ts        # Idempotent seeder (16+ watches, admin, customer)
│   │   │   └── seed-data.ts   # Detailed watch catalog definitions
│   │   ├── middleware/
│   │   │   ├── auth.ts        # JWT verification & role authorization (customer/admin)
│   │   │   └── error.ts       # Global error handling middleware
│   │   ├── routes/
│   │   │   ├── auth.ts        # /api/auth (register, login, me, profile)
│   │   │   ├── watches.ts     # /api/watches (catalog query, facets, single watch)
│   │   │   ├── wishlist.ts    # /api/wishlist (get, add, remove)
│   │   │   ├── cart.ts        # /api/cart (get, add, update, remove, clear)
│   │   │   ├── orders.ts      # /api/orders (checkout, customer order history, details)
│   │   │   ├── reviews.ts     # /api/reviews (submit, product reviews)
│   │   │   └── admin.ts       # /api/admin (watch CRUD, orders, reviews, analytics)
│   │   └── services/
│   │       ├── watch.service.ts
│   │       ├── order.service.ts
│   │       ├── cart.service.ts
│   │       ├── review.service.ts
│   │       └── analytics.service.ts
│   └── client/                # Frontend React application
│       ├── main.tsx           # React DOM root
│       ├── App.tsx            # Main router and layout
│       ├── context/
│       │   ├── AuthContext.tsx    # Customer/Admin auth state
│       │   ├── I18nContext.tsx    # Trilingual localization state & switcher
│       │   ├── CartContext.tsx    # Cart state & sync
│       │   └── WishlistContext.tsx# Wishlist state & sync
│       ├── components/
│       │   ├── layout/        # Header, Footer, LanguageSwitcher, Nav
│       │   ├── catalog/       # FilterSidebar, WatchCard, SortDropdown, SearchBar
│       │   ├── product/       # ImageGallery, TechSpecsTable, StockBadge, ReviewList
│       │   ├── cart/          # CartDrawer, CartItem, QuantityInput
│       │   ├── checkout/      # DeliveryForm, PaymentForm, OrderSummary
│       │   └── admin/         # AdminLayout, MetricCards, WatchTable, OrderTable, ReviewTable
│       ├── pages/
│       │   ├── HomePage.tsx
│       │   ├── CatalogPage.tsx
│       │   ├── ProductDetailPage.tsx
│       │   ├── WishlistPage.tsx
│       │   ├── CartPage.tsx
│       │   ├── CheckoutPage.tsx
│       │   ├── OrderConfirmationPage.tsx
│       │   ├── ProfilePage.tsx
│       │   ├── LoginPage.tsx
│       │   ├── RegisterPage.tsx
│       │   └── admin/
│       │       ├── AdminDashboardPage.tsx
│       │       ├── AdminWatchesPage.tsx
│       │       ├── AdminOrdersPage.tsx
│       │       ├── AdminReviewsPage.tsx
│       │       └── AdminWatchFormPage.tsx
│       └── utils/
│           ├── formatters.ts  # TMT currency formatter and date utilities
│           └── api.ts         # Axios/Fetch client wrapper with auth tokens
├── tests/                     # Automated Test Suites
│   ├── e2e/                   # Requirement-driven E2E tests (Tiers 1-4)
│   ├── unit/                  # Unit tests (currency, i18n, filters, auth)
│   └── integration/           # API integration tests (Supertest + in-memory DB)
└── README.md                  # Comprehensive English documentation
```

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Horological Watch Schema | Complete watch technical data model with all attributes | M1 | R1, R2 |
| 2 | 16+ Pre-seeded Watches | Diverse catalog spanning Luxury, Sports, Dress, Daily tiers | M1 | R1, AC |
| 3 | Trilingual Dictionaries | Complete JSON translation keys for `tk`, `ru`, `en` (11 namespaces) | M1 | R1, AC |
| 4 | Database DDL & Migrations | Embedded SQLite schema with foreign keys, indexes, and constraints | M1 | R1, R5 |
| 5 | TMT Currency Engine | Monetary calculations, rounding, and formatting in Turkmenistani Manat | M1 | R1, AC |
| 6 | Seed Script Execution | Idempotent seeder for watches, admin account, customer account | M1 | R1, AC |
| 7 | User Registration & Login | Secure registration, login, bcrypt password hashing, JWT issuance | M2 | R3, AC |
| 8 | Customer Profile & Orders | Fetch current customer profile and personal order history | M2 | R3, AC |
| 9 | Role-Based Access Control | Guard admin endpoints with HTTP 401 (unauth) and 403 (non-admin) | M2 | R4, AC |
| 10 | Multi-Faceted Catalog Query | Filter by movement, diameter, water resistance, strap, brand, price | M2 | R1, AC |
| 11 | Catalog Sorting & Search | Sort by price asc/desc, rating, newest; keyword full-text search | M2 | R1, AC |
| 12 | Dynamic Filter Facets | Calculate available counts per facet matching current search scope | M2 | R1 |
| 13 | Single Watch Detail API | Fetch full specs, multi-angle images, stock, and related watches | M2 | R2 |
| 14 | Wishlist API | Add/remove items from favorites list, retrieve saved watches | M2 | R2, AC |
| 15 | Customer Reviews & Ratings | Submit 1–5 star reviews, prevent duplicates, dynamic rating recalculation | M2 | R2, AC |
| 16 | Persistent Cart API | Add, update quantity validated against stock, remove, calculate totals | M2 | R3 |
| 17 | Atomic Checkout API | Validate stock, decrement inventory atomically, create order reference | M2 | R3, AC |
| 18 | Order Lifecycle Management | Status transitions (Pending, Processing, Shipped, Delivered, Cancelled) | M2 | R4, AC |
| 19 | Inventory Restock on Cancel | Automatically restore watch stock when order is cancelled | M2 | R4 |
| 20 | Admin Watch Management API | Create, update, delete watches; update technical specs, stock, TMT price | M2 | R4, AC |
| 21 | Admin Order Management API | Inspect all customer orders, line items, delivery details, update status | M2 | R4, AC |
| 22 | Admin Review Moderation API | List customer reviews and delete/moderate inappropriate submissions | M2 | R4 |
| 23 | Admin Sales Analytics API | Revenue in TMT, order count, status breakdown, low-stock alerts, top-sellers | M2 | R4, AC |
| 24 | Storefront Layout & Header | Trilingual nav, language switcher, cart badge, wishlist badge, auth menu | M3 | R1, R2, R3 |
| 25 | Interactive Catalog & Filters | Responsive filter sidebar, multi-select checkboxes, diameter/price sliders | M3 | R1, AC |
| 26 | Watch Card & Quick Info | High-res image, brand, model, price in TMT, specs badges, wishlist toggle | M3 | R1, R2 |
| 27 | Product Detail Page (PDP) | Multi-angle image gallery, full technical specs table, stock status, reviews | M3 | R2 |
| 28 | Customer Wishlist Page | Saved watches view, remove action, move to cart | M3 | R2, AC |
| 29 | Cart Drawer & Cart Page | Line items, stock-validated quantity adjustment, subtotal & delivery in TMT | M3 | R3 |
| 30 | Checkout Flow Page | Delivery details in Turkmenistan, payment selection, order placement | M3 | R3, AC |
| 31 | Order Confirmation & History | Unique SAGAT-XXXXXX display, tracking status, profile history view | M3 | R3, AC |
| 32 | Customer Auth Pages | Clean login and registration forms with validation and error feedback | M3 | R3, AC |
| 33 | Admin Dashboard UI | Executive summary cards (Revenue TMT, Orders, Low-stock <= 3), charts | M4 | R4, AC |
| 34 | Admin Watch Management UI | Watch catalog table, filter/search, add watch modal/page, edit specs/stock | M4 | R4, AC |
| 35 | Admin Order Management UI | Orders list, status pill dropdown, customer delivery modal | M4 | R4, AC |
| 36 | Admin Review Moderation UI | Customer reviews list with delete action and average rating preview | M4 | R4 |
| 37 | Admin Route Protection | Client-side and server-side guarding against unauthenticated/non-admin access | M4 | R4, AC |
| 38 | E2E Test Suite (Tiers 1-4) | Comprehensive opaque-box automated test suite verifying all 37 features | M5 & E2E | R5, AC |
| 39 | Unit & Integration Tests | Deterministic tests for business logic and API endpoints targeting >70% coverage | M5 & E2E | R5, AC |
| 40 | Adversarial Coverage Hardening | White-box stress tests (Tier 5) closing coverage gaps | M5 | R5 |
| 41 | English Documentation & Docs | Comprehensive README.md with setup, architecture, credentials, and API docs | M5 | R5, AC |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Foundation, Database & Localization | Node.js + Express setup, native SQLite connection, DDL schema, seed data (16+ watches, admin, customer), trilingual JSON dictionaries (`en`, `tk`, `ru`), shared TypeScript types | none | DONE |
| M2 | Core REST API & Business Logic | Auth & RBAC (JWT), Catalog filtering & search, Cart & Atomic Checkout, Reviews & Ratings recalculation, Admin CRUD & Analytics APIs | M1 | DONE |
| M3 | Customer Storefront UI | Vite + React + Tailwind storefront, dynamic language switcher, catalog filtering, PDP with multi-angle gallery, Wishlist, Cart & Checkout flow | M1, M2 | PLANNED |
| M4 | Store Management Admin UI | Role-guarded admin layout, Dashboard metrics in TMT, Watch CRUD, Order management, Review moderation | M1, M2 | PLANNED |
| M5 | Final Integration & Adversarial Verification | Pass 100% of E2E test suite (Tiers 1-4), Tier 5 adversarial tests, >70% test coverage verification, README.md validation | M1, M2, M3, M4, E2E | PLANNED |
| E2E | E2E Testing Track | Independent requirement-driven test suite (Tiers 1-4) covering all 41 features, publishes `TEST_READY.md` | none (opaque-box) | DONE |

## Interface Contracts
### 1. Watch Data Model & Technical Specs
```typescript
export type MovementType = 'AUTOMATIC' | 'QUARTZ' | 'MECHANICAL' | 'SOLAR';
export type CrystalType = 'SAPPHIRE' | 'MINERAL' | 'HARDLEX' | 'ACRYLIC';
export type StrapMaterial = 'LEATHER' | 'STEEL' | 'TITANIUM' | 'SILICONE' | 'FABRIC';
export type WatchCategory = 'LUXURY' | 'SPORTS' | 'DRESS' | 'DAILY';
export type GenderTarget = 'MEN' | 'WOMEN' | 'UNISEX';

export interface Watch {
  id: string;
  brand: string;
  modelName: string;
  referenceNumber: string;
  category: WatchCategory;
  gender: GenderTarget;
  movement: MovementType;
  caliber: string;
  powerReserve: string;
  caseMaterial: string;
  caseDiameter: number; // mm
  caseThickness: number; // mm
  lugWidth: number; // mm
  waterResistanceATM: number;
  waterResistanceMeters: number;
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
```

### 2. User & Auth Contracts
- Roles: `'CUSTOMER' | 'ADMIN'`
- Seed Credentials:
  - Admin: `admin@sagat.tm` / `Admin123!`
  - Customer: `customer@sagat.tm` / `Customer123!`
- Header: `Authorization: Bearer <token>`
- Unauthorized: HTTP 401 `{ "error": "Unauthorized" }`
- Forbidden: HTTP 403 `{ "error": "Forbidden" }`

### 3. Orders & Atomic Checkout Contract
- Format: `SAGAT-XXXXXX` (e.g. `SAGAT-482910`)
- Atomic stock decrement: `UPDATE watches SET stockCount = stockCount - ? WHERE id = ? AND stockCount >= ?`
- Stock validation failure: HTTP 409 Conflict `{ "error": "Insufficient stock for item ..." }`
- Status transitions: `PENDING -> PROCESSING -> SHIPPED -> DELIVERED` or `CANCELLED`. Cancellation automatically restores stock.

### 4. Currency Formatting
- Standard rule: Turkmenistani Manat denominated in `TMT`.
- Formatter helper: `formatTMT(amount: number): string` producing e.g. `12,800.00 TMT` or `12,800 TMT`.
