# Sagat Technical Architecture & Implementation Blueprint

## Executive Summary
This report defines the comprehensive technical architecture, runtime environment strategy, database persistence model, code layout, and automated testing framework for **"Sagat"** — a production-ready luxury watch e-commerce platform with native multi-language support (Turkmen `tk`, Russian `ru`, English `en`), Turkmenistani Manat (`TMT`) currency denomination, persistent database, customer storefront, wishlist, reviews, checkout flow, and store management admin dashboard.

---

## 1. Runtime Environment & Toolchain Inspection

### 1.1 Host Environment Profile
- **Operating System**: Windows 10/11 x64 (`win32 x64`)
- **Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat`
- **Node.js Runtime**: `v24.19.0` (Active LTS / Current)
- **Node ABI**: `modules: 137`
- **npm Version**: `11.17.0`
- **Python Version**: `3.10.11`
- **Git Version**: `2.45.1.windows.1`
- **C++ Compiler / Build Tools**: `VS env: false` (Visual Studio C++ build environment is absent)

### 1.2 Critical Technical Finding: Zero-Compilation Embedded SQLite
- **Discovery**: In Node.js `v24.19.0`, the SQLite database engine (`v3.53.3`) is **natively built into the runtime binary** under the standard module `node:sqlite` (`DatabaseSync`).
- **Implication**: Traditional native addons such as `better-sqlite3` or `sqlite3` attempt to compile native C++ bindings via `node-gyp` if prebuilt binaries are missing for Node ABI 137 on Windows. Without Visual Studio C++ build tools installed, `npm install better-sqlite3` poses severe installation and build risks.
- **Resolution**: Adopting Node.js's built-in `node:sqlite` (`DatabaseSync`) delivers:
  1. **Zero external C++ native build dependencies** — 100% deterministic installation on any Windows PC.
  2. **Synchronous, ultra-fast SQLite execution** — identical programming model to `better-sqlite3` (`prepare()`, `run()`, `get()`, `all()`, transactions).
  3. **Persistent zero-config database** — single file `data/sagat.db` in production/dev, and `:memory:` for blazing sub-second automated test runs.
  4. **WAL (Write-Ahead Logging) and Foreign Key constraints** enabled natively via pragmas.

### 1.3 Windows & OneDrive Path Stability Considerations
- The project is situated inside OneDrive (`C:\Users\User\OneDrive\Masaüstü\Projeler\sagat`).
- **Risk**: Heavy frameworks with massive file caches (such as Next.js's `.next/cache`) frequently trigger file-locking errors (`EBUSY` / `EPERM`) on Windows when OneDrive attempts to synchronize actively written cache files.
- **Architectural Decision**: A clean, modular **Vite + React frontend with an Express + TypeScript backend** inside a unified monorepo structure avoids excessive cache locks, compiles in milliseconds, and guarantees rock-solid developer experience on Windows.

---

## 2. Technology Stack Selection

| Domain | Technology / Library | Rationale |
|---|---|---|
| **Runtime** | Node.js v24.19.0 (ESM) | Native modern ECMAScript, fast execution, built-in SQLite engine, native crypto. |
| **Language** | TypeScript 5.x | Strict type safety, shared interfaces across frontend and backend, autocomplete. |
| **Backend API** | Express 4.x + TypeScript | Proven, lightweight, zero compilation quirks, seamless in-memory testing with Supertest. |
| **Database** | Node.js `node:sqlite` (`DatabaseSync`) | Embedded SQLite 3.53.3, zero external dependencies, file persistence, transaction support. |
| **Frontend Framework** | React 18/19 + Vite | Instant HMR, lightweight bundle, zero OneDrive file-locking conflicts, component modularity. |
| **Styling & Design** | Tailwind CSS + Lucide React | High-end luxury watch aesthetics (obsidian, slate, gold, metallic accents), fully responsive. |
| **Client Routing & State**| React Router v6 / Context API | Lean, reliable client routing, persistent context for Auth, Cart, Wishlist, and Language. |
| **Internationalization** | Strongly-typed i18n Dictionary (`tk`, `ru`, `en`) | Zero runtime bundle overhead, guarantees 100% key parity and fallback reliability. |
| **Testing Suite** | Vitest + Supertest | Blazing fast ESM test runner, in-memory DB testing, zero socket port conflicts, >70% coverage. |
| **Authentication** | JWT (`jsonwebtoken`) + `bcryptjs` | Secure stateless auth with role-based authorization (`customer` vs `admin`). |

---

## 3. Database Architecture & Schema Design

### 3.1 Database Configuration
- **File Location**: `data/sagat.db`
- **Engine**: SQLite 3.53.3 via `node:sqlite`
- **Initial Pragmas**:
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA synchronous = NORMAL;
  ```

