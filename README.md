# Sagat — Trilingual Horological E-Commerce Platform

**Sagat** (*"Watch"* in Turkmen) is a production-ready, full-stack watch e-commerce platform built for the Turkmenistan market and international collectors. It provides a responsive customer storefront, multi-faceted horological catalog filtering, persistent shopping cart, atomic inventory checkout, wishlist & customer review systems, and a role-protected Admin Control Center.

All user interfaces and catalog data natively support **Turkmen (`tk`)**, **Russian (`ru`)**, and **English (`en`)** with instant client-side switching, and all prices, cart totals, orders, and revenue metrics are denominated in **Turkmenistani Manat (`TMT`)**.

---

## Table of Contents

1. [Key Features](#key-features)
2. [Architecture Overview](#architecture-overview)
3. [Getting Started & Setup](#getting-started--setup)
4. [Default Seeded Credentials](#default-seeded-credentials)
5. [Available NPM Scripts](#available-npm-scripts)
6. [REST API Reference & Examples](#rest-api-reference--examples)
7. [Testing & Verification](#testing--verification)

---

## Key Features

- **Trilingual Localization (`tk`, `ru`, `en`)**: Instant language toggle across 11 namespaces (`common`, `nav`, `catalog`, `product`, `cart`, `checkout`, `orders`, `reviews`, `admin`, `auth`, `errors`) with 100% key symmetry and localized watch descriptions.
- **Turkmenistani Manat (`TMT`) Currency Engine**: Deterministic pricing, cart subtotal, shipping threshold (`>= 1,000 TMT` free delivery across Turkmenistan; `50 TMT` standard delivery), order grand total, and sales analytics formatting (`e.g., 12,800 TMT`).
- **Multi-Faceted Horological Filtering**: Filter watches by Movement Type (`AUTOMATIC`, `QUARTZ`, `MECHANICAL`, `SOLAR`), Case Diameter range (`mm`), Water Resistance (`ATM`/`m`), Strap Material (`STEEL`, `LEATHER`, `TITANIUM`, `SILICONE`, `FABRIC`), Crystal Type (`SAPPHIRE`, `MINERAL`, `HARDLEX`, `ACRYLIC`), Category (`LUXURY`, `SPORTS`, `DRESS`, `DAILY`), Brand, Price Range (`TMT`), Stock Availability, and keyword search.
- **Product Detail & Horological Specs**: Multi-angle gallery, full technical specification table (caliber, power reserve, case diameter/thickness, lug width, water resistance, crystal, warranty, origin), stock status badge, and related watches.
- **Wishlist & Customer Reviews**: Persistent Favorites list and 1–5 star customer reviews with dynamic average rating and review count recalculation.
- **Atomic Inventory Checkout**: ACID-transactional checkout validating stock availability, atomically decrementing inventory (`stockCount`), generating unique `SAGAT-XXXXXX` order references, and automatically restoring stock when an order is cancelled.
- **Role-Protected Admin Dashboard**:
  - **Sales Analytics**: Total Revenue (`TMT`), Total Orders, Average Order Value (`TMT`), Order Status Breakdown, Top-Performing Watches, and Low-Stock Alerts (`<= 3` remaining).
  - **Watch Catalog & Inventory CRUD**: Create, edit, and delete watches, manage technical specs, and quick-edit stock counts and `TMT` prices.
  - **Order Fulfillment**: Filter/search orders, inspect customer delivery details and line items, and transition order statuses (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
  - **Review Moderation**: Filter customer reviews by star rating and delete inappropriate reviews with automatic rating recalculation.

---

## Architecture Overview

```text
sagat/
├── data/
│   └── sagat.db                 # Persistent SQLite database (auto-created & seeded)
├── src/
│   ├── shared/
│   │   ├── types.ts             # Shared TypeScript interfaces & domain contracts
│   │   ├── constants.ts         # Currency formatters, shipping rules & constants
│   │   └── i18n/                # Trilingual JSON dictionaries (tk.json, ru.json, en.json)
│   ├── server/
│   │   ├── index.ts             # Express HTTP server entry point
│   │   ├── app.ts               # Express application & middleware pipeline
│   │   ├── db/
│   │   │   ├── connection.ts    # node:sqlite DatabaseSync & ACID transaction runner
│   │   │   ├── schema.sql       # Relational DDL schema, constraints & indexes
│   │   │   ├── seed-data.ts     # 16 pre-seeded horological timepieces
│   │   │   └── seed.ts          # Idempotent database seeder
│   │   ├── middleware/
│   │   │   ├── auth.ts          # JWT authentication & RBAC (requireAdmin)
│   │   │   └── error.ts         # Centralized error handling middleware
│   │   └── routes/              # REST API routers (auth, watches, wishlist, cart, orders, reviews, admin)
│   └── client/
│       ├── main.tsx             # React 18 DOM entry point
│       ├── App.tsx              # Application router (Storefront + Admin Control Center)
│       ├── context/             # I18nContext, AuthContext, CartContext, WishlistContext
│       ├── components/          # Header, Footer, FilterSidebar, WatchCard, CartDrawer, AdminLayout, etc.
│       ├── pages/               # Customer Storefront pages & Admin management pages
│       └── utils/               # API client wrapper & TMT/date/horological formatters
└── tests/
    ├── unit/                    # Unit tests (i18n parity, TMT formatting, DB, UI exports)
    ├── integration/             # Supertest API & concurrency stress tests
    └── e2e/                     # Requirement-driven Tier 1–4 E2E verification suites
```

---

## Getting Started & Setup

### Prerequisites
- **Node.js** `>= 22.5.0` (uses built-in `node:sqlite` with zero native C++ build dependencies)
- **npm** `>= 10.0.0`

### Installation

```bash
cd "C:\Users\User\OneDrive\Masaüstü\Projeler\sagat"
npm install
```

### Seed the Database

The database automatically initializes and seeds on server startup, or you can run the idempotent seeder manually:

```bash
npm run db:seed
```

### Start in Development Mode

Starts both the Express REST API server (`http://localhost:3000` / API) and the Vite React client with hot reload:

```bash
npm run dev
```

### Build & Run for Production

1. Copy `.env.example` to `.env` and configure your strong `JWT_SECRET` (`>= 32` chars), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID`:

```bash
cp .env.example .env
```

2. Build the server & React SPA bundle and start the single-server production host:

```bash
npm run build
npm start
```

> **Note:** In `NODE_ENV=production`, demo watches and test accounts are **not** auto-seeded unless `SEED_DEMO_DATA=true`, and the server enforces a strong `JWT_SECRET` while serving both the compiled frontend (`dist/client`), uploaded watch photos (`/uploads`), and the `/api` REST backend from a single port (`5000` by default).

---

## Default Seeded Credentials

| Role | Email | Password | Capabilities |
|------|-------|----------|--------------|
| **Admin** | `admin@sagat.tm` | `Admin123!` | Full storefront access + Admin Control Center (`/admin`) |
| **Customer** | `customer@sagat.tm` | `Customer123!` | Customer storefront, wishlist, reviews, cart, checkout & order history |

---

## Available NPM Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run backend and frontend concurrently in development mode |
| `npm run build` | Compile backend TypeScript (`tsconfig.server.json`) and bundle Vite client (`dist/client`) |
| `npm start` | Start production server serving both REST API and compiled frontend |
| `npm run db:seed` | Initialize SQLite schema and seed 16 watches + default accounts |
| `npm run lint` | Run strict TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Run unit test suites |
| `npm run test:e2e` | Run requirement-driven E2E test suites (`tests/e2e`) |
| `npm run test:all` | Run all unit, integration, and E2E test suites (`vitest run`) |
| `npm run test:coverage` | Run unit/integration tests with V8 code coverage report |

---

## REST API Reference & Examples

All endpoints are prefixed with `/api`. Protected endpoints accept `Authorization: Bearer <jwt_token>`.

### 1. Catalog & Multi-Faceted Filtering

#### `GET /api/watches`
Query parameters: `movement`, `brand`, `category`, `strapMaterial`, `crystalType`, `caseDiameterMin`, `caseDiameterMax`, `waterResistanceMin`, `priceMin`, `priceMax`, `inStockOnly`, `search`, `sortBy` (`newest`, `price_asc`, `price_desc`, `rating`), `page`, `limit`.

**Example Request:**
```http
GET /api/watches?movement=AUTOMATIC&waterResistanceMin=10&priceMax=50000&sortBy=price_asc
```

**Example Response (`200 OK`):**
```json
{
  "watches": [
    {
      "id": "watch-omega-seamaster-300",
      "brand": "Omega",
      "modelName": "Seamaster Diver 300M",
      "referenceNumber": "210.30.42.20.03.001",
      "category": "SPORTS",
      "movement": "AUTOMATIC",
      "caseDiameter": 42,
      "waterResistanceATM": 30,
      "strapMaterial": "STEEL",
      "priceTMT": 42000,
      "formattedPrice": "42,000 TMT",
      "stockCount": 6,
      "inStock": true,
      "averageRating": 4.9,
      "reviewCount": 2
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 1,
    "totalPages": 1
  }
}
```

### 2. Authentication & Profile

#### `POST /api/auth/login`
**Request Body:**
```json
{
  "email": "customer@sagat.tm",
  "password": "Customer123!"
}
```

**Response (`200 OK`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-customer-1",
    "email": "customer@sagat.tm",
    "name": "Merdan Berdiyew",
    "role": "CUSTOMER",
    "city": "Ashgabat"
  }
}
```

### 3. Shopping Cart & Atomic Checkout

#### `POST /api/cart/items`
**Request Body:**
```json
{
  "watchId": "watch-tissot-prx-80",
  "quantity": 1
}
```

#### `POST /api/orders` (or `POST /api/checkout`)
**Request Body:**
```json
{
  "customerName": "Merdan Berdiyew",
  "customerEmail": "customer@sagat.tm",
  "customerPhone": "+993 65 123456",
  "deliveryCity": "ashgabat",
  "deliveryAddress": "Magtymguly Avenue 42, Apt 18",
  "paymentMethod": "COD",
  "items": [
    {
      "watchId": "watch-tissot-prx-80",
      "quantity": 1
    }
  ]
}
```

**Response (`201 Created`):**
```json
{
  "id": "d84c92a0-4e11-4f88-9b1c-823a01f92c11",
  "orderNumber": "SAGAT-849201",
  "orderReference": "SAGAT-849201",
  "status": "PENDING",
  "subtotalTMT": 5400,
  "shippingFeeTMT": 0,
  "totalTMT": 5400,
  "currency": "TMT"
}
```

### 4. Customer Reviews & Wishlist

- `GET /api/wishlist` — List authenticated user's saved watches
- `POST /api/wishlist` — Add `{ "watchId": "..." }` to wishlist
- `DELETE /api/wishlist/:watchId` — Remove watch from wishlist
- `POST /api/watches/:id/reviews` (or `POST /api/reviews`) — Submit `{ "rating": 5, "comment": "Exceptional timepiece!" }`

### 5. Admin Operations (Requires `ADMIN` Role)

- `GET /api/admin/analytics` — Retrieve revenue in `TMT`, total orders, AOV, status breakdown, low-stock alerts (`stockCount <= 3`), and top-selling watches.
- `GET /api/admin/watches` — List and search catalog inventory.
- `POST /api/admin/watches` — Create a new watch with horological specs and `TMT` price.
- `PUT /api/admin/watches/:id` — Update watch specifications, descriptions, stock, and price.
- `PATCH /api/admin/watches/:id/inventory` — Quick-update `{ "priceTMT": 14500, "stockCount": 8 }`.
- `DELETE /api/admin/watches/:id` — Permanently delete watch from catalog.
- `GET /api/admin/orders` — List all customer orders with status/search filters.
- `PATCH /api/admin/orders/:id/status` — Update order status (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`). Cancelling an order atomically restores watch inventory.
- `GET /api/admin/reviews` — List customer reviews for moderation.
- `DELETE /api/admin/reviews/:id` — Delete a review and automatically recompute the watch's average rating.
- `GET /api/admin/users` — List all administrator and customer accounts (excluding password hashes).
- `POST /api/admin/users` — Create a new `ADMIN` or `CUSTOMER` staff/user account.
- `PATCH /api/admin/users/:id/role` — Promote or demote account role (`ADMIN` / `CUSTOMER`) with self-protection and last-admin protection.
- `PATCH /api/admin/users/:id/password` — Reset a staff/customer password.
- `DELETE /api/admin/users/:id` — Permanently delete an account (protects self & last remaining admin).
- `POST /api/admin/uploads` — Upload a watch image (`JPEG`, `PNG`, `WebP`, max `5 MB`, verified via magic bytes) to `/uploads/<uuid>.<ext>`.
- `PUT /api/auth/password` — Authenticated password change (`{ "currentPassword": "...", "newPassword": "..." }`).

---

## Testing & Verification

Run the complete verification suite:

```bash
npm run lint
npm run build
npm run test:all
```