### 3.2 Relational Schema (DDL)

```sql
-- Users & Roles
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('customer', 'admin')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Watches Catalog
CREATE TABLE IF NOT EXISTS watches (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    movement_type TEXT NOT NULL CHECK(movement_type IN ('Automatic', 'Quartz', 'Mechanical', 'Solar')),
    caliber TEXT NOT NULL,
    case_diameter_mm REAL NOT NULL,
    case_thickness_mm REAL NOT NULL,
    water_resistance_atm INTEGER NOT NULL,
    strap_material TEXT NOT NULL,
    crystal_type TEXT NOT NULL,
    warranty_years INTEGER NOT NULL,
    price_tmt REAL NOT NULL CHECK(price_tmt >= 0),
    stock_count INTEGER NOT NULL CHECK(stock_count >= 0),
    image_url TEXT NOT NULL,
    additional_images TEXT NOT NULL DEFAULT '[]', -- JSON string array
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Watch Localization Translations (en, ru, tk)
CREATE TABLE IF NOT EXISTS watch_translations (
    watch_id TEXT NOT NULL,
    locale TEXT NOT NULL CHECK(locale IN ('en', 'ru', 'tk')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    PRIMARY KEY (watch_id, locale),
    FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE CASCADE
);

-- Customer Reviews & Ratings
CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    watch_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Customer Wishlist / Favorites
CREATE TABLE IF NOT EXISTS wishlists (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    watch_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, watch_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE CASCADE
);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_reference TEXT UNIQUE NOT NULL, -- e.g. SGT-2026-XXXX
    user_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    payment_method TEXT NOT NULL CHECK(payment_method IN ('cash_on_delivery', 'card_on_delivery', 'online_payment')),
    total_amount_tmt REAL NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
);

-- Order Line Items
CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    watch_id TEXT NOT NULL,
    watch_title TEXT NOT NULL,
    unit_price_tmt REAL NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    subtotal_tmt REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE RESTRICT
);

-- Indexes for high-performance filtering & search
CREATE INDEX IF NOT EXISTS idx_watches_brand ON watches(brand);
CREATE INDEX IF NOT EXISTS idx_watches_movement ON watches(movement_type);
CREATE INDEX IF NOT EXISTS idx_watches_price ON watches(price_tmt);
CREATE INDEX IF NOT EXISTS idx_watches_stock ON watches(stock_count);
CREATE INDEX IF NOT EXISTS idx_reviews_watch ON reviews(watch_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
```

### 3.3 Seed Catalog Specification (16+ Watches)
The database must be seeded with 16 realistic, diverse watches covering luxury, heritage, sports, and accessible segments:
1. **Rolex Submariner Date** (Automatic, 41mm, 30 ATM, Oystersteel, Sapphire, 155,000 TMT)
2. **Omega Speedmaster Professional Moonwatch** (Mechanical Manual-Wind, 42mm, 5 ATM, Stainless Steel, Sapphire, 98,000 TMT)
3. **Grand Seiko Heritage Snowflake** (Automatic Spring Drive, 41mm, 10 ATM, High-Intensity Titanium, Sapphire, 82,000 TMT)
4. **Cartier Santos de Cartier** (Automatic, 39.8mm, 10 ATM, Stainless Steel, Sapphire, 95,000 TMT)
5. **Tudor Black Bay 58** (Automatic, 39mm, 20 ATM, Aged Leather, Sapphire, 48,000 TMT)
6. **Breitling Navitimer B01 Chronograph** (Automatic, 43mm, 3 ATM, Alligator Leather, Sapphire, 112,000 TMT)
7. **IWC Portugieser Chronograph** (Automatic, 41mm, 3 ATM, Santoni Alligator Leather, Sapphire, 105,000 TMT)
8. **TAG Heuer Carrera Calibre 5** (Automatic, 42mm, 10 ATM, Fine-Brushed Steel, Sapphire, 36,000 TMT)
9. **Seiko Prospex Diver "Captain Willard"** (Automatic, 42.7mm, 20 ATM, Textured Silicone, Curved Hardlex, 16,500 TMT)
10. **Citizen Promaster Marine Eco-Drive** (Solar, 44mm, 20 ATM, Polyurethane, Anti-Reflective Mineral, 5,800 TMT)
11. **Casio G-Shock MR-G Premium Titanium** (Solar/Quartz, 49.8mm, 20 ATM, Deep-Layer Hardened Titanium, Sapphire, 38,000 TMT)
12. **Tissot PRX Powermatic 80** (Automatic, 40mm, 10 ATM, 316L Stainless Steel, Sapphire, 9,200 TMT)
13. **Hamilton Khaki Field Mechanical** (Mechanical, 38mm, 5 ATM, NATO Canvas, Sapphire, 7,400 TMT)
14. **Longines HydroConquest** (Automatic, 41mm, 30 ATM, Stainless Steel & Ceramic, Sapphire, 22,000 TMT)
15. **Panerai Luminor Marina 1950** (Automatic, 44mm, 30 ATM, Scamosciato Brown Leather, Sapphire, 118,000 TMT)
16. **Patek Philippe Calatrava Clous de Paris** (Mechanical Manual-Wind, 39mm, 3 ATM, Alligator Leather, Sapphire, 420,000 TMT)

Each watch entry includes full translations in `en`, `ru`, and `tk`.

### 3.4 Seed Credentials
- **Admin**: `admin@sagat.tm` / `AdminSagat2026!` (Role: `admin`)
- **Customer**: `merdan@sagat.tm` / `MerdanWatch2026!` (Role: `customer`)

---

## 4. Multi-Faceted Catalog Filtering & Business Logic

### 4.1 Filter Engine Criteria
The catalog filtering engine executes deterministic intersection across:
1. **Movement Type**: Multiselect (`Automatic`, `Quartz`, `Mechanical`, `Solar`)
2. **Case Diameter**: Range intervals (`< 39mm`, `39 - 41mm`, `42 - 44mm`, `> 44mm`) or continuous min/max
3. **Water Resistance**: Minimum threshold (`>= 3 ATM`, `>= 5 ATM`, `>= 10 ATM`, `>= 20 ATM`)
4. **Strap Material**: Multiselect (`Steel`, `Leather`, `Titanium`, `Silicone`, `Canvas`)
5. **Brand**: Multiselect (Rolex, Omega, Grand Seiko, Cartier, etc.)
6. **Price Range (TMT)**: Min and Max price bounds in Turkmenistani Manat
7. **Stock Availability**: Boolean flag (`in_stock_only`)
8. **Search Query**: Case-insensitive search matching Brand, Model, and localized Title/Description
9. **Sorting**:
   - `price_asc`: Price ascending
   - `price_desc`: Price descending
   - `rating_desc`: Customer rating descending
   - `newest`: Timestamp descending

### 4.2 Stock Validation & Decrement Integrity
In checkout:
- Transaction starts with `BEGIN IMMEDIATE`.
- For each order item, `stock_count` is queried. If requested quantity > available stock, transaction is rolled back with HTTP 400 (`INSUFFICIENT_STOCK`).
- Inventory is atomically decremented:
  `UPDATE watches SET stock_count = stock_count - ? WHERE id = ?`.
- Order and order items are inserted.
- Transaction is committed.

### 4.3 Review & Dynamic Rating Aggregation
Upon inserting or deleting a customer review:
- Trigger or service method executes:
  `SELECT COUNT(*) as count, AVG(rating) as avg_rating FROM reviews WHERE watch_id = ?`.
- Product detail payload returns real-time `review_count` and `average_rating` rounded to 1 decimal place.

---

## 5. Directory Layout & Architecture Boundaries

```
sagat/
├── .agents/                    # Agent metadata (teamwork, specs, reports)
├── data/                       # Persistent SQLite database storage
│   └── sagat.db
├── src/
│   ├── shared/                 # Universal types, DTOs, schemas, i18n
│   │   ├── types.ts            # Domain models (Watch, User, Cart, Order, Review, Filter)
│   │   ├── constants.ts        # Brands, Movements, Straps, OrderStatuses, Currency
│   │   └── i18n/               # Strongly-typed multi-language dictionaries
│   │       ├── en.ts           # English translations
│   │       ├── ru.ts           # Russian translations
│   │       ├── tk.ts           # Turkmen translations
│   │       └── index.ts        # Translation loader & key definitions
│   ├── server/                 # Express REST API Backend
│   │   ├── db/
│   │   │   ├── connection.ts   # DatabaseSync singleton & WAL configuration
│   │   │   ├── schema.sql      # DDL tables & indexes
│   │   │   ├── migrate.ts      # Migration executor
│   │   │   └── seed.ts         # Initial 16+ watches & accounts seeder
│   │   ├── repositories/       # Data Access Objects (parameterized queries)
│   │   │   ├── watchRepo.ts    # SQL queries for watch catalog & filters
│   │   │   ├── userRepo.ts     # User lookup & creation
│   │   │   ├── orderRepo.ts    # Order transactions & status management
│   │   │   ├── reviewRepo.ts   # Review CRUD & rating calculations
│   │   │   └── wishlistRepo.ts # Wishlist toggle & user lists
│   │   ├── services/           # Pure Business Logic
│   │   │   ├── catalogService.ts   # Multi-faceted filter & sort evaluation
│   │   │   ├── authService.ts      # Password hashing, JWT token issue/verify
│   │   │   ├── orderService.ts     # Stock validation, checkout transaction, analytics
│   │   │   └── reviewService.ts    # Rating aggregation & moderation
│   │   ├── middleware/
│   │   │   ├── auth.ts         # JWT authentication & requireAdmin guard
│   │   │   ├── validation.ts   # Request body & query sanitization
│   │   │   └── errorHandler.ts # Uniform JSON error formatting
│   │   ├── routes/
│   │   │   ├── authRoutes.ts       # POST /api/auth/register, /login, GET /me
│   │   │   ├── watchRoutes.ts      # GET /api/watches, GET /api/watches/:id
│   │   │   ├── cartRoutes.ts       # Cart validation & pricing calculations
│   │   │   ├── orderRoutes.ts      # POST /api/orders/checkout, GET /api/orders/my
│   │   │   ├── reviewRoutes.ts     # POST /api/reviews, GET /api/reviews/:watchId
│   │   │   ├── wishlistRoutes.ts   # POST /api/wishlist/:watchId, GET /api/wishlist
│   │   │   └── adminRoutes.ts      # Admin CRUD, status update, sales analytics
│   │   ├── app.ts              # Express application factory (for Supertest)
│   │   └── index.ts            # Server entrypoint (listening on PORT 5000)
│   └── client/                 # React + Vite + Tailwind Frontend
│       ├── index.html          # HTML entrypoint
│       ├── main.tsx            # React DOM root
│       ├── App.tsx             # Root router & view orchestration
│       ├── context/            # Global state providers
│       │   ├── AuthContext.tsx     # Current user & token management
│       │   ├── CartContext.tsx     # Shopping cart state & local persistence
│       │   ├── WishlistContext.tsx # Wishlist state & sync
│       │   └── LanguageContext.tsx # Active locale ('tk', 'ru', 'en') & translator
│       ├── components/
│       │   ├── layout/         # Header, Navbar, Footer, LanguageSwitcher
│       │   ├── catalog/        # CatalogGrid, WatchCard, FilterDrawer, SearchBar
│       │   ├── product/        # ProductDetailModal/Page, SpecTable, ReviewSection
│       │   ├── cart/           # CartDrawer, CartItemRow, CheckoutModal
│       │   ├── auth/           # LoginModal, RegisterModal, ProfileView
│       │   └── admin/          # AdminLayout, WatchFormModal, OrderList, SalesAnalyticsCard
│       ├── hooks/              # Custom reusable hooks (useWatches, useCatalogFilter)
│       ├── styles/             # Tailwind CSS & luxury typography styling
│       └── utils/              # formatTMT, formatDate, api client
├── tests/                      # Automated Test Suite (>70% coverage target)
│   ├── unit/
│   │   ├── filterEngine.test.ts    # Multi-faceted filter intersection tests
│   │   ├── orderService.test.ts    # Inventory validation & stock decrement tests
│   │   ├── reviewService.test.ts   # Rating aggregation & average computation
│   │   └── i18nParity.test.ts      # Zero-untranslated-key check for tk, ru, en
│   ├── integration/
│   │   ├── authApi.test.ts         # User registration, login, JWT validation, 401/403
│   │   ├── watchApi.test.ts        # Catalog filtering API & search verification
│   │   ├── checkoutApi.test.ts     # Checkout validation, stock decrement, order history
│   │   ├── wishlistApi.test.ts     # Add/remove wishlist items
│   │   └── adminApi.test.ts        # Admin catalog CRUD, order status, sales analytics
│   └── setup.ts                # In-memory SQLite test database fixture
├── .env.example                # Environment variables template
├── package.json                # Project dependencies, build & test scripts
├── tsconfig.json               # TypeScript compiler configuration
├── tsconfig.server.json        # Backend TypeScript config
├── vite.config.ts              # Vite frontend configuration & API proxy
├── vitest.config.ts            # Vitest runner & code coverage configuration
├── tailwind.config.js          # Tailwind CSS luxury theme config
└── README.md                   # Comprehensive project documentation
```

---

## 6. Testing & Quality Assurance Strategy

### 6.1 Testing Stack
- **Runner**: Vitest (sub-second execution, native TypeScript, zero Babel).
- **HTTP Integration**: Supertest (`request(app)`) testing Express handlers in-memory without binding host TCP ports.
- **Database Isolation**: In tests, `new DatabaseSync(':memory:')` is spun up in `setup.ts`, migrated, and seeded in under 30 milliseconds. Every test run is hermetic and deterministic.
- **Coverage Tool**: `@vitest/coverage-v8` with a hard failure threshold configured at >70% coverage.

### 6.2 Target Coverage Allocation
| Module | Target Coverage | Key Test Scenarios |
|---|---|---|
| `catalogService` | >85% | Single filter, multi-filter intersection, price bounds, sorting, keyword search. |
| `orderService` | >90% | Order placement, stock deduction, over-order rejection, order status transition, sales analytics summation. |
| `reviewService`| >85% | New review submission, rating re-computation, review deletion, rating boundaries (1–5). |
| `authService`  | >85% | Registration, duplicate email check, password hashing, JWT issue & validation, role verification. |
| `API Routes`   | >80% | 401/403 unauthenticated/non-admin guards, 400 validation failures, 200/201 success payloads. |
| `i18n Parity`  | 100% | Automated reflection comparing keys across `en.ts`, `ru.ts`, and `tk.ts`. |

---

## 7. Configuration & Verification Scripts

### 7.1 Proposed `package.json` Scripts
```json
{
  "scripts": {
    "dev": "concurrently \"tsx watch src/server/index.ts\" \"vite\"",
    "build": "tsc -b && vite build",
    "start": "NODE_ENV=production tsx src/server/index.ts",
    "db:migrate": "tsx src/server/db/migrate.ts",
    "db:seed": "tsx src/server/db/seed.ts",
    "test": "vitest run",
    "test:coverage": "vitest run --coverage",
    "lint": "tsc --noEmit"
  }
}
```

### 7.2 Key Dependencies
- **Core Server**: `express`, `cors`, `jsonwebtoken`, `bcryptjs`
- **Core Client**: `react`, `react-dom`, `lucide-react`
- **Development & Build**: `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `postcss`, `autoprefixer`, `tsx`, `concurrently`
- **Testing**: `vitest`, `@vitest/coverage-v8`, `supertest`, `@types/supertest`, `@types/express`, `@types/jsonwebtoken`, `@types/bcryptjs`
- **Database Engine**: Built-in `node:sqlite` (Zero external npm dependency)

---

## 8. Summary of Architectural Decisions & Risk Mitigations

1. **Native SQLite Engine**: Avoided `better-sqlite3` native build failures on Windows with Node 24 by leveraging the built-in `node:sqlite` module.
2. **Vite + Express Architecture**: Avoided Next.js OneDrive file-locking conflicts (`EBUSY`) on Windows while keeping development fast, modular, and easy to test with Supertest.
3. **Hermetic In-Memory Testing**: Supertest + `:memory:` database guarantees deterministic test runs, 0 port conflicts, and rapid CI-level execution exceeding the 70% coverage requirement.
4. **Strongly-Typed Tri-Lingual Localization**: Dedicated translation dictionaries for `tk`, `ru`, and `en` with unit test enforcement prevent raw key leaks.
5. **Strict TMT Denomination**: Guaranteed throughout all schemas, calculations, orders, and sales metrics in Turkmenistani Manat.
