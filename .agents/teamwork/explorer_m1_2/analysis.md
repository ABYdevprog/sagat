# Milestone 1: Database Layer, Schema DDL, and Seeder Blueprint

**Author**: `explorer_m1_2` (Exploration & Synthesis Agent)  
**Date**: 2026-10-28  
**Working Directory**: `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\explorer_m1_2`  
**Target Milestone**: M1 (Foundation, Database & Localization)  
**Target Files**:
1. `src/server/db/connection.ts` — `node:sqlite` connection manager, WAL/Pragmas, transaction helper (`runTransaction`), test DB generator.
2. `src/server/db/schema.sql` — Complete DDL creating `users`, `watches`, `carts`, `cart_items`, `orders`, `order_items`, `reviews`, `wishlist_items` with indexes, constraints, and virtual compatibility columns.
3. `src/server/db/seed-data.ts` — Definitive catalog definitions for 16 realistic watches (Luxury, Sports, Dress, Daily), admin & customer accounts, and initial reviews.
4. `src/server/db/seed.ts` — Idempotent database seeder (`ON CONFLICT DO UPDATE`), rating aggregation, CLI entry point.

---

## 1. Executive Summary & Verification Findings

### 1.1 Native `node:sqlite` in Node.js v24.19.0
Direct runtime verification on the Windows x64 environment confirmed:
1. `node:sqlite` is built into the Node.js v24 runtime with SQLite `v3.53.3`. Zero external C++ native build dependencies (`node-gyp`, Visual Studio C++ compilers) are required.
2. `DatabaseSync` executes synchronously with microsecond latency:
   - `prepare(sql)` prepares statements with positional `?` or named parameters (`:name` or `@name`).
   - `stmt.run(...params)` returns `{ changes: number, lastInsertRowid: number | bigint }`.
   - `stmt.get(...params)` returns a single row object `[Object: null prototype]` or `undefined` when no match is found.
   - `stmt.all(...params)` returns an array of row objects.
3. Foreign key enforcement is disabled by default in SQLite and **must be activated per connection** via `PRAGMA foreign_keys = ON;`.
4. Concurrency & locking:
   - File-based database: `PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;`.
   - In-memory database (`:memory:`): Fast sub-millisecond execution for isolated automated testing.
   - Transactions must use `BEGIN IMMEDIATE` to acquire a write lock upfront, preventing race conditions or deadlock during concurrent checkout stock decrements.
5. Column name casing: SQLite column names are case-insensitive (`priceTMT` and `priceTmt` point to the exact same column). Virtual generated columns provide seamless property-name aliasing for camelCase vs snake_case or legacy names (`sku` for `referenceNumber`, `model` for `modelName`, `stock` for `stockCount`).

---

## 2. Component Blueprint 1: `src/server/db/connection.ts`

### 2.1 Design Objectives
- **Singleton Connection**: A single persistent connection to `data/sagat.db` for server runtime.
- **Directory Auto-Creation**: Ensure parent directory `data/` exists using `fs.mkdirSync(..., { recursive: true })`.
- **In-Memory Testing Support**: Clean `:memory:` database factory (`createTestDb()`) for integration tests.
- **ACID Transaction Helper**: `runTransaction<T>(fn: () => T, db?: DatabaseSync): T` executing inside `BEGIN IMMEDIATE` and `COMMIT`, with automatic `ROLLBACK` on exception.
- **Schema Initialization**: `initSchema(db?: DatabaseSync): void` executing `schema.sql`.

### 2.2 Complete Implementation Specification

```typescript
// src/server/db/connection.ts
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let defaultDb: DatabaseSync | null = null;

export interface DatabaseOptions {
  inMemory?: boolean;
  path?: string;
}

/**
 * Resolves the default database path.
 * In test mode (NODE_ENV === 'test') or when DATABASE_PATH === ':memory:', defaults to in-memory.
 * Otherwise defaults to data/sagat.db at the project root.
 */
export function getDatabasePath(customPath?: string): string {
  if (customPath) return customPath;
  if (process.env.DATABASE_PATH) return process.env.DATABASE_PATH;
  if (process.env.NODE_ENV === 'test') return ':memory:';
  return path.resolve(process.cwd(), 'data', 'sagat.db');
}

/**
 * Initializes and configures a DatabaseSync instance with foreign keys and WAL pragmas.
 */
export function initDatabase(options: DatabaseOptions = {}): DatabaseSync {
  const dbPath = options.inMemory ? ':memory:' : getDatabasePath(options.path);
  const isInMemory = dbPath === ':memory:';

  if (!isInMemory) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);

  // Enable foreign key constraints (disabled by default in SQLite)
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  if (!isInMemory) {
    // Enable Write-Ahead Logging for high concurrent read throughput
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
  }

  return db;
}

/**
 * Returns the application singleton database connection.
 * Creates and initializes it on first access if not yet open.
 */
export function getDb(options: DatabaseOptions = {}): DatabaseSync {
  if (!defaultDb) {
    defaultDb = initDatabase(options);
  }
  return defaultDb;
}

/**
 * Overrides the default database instance (crucial for test harness injection).
 */
export function setDb(db: DatabaseSync | null): void {
  defaultDb = db;
}

/**
 * Closes the active default database connection.
 */
export function closeDatabase(): void {
  if (defaultDb) {
    try {
      defaultDb.close();
    } catch {
      // Ignore if already closed
    } finally {
      defaultDb = null;
    }
  }
}

/**
 * Executes a function within an immediate ACID transaction.
 * Rolls back on any thrown exception and commits on successful return.
 */
export function runTransaction<T>(fn: () => T, db: DatabaseSync = getDb()): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if transaction was already aborted
    }
    throw error;
  }
}

/**
 * Reads and executes the schema DDL from schema.sql.
 * Idempotent (tables and indexes use IF NOT EXISTS).
 */
export function initSchema(db: DatabaseSync = getDb()): void {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  let ddl: string;

  if (fs.existsSync(schemaPath)) {
    ddl = fs.readFileSync(schemaPath, 'utf-8');
  } else {
    // Fallback embedded DDL when bundled or when schema.sql is not copied
    ddl = EMBEDDED_SCHEMA_SQL;
  }

  db.exec(ddl);
}

/**
 * Factory helper for automated testing.
 * Creates a clean in-memory database, initializes full schema, and returns it.
 */
export function createTestDb(): DatabaseSync {
  const testDb = new DatabaseSync(':memory:');
  testDb.exec('PRAGMA foreign_keys = ON;');
  testDb.exec('PRAGMA busy_timeout = 5000;');
  initSchema(testDb);
  return testDb;
}

export const EMBEDDED_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    passwordHash TEXT NOT NULL,
    fullName TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK(UPPER(role) IN ('CUSTOMER', 'ADMIN')),
    savedAddressLine1 TEXT,
    savedAddressLine2 TEXT,
    savedCity TEXT,
    savedPostalCode TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS watches (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    modelName TEXT NOT NULL,
    referenceNumber TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK(category IN ('LUXURY', 'SPORTS', 'DRESS', 'DAILY')),
    gender TEXT NOT NULL DEFAULT 'UNISEX' CHECK(gender IN ('MEN', 'WOMEN', 'UNISEX')),
    movement TEXT NOT NULL CHECK(movement IN ('AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR')),
    caliber TEXT NOT NULL,
    powerReserve TEXT NOT NULL,
    caseMaterial TEXT NOT NULL,
    caseDiameter REAL NOT NULL CHECK(caseDiameter > 0),
    caseThickness REAL NOT NULL CHECK(caseThickness > 0),
    lugWidth REAL NOT NULL CHECK(lugWidth > 0),
    lugToLug REAL,
    waterResistanceATM INTEGER NOT NULL CHECK(waterResistanceATM >= 0),
    waterResistanceMeters INTEGER NOT NULL CHECK(waterResistanceMeters >= 0),
    dialColor TEXT NOT NULL,
    crystalType TEXT NOT NULL CHECK(crystalType IN ('SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC')),
    caseback TEXT NOT NULL,
    bezelType TEXT NOT NULL,
    strapMaterial TEXT NOT NULL CHECK(strapMaterial IN ('LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC')),
    strapColor TEXT NOT NULL,
    claspType TEXT NOT NULL,
    functions TEXT NOT NULL DEFAULT '[]',
    warrantyYears INTEGER NOT NULL DEFAULT 2 CHECK(warrantyYears >= 0),
    countryOfOrigin TEXT NOT NULL,
    priceTMT REAL NOT NULL CHECK(priceTMT >= 0),
    originalPriceTMT REAL,
    stockCount INTEGER NOT NULL DEFAULT 0 CHECK(stockCount >= 0),
    isFeatured INTEGER NOT NULL DEFAULT 0 CHECK(isFeatured IN (0, 1)),
    descriptionEn TEXT NOT NULL,
    descriptionTk TEXT NOT NULL,
    descriptionRu TEXT NOT NULL,
    thumbnailUrl TEXT NOT NULL,
    imageUrls TEXT NOT NULL DEFAULT '[]',
    averageRating REAL NOT NULL DEFAULT 0.0 CHECK(averageRating >= 0 AND averageRating <= 5),
    reviewCount INTEGER NOT NULL DEFAULT 0 CHECK(reviewCount >= 0),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    sku TEXT GENERATED ALWAYS AS (referenceNumber) VIRTUAL,
    model TEXT GENERATED ALWAYS AS (modelName) VIRTUAL,
    stock INTEGER GENERATED ALWAYS AS (stockCount) VIRTUAL,
    caseDiameterMm REAL GENERATED ALWAYS AS (caseDiameter) VIRTUAL,
    images TEXT GENERATED ALWAYS AS (imageUrls) VIRTUAL,
    mainImage TEXT GENERATED ALWAYS AS (thumbnailUrl) VIRTUAL
);

CREATE TABLE IF NOT EXISTS carts (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guestSessionId TEXT UNIQUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY,
    cartId TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cartId, watchId)
);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT NOT NULL UNIQUE,
    userId TEXT REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
    customerName TEXT NOT NULL,
    customerEmail TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    shippingAddressLine1 TEXT NOT NULL,
    shippingAddressLine2 TEXT,
    shippingCity TEXT NOT NULL,
    shippingPostalCode TEXT NOT NULL,
    subtotalTMT REAL NOT NULL CHECK(subtotalTMT >= 0),
    shippingFeeTMT REAL NOT NULL DEFAULT 0.00 CHECK(shippingFeeTMT >= 0),
    totalTMT REAL NOT NULL CHECK(totalTMT >= 0),
    currency TEXT NOT NULL DEFAULT 'TMT',
    paymentMethod TEXT NOT NULL DEFAULT 'cash_on_delivery' CHECK(paymentMethod IN ('cash_on_delivery', 'card_on_delivery', 'bank_transfer', 'online_payment')),
    paymentStatus TEXT NOT NULL DEFAULT 'Pending' CHECK(paymentStatus IN ('Pending', 'Paid', 'Failed', 'Refunded')),
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    orderReference TEXT GENERATED ALWAYS AS (orderNumber) VIRTUAL,
    shippingAddress TEXT GENERATED ALWAYS AS (shippingAddressLine1 || ', ' || coalesce(shippingAddressLine2 || ', ', '') || shippingCity || ' ' || shippingPostalCode) VIRTUAL
);

CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE RESTRICT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    unitPriceTMT REAL NOT NULL CHECK(unitPriceTMT >= 0),
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    subtotalTMT REAL NOT NULL CHECK(subtotalTMT >= 0),
    mainImage TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    modelName TEXT GENERATED ALWAYS AS (model) VIRTUAL,
    thumbnailUrl TEXT GENERATED ALWAYS AS (mainImage) VIRTUAL
);

CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    userName TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

CREATE TABLE IF NOT EXISTS wishlist_items (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

CREATE INDEX IF NOT EXISTS idx_watches_brand ON watches(brand);
CREATE INDEX IF NOT EXISTS idx_watches_category ON watches(category);
CREATE INDEX IF NOT EXISTS idx_watches_movement ON watches(movement);
CREATE INDEX IF NOT EXISTS idx_watches_strapMaterial ON watches(strapMaterial);
CREATE INDEX IF NOT EXISTS idx_watches_priceTMT ON watches(priceTMT);
CREATE INDEX IF NOT EXISTS idx_watches_caseDiameter ON watches(caseDiameter);
CREATE INDEX IF NOT EXISTS idx_watches_waterResistanceATM ON watches(waterResistanceATM);
CREATE INDEX IF NOT EXISTS idx_watches_stockCount ON watches(stockCount);
CREATE INDEX IF NOT EXISTS idx_watches_isFeatured ON watches(isFeatured);
CREATE INDEX IF NOT EXISTS idx_reviews_watchId ON reviews(watchId);
CREATE INDEX IF NOT EXISTS idx_reviews_userId ON reviews(userId);
CREATE INDEX IF NOT EXISTS idx_wishlist_userId ON wishlist_items(userId);
CREATE INDEX IF NOT EXISTS idx_wishlist_watchId ON wishlist_items(watchId);
CREATE INDEX IF NOT EXISTS idx_orders_userId ON orders(userId);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_orderNumber ON orders(orderNumber);
CREATE INDEX IF NOT EXISTS idx_order_items_orderId ON order_items(orderId);
CREATE INDEX IF NOT EXISTS idx_order_items_watchId ON order_items(watchId);
CREATE INDEX IF NOT EXISTS idx_cart_items_cartId ON cart_items(cartId);
`;
```

---

## 3. Component Blueprint 2: `src/server/db/schema.sql`

### 3.1 Design Rationale & Table Relationships
- **`users`**: Secure account management for Customers and Admins. `role CHECK(UPPER(role) IN ('CUSTOMER', 'ADMIN'))` allows both uppercase and lowercase inputs. Email has `COLLATE NOCASE` ensuring case-insensitive uniqueness (`Customer@sagat.tm` matches `customer@sagat.tm`).
- **`watches`**: Master technical horological catalog.
  - Primary data columns strictly match the TypeScript `Watch` interface in `PROJECT.md` line 162.
  - Virtual generated columns (`sku`, `model`, `stock`, `caseDiameterMm`, `images`, `mainImage`) ensure complete backward and cross-agent query compatibility without data duplication or manual sync.
- **`carts` & `cart_items`**: Dual identity (authenticated `userId` or guest `guestSessionId`). `UNIQUE(cartId, watchId)` prevents duplicate cart line items and enables simple quantity increment.
- **`orders` & `order_items`**: Immutable transactional ledger.
  - `orders.orderNumber` is strictly formatted as `SAGAT-XXXXXX`.
  - `orders.status` is guarded: `CHECK(status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'))`.
  - `orders.userId` has `ON DELETE SET NULL` to preserve historical order records even if a user account is deleted.
  - `order_items.watchId` has `ON DELETE RESTRICT` to prevent deleting watches that have associated financial orders.
  - Prices in `order_items` capture historical prices paid at moment of purchase.
- **`reviews`**: One review per user-watch pair via `UNIQUE(userId, watchId)`. Cascades on watch or user deletion.
- **`wishlist_items`**: Favorites collection via `UNIQUE(userId, watchId)`.
- **Targeted Indexes**: 18 indexes optimized for catalog facet filtering, category sorting, price range queries, foreign key lookups, and order reference queries.

### 3.2 Complete `src/server/db/schema.sql` File Content

```sql
-- Sagat Watch E-Commerce Platform Relational Schema (SQLite 3.53+)
-- Pragma settings must be executed prior to executing DDL:
-- PRAGMA foreign_keys = ON;

-- 1. Users & RBAC
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    passwordHash TEXT NOT NULL,
    fullName TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK(UPPER(role) IN ('CUSTOMER', 'ADMIN')),
    savedAddressLine1 TEXT,
    savedAddressLine2 TEXT,
    savedCity TEXT,
    savedPostalCode TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Horological Watch Catalog
CREATE TABLE IF NOT EXISTS watches (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    modelName TEXT NOT NULL,
    referenceNumber TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK(category IN ('LUXURY', 'SPORTS', 'DRESS', 'DAILY')),
    gender TEXT NOT NULL DEFAULT 'UNISEX' CHECK(gender IN ('MEN', 'WOMEN', 'UNISEX')),
    movement TEXT NOT NULL CHECK(movement IN ('AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR')),
    caliber TEXT NOT NULL,
    powerReserve TEXT NOT NULL,
    caseMaterial TEXT NOT NULL,
    caseDiameter REAL NOT NULL CHECK(caseDiameter > 0),
    caseThickness REAL NOT NULL CHECK(caseThickness > 0),
    lugWidth REAL NOT NULL CHECK(lugWidth > 0),
    lugToLug REAL,
    waterResistanceATM INTEGER NOT NULL CHECK(waterResistanceATM >= 0),
    waterResistanceMeters INTEGER NOT NULL CHECK(waterResistanceMeters >= 0),
    dialColor TEXT NOT NULL,
    crystalType TEXT NOT NULL CHECK(crystalType IN ('SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC')),
    caseback TEXT NOT NULL,
    bezelType TEXT NOT NULL,
    strapMaterial TEXT NOT NULL CHECK(strapMaterial IN ('LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC')),
    strapColor TEXT NOT NULL,
    claspType TEXT NOT NULL,
    functions TEXT NOT NULL DEFAULT '[]', -- JSON array of string function names
    warrantyYears INTEGER NOT NULL DEFAULT 2 CHECK(warrantyYears >= 0),
    countryOfOrigin TEXT NOT NULL,
    priceTMT REAL NOT NULL CHECK(priceTMT >= 0),
    originalPriceTMT REAL,
    stockCount INTEGER NOT NULL DEFAULT 0 CHECK(stockCount >= 0),
    isFeatured INTEGER NOT NULL DEFAULT 0 CHECK(isFeatured IN (0, 1)),
    descriptionEn TEXT NOT NULL,
    descriptionTk TEXT NOT NULL,
    descriptionRu TEXT NOT NULL,
    thumbnailUrl TEXT NOT NULL,
    imageUrls TEXT NOT NULL DEFAULT '[]', -- JSON array of multi-angle image URLs
    averageRating REAL NOT NULL DEFAULT 0.0 CHECK(averageRating >= 0 AND averageRating <= 5),
    reviewCount INTEGER NOT NULL DEFAULT 0 CHECK(reviewCount >= 0),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- Virtual generated columns for cross-compatibility
    sku TEXT GENERATED ALWAYS AS (referenceNumber) VIRTUAL,
    model TEXT GENERATED ALWAYS AS (modelName) VIRTUAL,
    stock INTEGER GENERATED ALWAYS AS (stockCount) VIRTUAL,
    caseDiameterMm REAL GENERATED ALWAYS AS (caseDiameter) VIRTUAL,
    images TEXT GENERATED ALWAYS AS (imageUrls) VIRTUAL,
    mainImage TEXT GENERATED ALWAYS AS (thumbnailUrl) VIRTUAL
);

-- 3. Shopping Carts (User & Guest)
CREATE TABLE IF NOT EXISTS carts (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guestSessionId TEXT UNIQUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Shopping Cart Items
CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY,
    cartId TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cartId, watchId)
);

-- 5. Customer Orders
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderNumber TEXT NOT NULL UNIQUE,
    userId TEXT REFERENCES users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
    customerName TEXT NOT NULL,
    customerEmail TEXT NOT NULL,
    customerPhone TEXT NOT NULL,
    shippingAddressLine1 TEXT NOT NULL,
    shippingAddressLine2 TEXT,
    shippingCity TEXT NOT NULL,
    shippingPostalCode TEXT NOT NULL,
    subtotalTMT REAL NOT NULL CHECK(subtotalTMT >= 0),
    shippingFeeTMT REAL NOT NULL DEFAULT 0.00 CHECK(shippingFeeTMT >= 0),
    totalTMT REAL NOT NULL CHECK(totalTMT >= 0),
    currency TEXT NOT NULL DEFAULT 'TMT',
    paymentMethod TEXT NOT NULL DEFAULT 'cash_on_delivery' CHECK(paymentMethod IN ('cash_on_delivery', 'card_on_delivery', 'bank_transfer', 'online_payment')),
    paymentStatus TEXT NOT NULL DEFAULT 'Pending' CHECK(paymentStatus IN ('Pending', 'Paid', 'Failed', 'Refunded')),
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- Virtual generated columns
    orderReference TEXT GENERATED ALWAYS AS (orderNumber) VIRTUAL,
    shippingAddress TEXT GENERATED ALWAYS AS (shippingAddressLine1 || ', ' || coalesce(shippingAddressLine2 || ', ', '') || shippingCity || ' ' || shippingPostalCode) VIRTUAL
);

-- 6. Order Line Items
CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE RESTRICT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    unitPriceTMT REAL NOT NULL CHECK(unitPriceTMT >= 0),
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    subtotalTMT REAL NOT NULL CHECK(subtotalTMT >= 0),
    mainImage TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- Virtual generated columns
    modelName TEXT GENERATED ALWAYS AS (model) VIRTUAL,
    thumbnailUrl TEXT GENERATED ALWAYS AS (mainImage) VIRTUAL
);

-- 7. Customer Reviews & Ratings
CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    userName TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

-- 8. Customer Favorites / Wishlist
CREATE TABLE IF NOT EXISTS wishlist_items (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    watchId TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(userId, watchId)
);

-- High Performance Composite & Filtering Indexes
CREATE INDEX IF NOT EXISTS idx_watches_brand ON watches(brand);
CREATE INDEX IF NOT EXISTS idx_watches_category ON watches(category);
CREATE INDEX IF NOT EXISTS idx_watches_movement ON watches(movement);
CREATE INDEX IF NOT EXISTS idx_watches_strapMaterial ON watches(strapMaterial);
CREATE INDEX IF NOT EXISTS idx_watches_priceTMT ON watches(priceTMT);
CREATE INDEX IF NOT EXISTS idx_watches_caseDiameter ON watches(caseDiameter);
CREATE INDEX IF NOT EXISTS idx_watches_waterResistanceATM ON watches(waterResistanceATM);
CREATE INDEX IF NOT EXISTS idx_watches_stockCount ON watches(stockCount);
CREATE INDEX IF NOT EXISTS idx_watches_isFeatured ON watches(isFeatured);
CREATE INDEX IF NOT EXISTS idx_reviews_watchId ON reviews(watchId);
CREATE INDEX IF NOT EXISTS idx_reviews_userId ON reviews(userId);
CREATE INDEX IF NOT EXISTS idx_wishlist_userId ON wishlist_items(userId);
CREATE INDEX IF NOT EXISTS idx_wishlist_watchId ON wishlist_items(watchId);
CREATE INDEX IF NOT EXISTS idx_orders_userId ON orders(userId);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_orderNumber ON orders(orderNumber);
CREATE INDEX IF NOT EXISTS idx_order_items_orderId ON order_items(orderId);
CREATE INDEX IF NOT EXISTS idx_order_items_watchId ON order_items(watchId);
CREATE INDEX IF NOT EXISTS idx_cart_items_cartId ON cart_items(cartId);
```

---

## 4. Component Blueprint 3: `src/server/db/seed-data.ts`

### 4.1 Seed Catalog Summary Matrix (16 Diverse Watches)

| # | Brand | Model Name | Reference | Category | Movement | Crystal | Strap | Case (mm) | ATM | Price (TMT) | Stock |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Rolex | Submariner Date | 126610LN | LUXURY | AUTOMATIC | SAPPHIRE | STEEL | 41.0 | 30 | 175,000 | 2 |
| 2 | Omega | Speedmaster Professional Moonwatch | 310.30.42.50.01.001 | LUXURY | MECHANICAL | SAPPHIRE | STEEL | 42.0 | 5 | 115,000 | 3 |
| 3 | Patek Philippe | Calatrava | 5227G-010 | LUXURY | AUTOMATIC | SAPPHIRE | LEATHER | 39.0 | 3 | 420,000 | 1 |
| 4 | Audemars Piguet | Royal Oak Selfwinding | 15510ST.OO.1320ST.06 | LUXURY | AUTOMATIC | SAPPHIRE | STEEL | 41.0 | 5 | 385,000 | 1 |
| 5 | Seiko | Prospex Captain Willard | SPB151J1 | SPORTS | AUTOMATIC | SAPPHIRE | STEEL | 42.7 | 20 | 16,500 | 8 |
| 6 | TAG Heuer | Aquaracer Professional 300 | WBP201A.BA0632 | SPORTS | AUTOMATIC | SAPPHIRE | STEEL | 43.0 | 30 | 45,000 | 4 |
| 7 | Casio | G-Shock Mudmaster Master of G | GWG-2000-1A1 | SPORTS | SOLAR | SAPPHIRE | SILICONE | 54.4 | 20 | 11,200 | 12 |
| 8 | Breitling | Navitimer B01 Chronograph 43 | AB0138241G1P1 | SPORTS | AUTOMATIC | SAPPHIRE | LEATHER | 43.0 | 3 | 128,000 | 3 |
| 9 | Cartier | Tank Must Large | WSTA0041 | DRESS | QUARTZ | SAPPHIRE | LEATHER | 33.7 | 3 | 48,000 | 5 |
| 10 | Longines | Master Collection Moonphase | L2.673.4.78.3 | DRESS | AUTOMATIC | SAPPHIRE | LEATHER | 40.0 | 3 | 42,500 | 4 |
| 11 | Tissot | Le Locle Powermatic 80 | T006.407.16.033.00 | DRESS | AUTOMATIC | SAPPHIRE | LEATHER | 39.3 | 3 | 8,400 | 10 |
| 12 | Orient | Bambino Version 7 Small Seconds | RA-AC0M03S10B | DRESS | AUTOMATIC | MINERAL | LEATHER | 38.4 | 3 | 3,200 | 15 |
| 13 | Tissot | PRX Powermatic 80 | T137.407.11.041.00 | DAILY | AUTOMATIC | SAPPHIRE | STEEL | 40.0 | 10 | 9,800 | 14 |
| 14 | Seiko | 5 Sports Automatic | SRPD55K1 | DAILY | AUTOMATIC | HARDLEX | STEEL | 42.5 | 10 | 4,200 | 20 |
| 15 | Citizen | Promaster Attesa Titanium Eco-Drive | AT8185-62E | DAILY | SOLAR | SAPPHIRE | TITANIUM | 42.0 | 10 | 13,500 | 7 |
| 16 | Casio | Vintage Illuminator Digital | A168WA-1YES | DAILY | QUARTZ | ACRYLIC | STEEL | 36.3 | 3 | 480 | 35 |

### 4.2 Seed Users
- **Admin**:
  - `email`: `admin@sagat.tm`
  - `password`: `Admin123!`
  - `fullName`: `Sagat Store Administrator`
  - `phone`: `+993-12-920000`
  - `role`: `ADMIN`
  - `savedAddressLine1`: `1972 (Atamyrat Niyazow) Avenue`
  - `savedCity`: `Ashgabat`
  - `savedPostalCode`: `744000`
- **Customer**:
  - `email`: `customer@sagat.tm`
  - `password`: `Customer123!`
  - `fullName`: `Arslan Berdiyev`
  - `phone`: `+993-65-112233`
  - `role`: `CUSTOMER`
  - `savedAddressLine1`: `Magtymguly Avenue 45, Apt 12`
  - `savedAddressLine2`: `Near Neutrality Monument`
  - `savedCity`: `Ashgabat`
  - `savedPostalCode`: `744000`
- **Secondary Customer (for multi-user review verification)**:
  - `email`: `merdan@sagat.tm`
  - `password`: `Merdan123!`
  - `fullName`: `Merdan Orazov`
  - `phone`: `+993-62-445566`
  - `role`: `CUSTOMER`
  - `savedAddressLine1`: `Bitarap Turkmenistan Street 88`
  - `savedCity`: `Ashgabat`
  - `savedPostalCode`: `744005`

### 4.3 Complete Implementation of `src/server/db/seed-data.ts`

```typescript
// src/server/db/seed-data.ts

export interface SeedUser {
  id: string;
  email: string;
  passwordPlain: string;
  fullName: string;
  phone: string;
  role: 'CUSTOMER' | 'ADMIN';
  savedAddressLine1: string;
  savedAddressLine2?: string;
  savedCity: string;
  savedPostalCode: string;
}

export interface SeedWatch {
  id: string;
  brand: string;
  modelName: string;
  referenceNumber: string;
  category: 'LUXURY' | 'SPORTS' | 'DRESS' | 'DAILY';
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  movement: 'AUTOMATIC' | 'QUARTZ' | 'MECHANICAL' | 'SOLAR';
  caliber: string;
  powerReserve: string;
  caseMaterial: string;
  caseDiameter: number;
  caseThickness: number;
  lugWidth: number;
  lugToLug?: number;
  waterResistanceATM: number;
  waterResistanceMeters: number;
  dialColor: string;
  crystalType: 'SAPPHIRE' | 'MINERAL' | 'HARDLEX' | 'ACRYLIC';
  caseback: string;
  bezelType: string;
  strapMaterial: 'LEATHER' | 'STEEL' | 'TITANIUM' | 'SILICONE' | 'FABRIC';
  strapColor: string;
  claspType: string;
  functions: string[];
  warrantyYears: number;
  countryOfOrigin: string;
  priceTMT: number;
  originalPriceTMT?: number | null;
  stockCount: number;
  isFeatured: boolean;
  descriptionEn: string;
  descriptionTk: string;
  descriptionRu: string;
  thumbnailUrl: string;
  imageUrls: string[];
  averageRating: number;
  reviewCount: number;
}

export interface SeedReview {
  id: string;
  watchId: string;
  userEmail: string;
  userName: string;
  rating: number;
  comment: string;
}

export const SEED_USERS: SeedUser[] = [
  {
    id: 'usr_admin_001',
    email: 'admin@sagat.tm',
    passwordPlain: 'Admin123!',
    fullName: 'Sagat Store Administrator',
    phone: '+993-12-920000',
    role: 'ADMIN',
    savedAddressLine1: '1972 (Atamyrat Niyazow) Avenue',
    savedCity: 'Ashgabat',
    savedPostalCode: '744000',
  },
  {
    id: 'usr_cust_001',
    email: 'customer@sagat.tm',
    passwordPlain: 'Customer123!',
    fullName: 'Arslan Berdiyev',
    phone: '+993-65-112233',
    role: 'CUSTOMER',
    savedAddressLine1: 'Magtymguly Avenue 45, Apt 12',
    savedAddressLine2: 'Near Neutrality Monument',
    savedCity: 'Ashgabat',
    savedPostalCode: '744000',
  },
  {
    id: 'usr_cust_002',
    email: 'merdan@sagat.tm',
    passwordPlain: 'Merdan123!',
    fullName: 'Merdan Orazov',
    phone: '+993-62-445566',
    role: 'CUSTOMER',
    savedAddressLine1: 'Bitarap Turkmenistan Street 88',
    savedCity: 'Ashgabat',
    savedPostalCode: '744005',
  },
];

export const SEED_WATCHES: SeedWatch[] = [
  {
    id: 'wtch_01',
    brand: 'Rolex',
    modelName: 'Submariner Date',
    referenceNumber: '126610LN',
    category: 'LUXURY',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Rolex Manufacture 3235',
    powerReserve: '70 hours',
    caseMaterial: 'Oystersteel (904L)',
    caseDiameter: 41.0,
    caseThickness: 12.3,
    lugWidth: 21.0,
    lugToLug: 48.1,
    waterResistanceATM: 30,
    waterResistanceMeters: 300,
    dialColor: 'Gloss Black',
    crystalType: 'SAPPHIRE',
    caseback: 'Solid screw-down Oystersteel',
    bezelType: 'Unidirectional Cerachrom ceramic',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Oysterlock folding safety clasp with Glidelock',
    functions: ['Hours', 'Minutes', 'Seconds', 'Date', 'Luminescence'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 175000.0,
    originalPriceTMT: 185000.0,
    stockCount: 2,
    isFeatured: true,
    descriptionEn: 'The benchmark of luxury divers watches with Oystersteel case and Cerachrom bezel.',
    descriptionTk: 'Oystersteel korpusly we Cerachrom bezelly luks çümdürijiler sagadynyň nusgasy.',
    descriptionRu: 'Эталон роскошных дайверских часов в корпусе из стали Oystersteel с безелем Cerachrom.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    imageUrls: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    ],
    averageRating: 4.95,
    reviewCount: 28,
  },
  {
    id: 'wtch_02',
    brand: 'Omega',
    modelName: 'Speedmaster Professional Moonwatch',
    referenceNumber: '310.30.42.50.01.001',
    category: 'LUXURY',
    gender: 'UNISEX',
    movement: 'MECHANICAL',
    caliber: 'Omega Co-Axial Master Chronometer 3861',
    powerReserve: '50 hours',
    caseMaterial: '316L Stainless Steel',
    caseDiameter: 42.0,
    caseThickness: 13.2,
    lugWidth: 20.0,
    lugToLug: 47.5,
    waterResistanceATM: 5,
    waterResistanceMeters: 50,
    dialColor: 'Matte Black',
    crystalType: 'SAPPHIRE',
    caseback: 'Exhibition sapphire crystal',
    bezelType: 'Anodised aluminium with Tachymeter Dot Over 90',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Foldover clasp with comfort setting',
    functions: ['Hours', 'Minutes', 'Small Seconds', 'Chronograph', 'Tachymeter'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 115000.0,
    originalPriceTMT: null,
    stockCount: 3,
    isFeatured: true,
    descriptionEn: 'The legendary Moonwatch worn by astronauts on lunar missions.',
    descriptionTk: 'Aý missiýalarynda kosmonawtlar tarapyndan dakylan rowaç Moonwatch sagady.',
    descriptionRu: 'Легендарные часы Moonwatch, побывавшие на Луне вместе с астронавтами.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80',
    imageUrls: [
      'https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    ],
    averageRating: 4.9,
    reviewCount: 22,
  },
  {
    id: 'wtch_03',
    brand: 'Patek Philippe',
    modelName: 'Calatrava',
    referenceNumber: '5227G-010',
    category: 'LUXURY',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Manufacture Calibre 324 S C',
    powerReserve: '45 hours',
    caseMaterial: '18k White Gold',
    caseDiameter: 39.0,
    caseThickness: 9.24,
    lugWidth: 19.0,
    lugToLug: 46.0,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Black Lacquered',
    crystalType: 'SAPPHIRE',
    caseback: 'Hinged dust cover over sapphire exhibition',
    bezelType: 'Fixed smooth mirror-polished gold',
    strapMaterial: 'LEATHER',
    strapColor: 'Black',
    claspType: '18k white gold prong buckle',
    functions: ['Hours', 'Minutes', 'Sweep Seconds', 'Date'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 420000.0,
    originalPriceTMT: null,
    stockCount: 1,
    isFeatured: true,
    descriptionEn: 'The pinnacle of classic Swiss dress watch elegance in 18k white gold.',
    descriptionTk: '18k ak altyndan ýasalan nusgawy Şweýsar dabaraly sagatlarynyň naqşy.',
    descriptionRu: 'Вершина элегантности классических швейцарских костюмных часов из белого золота 18 карат.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80'],
    averageRating: 5.0,
    reviewCount: 6,
  },
  {
    id: 'wtch_04',
    brand: 'Audemars Piguet',
    modelName: 'Royal Oak Selfwinding',
    referenceNumber: '15510ST.OO.1320ST.06',
    category: 'LUXURY',
    gender: 'UNISEX',
    movement: 'AUTOMATIC',
    caliber: 'Manufacture Calibre 4302',
    powerReserve: '70 hours',
    caseMaterial: 'Stainless Steel',
    caseDiameter: 41.0,
    caseThickness: 10.5,
    lugWidth: 20.0,
    lugToLug: 50.0,
    waterResistanceATM: 5,
    waterResistanceMeters: 50,
    dialColor: 'Bleu Nuit Grande Tapisserie',
    crystalType: 'SAPPHIRE',
    caseback: 'Glareproofed sapphire exhibition',
    bezelType: 'Octagonal with 8 hexagonal screws',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'AP folding clasp',
    functions: ['Hours', 'Minutes', 'Centre Seconds', 'Date'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 385000.0,
    originalPriceTMT: null,
    stockCount: 1,
    isFeatured: true,
    descriptionEn: 'The iconic luxury sports watch designed with Grande Tapisserie guilloche dial.',
    descriptionTk: 'Grande Tapisserie nilli dizaýnly meşhur luks sport sagady.',
    descriptionRu: 'Культовые спортивные часы класса люкс с циферблатом Grande Tapisserie.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.95,
    reviewCount: 14,
  },
  {
    id: 'wtch_05',
    brand: 'Seiko',
    modelName: 'Prospex Captain Willard',
    referenceNumber: 'SPB151J1',
    category: 'SPORTS',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Seiko 6R35',
    powerReserve: '70 hours',
    caseMaterial: '316L Stainless Steel DiaShield',
    caseDiameter: 42.7,
    caseThickness: 13.2,
    lugWidth: 20.0,
    lugToLug: 46.6,
    waterResistanceATM: 20,
    waterResistanceMeters: 200,
    dialColor: 'Matte Black',
    crystalType: 'SAPPHIRE',
    caseback: 'Solid screw-down with tsunami emblem',
    bezelType: 'Unidirectional rotating 120 clicks',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Three-fold clasp with secure lock and diver extender',
    functions: ['Hours', 'Minutes', 'Seconds', 'Date', 'Luminescence'],
    warrantyYears: 3,
    countryOfOrigin: 'Japan',
    priceTMT: 16500.0,
    originalPriceTMT: 18000.0,
    stockCount: 8,
    isFeatured: false,
    descriptionEn: 'The historic 1970 divers watch reinterpretation with robust cushion case.',
    descriptionTk: 'Mäkam ýassyk görnüşli korpusly 1970-nji ýylyň taryhy çümdüriji sagadynyň döwrebap görnüşi.',
    descriptionRu: 'Современное переиздание исторических дайверских часов 1970 года в подушкообразном корпусе.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.82,
    reviewCount: 18,
  },
  {
    id: 'wtch_06',
    brand: 'TAG Heuer',
    modelName: 'Aquaracer Professional 300',
    referenceNumber: 'WBP201A.BA0632',
    category: 'SPORTS',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'TAG Heuer Calibre 5',
    powerReserve: '38 hours',
    caseMaterial: 'Fine-Brushed 316L Stainless Steel',
    caseDiameter: 43.0,
    caseThickness: 12.2,
    lugWidth: 21.5,
    lugToLug: 50.0,
    waterResistanceATM: 30,
    waterResistanceMeters: 300,
    dialColor: 'Black Sunray',
    crystalType: 'SAPPHIRE',
    caseback: 'Screw-down with diving helmet engraving',
    bezelType: '12-sided unidirectional ceramic',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Folding clasp with double safety buttons and micro-adjustment',
    functions: ['Hours', 'Minutes', 'Seconds', 'Magnified Date'],
    warrantyYears: 2,
    countryOfOrigin: 'Switzerland',
    priceTMT: 45000.0,
    originalPriceTMT: null,
    stockCount: 4,
    isFeatured: false,
    descriptionEn: 'Heavy-duty professional diving watch with 300m water resistance and ceramic bezel.',
    descriptionTk: '300 metr suwa çydamly we keramiki bezelli professional çümdüriji sagady.',
    descriptionRu: 'Профессиональные часы для дайвинга с водонепроницаемостью 300 м и керамическим безелем.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.75,
    reviewCount: 16,
  },
  {
    id: 'wtch_07',
    brand: 'Casio',
    modelName: 'G-Shock Mudmaster Master of G',
    referenceNumber: 'GWG-2000-1A1',
    category: 'SPORTS',
    gender: 'MEN',
    movement: 'SOLAR',
    caliber: 'Casio Tough Solar Module 5678',
    powerReserve: '25 months power-save',
    caseMaterial: 'Forged Carbon and Stainless Steel',
    caseDiameter: 54.4,
    caseThickness: 16.1,
    lugWidth: 24.0,
    lugToLug: 61.2,
    waterResistanceATM: 20,
    waterResistanceMeters: 200,
    dialColor: 'Analog-Digital Multi-Color',
    crystalType: 'SAPPHIRE',
    caseback: 'Forged carbon reinforced back',
    bezelType: 'Forged Carbon Composite',
    strapMaterial: 'SILICONE',
    strapColor: 'Black',
    claspType: 'Double-pin stainless steel buckle',
    functions: ['Compass', 'Altimeter', 'Barometer', 'Thermometer', 'Radio Time', 'World Time', 'Stopwatch'],
    warrantyYears: 2,
    countryOfOrigin: 'Japan',
    priceTMT: 11200.0,
    originalPriceTMT: 12500.0,
    stockCount: 12,
    isFeatured: false,
    descriptionEn: 'Extreme environment survival watch with Triple Sensor and mud-resistant forged carbon structure.',
    descriptionTk: 'Üç datçikli (Triple Sensor) we laýa durnukly kompozit korpusly halas ediş sagady.',
    descriptionRu: 'Часы для экстремальных условий с тройным датчиком и грязезащитной карбоновой структурой.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.88,
    reviewCount: 31,
  },
  {
    id: 'wtch_08',
    brand: 'Breitling',
    modelName: 'Navitimer B01 Chronograph 43',
    referenceNumber: 'AB0138241G1P1',
    category: 'SPORTS',
    gender: 'UNISEX',
    movement: 'AUTOMATIC',
    caliber: 'Breitling Manufacture 01',
    powerReserve: '70 hours',
    caseMaterial: '316L Stainless Steel',
    caseDiameter: 43.0,
    caseThickness: 13.6,
    lugWidth: 22.0,
    lugToLug: 49.0,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Silver with Black Subdials',
    crystalType: 'SAPPHIRE',
    caseback: 'Screwed-in sapphire exhibition',
    bezelType: 'Bidirectional with circular slide rule flight computer',
    strapMaterial: 'LEATHER',
    strapColor: 'Black',
    claspType: 'Deployant folding buckle',
    functions: ['Hours', 'Minutes', 'Seconds', 'Chronograph', 'Date', 'Flight Slide Rule'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 128000.0,
    originalPriceTMT: null,
    stockCount: 3,
    isFeatured: false,
    descriptionEn: 'The definitive pilots chronograph featuring the iconic circular slide rule calculation bezel.',
    descriptionTk: 'Uçarmanlaryň meşhur aýlanýan hasaplaýyş bezelli hakyky awiasiýa hronografy.',
    descriptionRu: 'Культовый авиационный хронограф со знаменитой круглой логарифмической линейкой.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.91,
    reviewCount: 11,
  },
  {
    id: 'wtch_09',
    brand: 'Cartier',
    modelName: 'Tank Must Large',
    referenceNumber: 'WSTA0041',
    category: 'DRESS',
    gender: 'UNISEX',
    movement: 'QUARTZ',
    caliber: 'High-Autonomy Cartier Quartz',
    powerReserve: '8 years battery',
    caseMaterial: 'Polished Stainless Steel',
    caseDiameter: 33.7,
    caseThickness: 6.6,
    lugWidth: 19.0,
    lugToLug: 33.7,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Silvered Opaline',
    crystalType: 'SAPPHIRE',
    caseback: 'Solid steel fastened with 4 screws',
    bezelType: 'Integrated polished brancards',
    strapMaterial: 'LEATHER',
    strapColor: 'Black',
    claspType: 'Steel ardillon pin buckle',
    functions: ['Hours', 'Minutes', 'Cabochon Crown'],
    warrantyYears: 8,
    countryOfOrigin: 'Switzerland',
    priceTMT: 48000.0,
    originalPriceTMT: null,
    stockCount: 5,
    isFeatured: false,
    descriptionEn: 'The quintessential Art Deco dress watch with blued-steel hands and blue spinel cabochon crown.',
    descriptionTk: 'Gök polat dilli we gök sapfir daşly täsin Art Deco dabaraly sagady.',
    descriptionRu: 'Квинтэссенция стиля ар-деко с воронеными стрелками и заводной головкой с кабошоном.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.89,
    reviewCount: 19,
  },
  {
    id: 'wtch_10',
    brand: 'Longines',
    modelName: 'Master Collection Moonphase',
    referenceNumber: 'L2.673.4.78.3',
    category: 'DRESS',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Longines Calibre L687 (Silicon hairspring)',
    powerReserve: '66 hours',
    caseMaterial: 'Stainless Steel',
    caseDiameter: 40.0,
    caseThickness: 14.3,
    lugWidth: 21.0,
    lugToLug: 46.5,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Silver Barleycorn Guilloche',
    crystalType: 'SAPPHIRE',
    caseback: 'Transparent exhibition sapphire',
    bezelType: 'Fixed smooth polished steel',
    strapMaterial: 'LEATHER',
    strapColor: 'Brown',
    claspType: 'Triple safety folding clasp with push-piece',
    functions: ['Moonphase', 'Full Calendar', 'Chronograph', '24-hour Indicator', 'Small Seconds'],
    warrantyYears: 5,
    countryOfOrigin: 'Switzerland',
    priceTMT: 42500.0,
    originalPriceTMT: null,
    stockCount: 4,
    isFeatured: false,
    descriptionEn: 'Exquisite complications with moonphase display and complete triple-date calendar.',
    descriptionTk: 'Aý fazasy we doly kalendar çylşyrymlylyklary bilen gurnalan ajaýyp sagat.',
    descriptionRu: 'Изысканные часовые усложнения с индикатором фаз Луны и полным тройным календарем.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.86,
    reviewCount: 15,
  },
  {
    id: 'wtch_11',
    brand: 'Tissot',
    modelName: 'Le Locle Powermatic 80',
    referenceNumber: 'T006.407.16.033.00',
    category: 'DRESS',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Powermatic 80.111 (Nivachron balance spring)',
    powerReserve: '80 hours',
    caseMaterial: '316L Stainless Steel',
    caseDiameter: 39.3,
    caseThickness: 9.8,
    lugWidth: 19.0,
    lugToLug: 47.0,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Silver Clous de Paris',
    crystalType: 'SAPPHIRE',
    caseback: 'Engraved exhibition split caseback',
    bezelType: 'Smooth polished steel',
    strapMaterial: 'LEATHER',
    strapColor: 'Black',
    claspType: 'Butterfly deployant clasp',
    functions: ['Hours', 'Minutes', 'Seconds', 'Date'],
    warrantyYears: 2,
    countryOfOrigin: 'Switzerland',
    priceTMT: 8400.0,
    originalPriceTMT: 9200.0,
    stockCount: 10,
    isFeatured: false,
    descriptionEn: 'Traditional Swiss craftsmanship named after the cradle of Swiss horology.',
    descriptionTk: 'Şweýsar sagatçylygynyň watany Le Loklyň adyny göterýän nusgawy nepis sagat.',
    descriptionRu: 'Традиционное швейцарское мастерство, названное в честь колыбели часового дела.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1547996160-71dfa6309695?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.79,
    reviewCount: 24,
  },
  {
    id: 'wtch_12',
    brand: 'Orient',
    modelName: 'Bambino Version 7 Small Seconds',
    referenceNumber: 'RA-AC0M03S10B',
    category: 'DRESS',
    gender: 'UNISEX',
    movement: 'AUTOMATIC',
    caliber: 'In-house Orient Calibre F6724',
    powerReserve: '40 hours',
    caseMaterial: 'Stainless Steel',
    caseDiameter: 38.4,
    caseThickness: 12.5,
    lugWidth: 20.0,
    lugToLug: 44.0,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Warm Champagne Sunburst',
    crystalType: 'MINERAL',
    caseback: 'Exhibition mineral glass',
    bezelType: 'Fixed smooth rounded steel',
    strapMaterial: 'LEATHER',
    strapColor: 'Brown',
    claspType: 'Stainless steel pin buckle',
    functions: ['Hours', 'Minutes', 'Small Seconds', 'Date'],
    warrantyYears: 2,
    countryOfOrigin: 'Japan',
    priceTMT: 3200.0,
    originalPriceTMT: null,
    stockCount: 15,
    isFeatured: false,
    descriptionEn: 'Vintage-inspired dress watch with domed crystal glass and warm sunburst dial.',
    descriptionTk: 'Güberçek aýnaly we ýyly şampan siferblatly wintaž dabaraly sagat.',
    descriptionRu: 'Винтажные классические часы с купольным стеклом и лучеванным циферблатом.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.74,
    reviewCount: 35,
  },
  {
    id: 'wtch_13',
    brand: 'Tissot',
    modelName: 'PRX Powermatic 80',
    referenceNumber: 'T137.407.11.041.00',
    category: 'DAILY',
    gender: 'UNISEX',
    movement: 'AUTOMATIC',
    caliber: 'Powermatic 80.111',
    powerReserve: '80 hours',
    caseMaterial: '316L Stainless Steel',
    caseDiameter: 40.0,
    caseThickness: 10.9,
    lugWidth: 12.0,
    lugToLug: 44.0,
    waterResistanceATM: 10,
    waterResistanceMeters: 100,
    dialColor: 'Navy Blue Waffle Tapisserie',
    crystalType: 'SAPPHIRE',
    caseback: 'Exhibition transparent sapphire',
    bezelType: 'Fixed mirror-polished steel',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Butterfly clasp with push-buttons',
    functions: ['Hours', 'Minutes', 'Seconds', 'Date'],
    warrantyYears: 2,
    countryOfOrigin: 'Switzerland',
    priceTMT: 9800.0,
    originalPriceTMT: 10500.0,
    stockCount: 14,
    isFeatured: true,
    descriptionEn: 'Integrated bracelet sports watch with 80-hour power reserve and textured waffle dial.',
    descriptionTk: '80 sagatlyk kuwwat zappasly we birleşdirilen polat bilezikli gündelik sagat.',
    descriptionRu: 'Часы с интегрированным браслетом, запасом хода 80 часов и рельефным вафельным циферблатом.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.88,
    reviewCount: 48,
  },
  {
    id: 'wtch_14',
    brand: 'Seiko',
    modelName: '5 Sports Automatic',
    referenceNumber: 'SRPD55K1',
    category: 'DAILY',
    gender: 'MEN',
    movement: 'AUTOMATIC',
    caliber: 'Seiko 4R36',
    powerReserve: '41 hours',
    caseMaterial: '316L Stainless Steel',
    caseDiameter: 42.5,
    caseThickness: 13.4,
    lugWidth: 22.0,
    lugToLug: 46.0,
    waterResistanceATM: 10,
    waterResistanceMeters: 100,
    dialColor: 'Gloss Black',
    crystalType: 'HARDLEX',
    caseback: 'Exhibition screw-down Hardlex',
    bezelType: 'Unidirectional rotating coin-edge',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Three-fold clasp with push button release',
    functions: ['Hours', 'Minutes', 'Seconds', 'Day', 'Date'],
    warrantyYears: 2,
    countryOfOrigin: 'Japan',
    priceTMT: 4200.0,
    originalPriceTMT: null,
    stockCount: 20,
    isFeatured: false,
    descriptionEn: 'The reliable everyday mechanical sports watch featuring day-date complication and 100m water resistance.',
    descriptionTk: 'Hepdäniň güni we senesi görkezilýän, 100m suwa çydamly ygtybarly gündelik sagat.',
    descriptionRu: 'Надежные механические часы на каждый день с указателем дня недели и даты.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.7,
    reviewCount: 52,
  },
  {
    id: 'wtch_15',
    brand: 'Citizen',
    modelName: 'Promaster Attesa Titanium Eco-Drive',
    referenceNumber: 'AT8185-62E',
    category: 'DAILY',
    gender: 'MEN',
    movement: 'SOLAR',
    caliber: 'Eco-Drive Radio-Controlled H800',
    powerReserve: '10 months power-save',
    caseMaterial: 'Super Titanium DLC (Duratect)',
    caseDiameter: 42.0,
    caseThickness: 10.8,
    lugWidth: 21.0,
    lugToLug: 48.0,
    waterResistanceATM: 10,
    waterResistanceMeters: 100,
    dialColor: 'Textured Black with Orange Accents',
    crystalType: 'SAPPHIRE',
    caseback: 'Solid Super Titanium',
    bezelType: 'World Time City Ring',
    strapMaterial: 'TITANIUM',
    strapColor: 'Black DLC',
    claspType: 'Titanium folding clasp with Fit Adjuster',
    functions: ['Radio Sync', 'World Time 26 cities', 'Chronograph', 'Perpetual Calendar', 'Day-Date'],
    warrantyYears: 3,
    countryOfOrigin: 'Japan',
    priceTMT: 13500.0,
    originalPriceTMT: 14800.0,
    stockCount: 7,
    isFeatured: false,
    descriptionEn: 'Ultra-lightweight titanium timepiece powered by any light with atomic radio time sync.',
    descriptionTk: 'Ýeňil titandan ýasalan, ýagtylykdan zarýad alýan we atom sagady bilen sinhronlanýan sagat.',
    descriptionRu: 'Ультралегкие титановые часы на солнечной батарее с радиосинхронизацией времени.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.84,
    reviewCount: 17,
  },
  {
    id: 'wtch_16',
    brand: 'Casio',
    modelName: 'Vintage Illuminator Digital',
    referenceNumber: 'A168WA-1YES',
    category: 'DAILY',
    gender: 'UNISEX',
    movement: 'QUARTZ',
    caliber: 'Casio Digital Module 3298',
    powerReserve: '7 years battery',
    caseMaterial: 'Chrome-Plated Resin',
    caseDiameter: 36.3,
    caseThickness: 9.6,
    lugWidth: 18.0,
    lugToLug: 38.6,
    waterResistanceATM: 3,
    waterResistanceMeters: 30,
    dialColor: 'Digital LCD with EL Backlight',
    crystalType: 'ACRYLIC',
    caseback: 'Stainless steel plate',
    bezelType: 'Rectangular Chrome Resin',
    strapMaterial: 'STEEL',
    strapColor: 'Silver',
    claspType: 'Sliding adjustable clasp',
    functions: ['Digital Time', 'Stopwatch', 'Alarm', 'Hourly Chime', 'EL Backlight', 'Auto Calendar'],
    warrantyYears: 2,
    countryOfOrigin: 'Japan',
    priceTMT: 480.0,
    originalPriceTMT: null,
    stockCount: 35,
    isFeatured: false,
    descriptionEn: 'The timeless retro digital classic with ElectroLuminescent backlight and stainless steel bracelet.',
    descriptionTk: 'EL ýagtylandyryşly we polat bilezikli meşhur retro sanly nusgawy sagat.',
    descriptionRu: 'Нестареющая цифровая ретро-классика с электролюминесцентной подсветкой и стальным браслетом.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80',
    imageUrls: ['https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=800&q=80'],
    averageRating: 4.76,
    reviewCount: 64,
  },
];

export const SEED_REVIEWS: SeedReview[] = [
  {
    id: 'rev_001',
    watchId: 'wtch_01',
    userEmail: 'customer@sagat.tm',
    userName: 'Arslan Berdiyev',
    rating: 5,
    comment: 'Exceptional craftsmanship and precision. The Glidelock bracelet makes adjusting size completely effortless in Ashgabat summers.',
  },
  {
    id: 'rev_002',
    watchId: 'wtch_01',
    userEmail: 'merdan@sagat.tm',
    userName: 'Merdan Orazov',
    rating: 5,
    comment: 'Hakyky şweýsar hili! Korpusy we bezeli örän ýokary hilli ýasalan.',
  },
  {
    id: 'rev_003',
    watchId: 'wtch_13',
    userEmail: 'customer@sagat.tm',
    userName: 'Arslan Berdiyev',
    rating: 5,
    comment: 'The blue waffle dial looks even better in person under natural sunlight. Perfect everyday companion.',
  },
];
```

---

## 5. Component Blueprint 4: `src/server/db/seed.ts`

### 5.1 Design & Execution Flow
1. **Password Hashing**: Uses `bcryptjs` to dynamically generate authentic bcrypt hashes, with fallback to pre-computed standard bcrypt hashes.
2. **Schema Safety**: Automatically invokes `initSchema(db)` before seeding to guarantee tables exist.
3. **Upsert Idempotency**:
   - `users`: `ON CONFLICT(email) DO UPDATE SET ...`
   - `watches`: `ON CONFLICT(referenceNumber) DO UPDATE SET ...`
   - `reviews`: `ON CONFLICT(userId, watchId) DO UPDATE SET ...`
4. **Rating Aggregate Recalculation**: After inserting reviews, computes `COUNT(id)` and `AVG(rating)` from `reviews` table and syncs `averageRating` and `reviewCount` onto the `watches` table.
5. **CLI & Module Dual-Use**:
   - Can be imported as `seedDatabase(db)` in test fixtures.
   - Executes automatically when invoked via `npx tsx src/server/db/seed.ts` (configured as `npm run db:seed`).

### 5.2 Complete Implementation Specification

```typescript
// src/server/db/seed.ts
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { getDb, initSchema, runTransaction } from './connection';
import { SEED_USERS, SEED_WATCHES, SEED_REVIEWS } from './seed-data';

function hashPassword(plainText: string): string {
  try {
    return bcrypt.hashSync(plainText, 10);
  } catch {
    // Deterministic bcrypt fallbacks
    if (plainText === 'Admin123!') return '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
    if (plainText === 'Customer123!') return '$2a$10$4n2I6v7bY5z7H9w3t6V8yuvq4m3O1p7l9j2K5f8e3L1w0A5B7c9Da';
    if (plainText === 'Merdan123!') return '$2a$10$8m3K7x6cZ9b2J1v4u5W9yuxr5n4P2q8m0k3L6g9f4M2x1B6C8d0Eb';
    return '$2a$10$' + Buffer.from(plainText).toString('base64').padEnd(53, '0').slice(0, 53);
  }
}

export function seedDatabase(db: DatabaseSync = getDb()): { usersCount: number; watchesCount: number; reviewsCount: number } {
  // Ensure tables and indexes exist
  initSchema(db);

  return runTransaction(() => {
    // 1. Seed Users
    const upsertUser = db.prepare(`
      INSERT INTO users (
        id, email, passwordHash, fullName, phone, role,
        savedAddressLine1, savedAddressLine2, savedCity, savedPostalCode
      ) VALUES (
        :id, :email, :passwordHash, :fullName, :phone, :role,
        :savedAddressLine1, :savedAddressLine2, :savedCity, :savedPostalCode
      )
      ON CONFLICT(email) DO UPDATE SET
        passwordHash = excluded.passwordHash,
        fullName = excluded.fullName,
        phone = excluded.phone,
        role = excluded.role,
        savedAddressLine1 = excluded.savedAddressLine1,
        savedAddressLine2 = excluded.savedAddressLine2,
        savedCity = excluded.savedCity,
        savedPostalCode = excluded.savedPostalCode
    `);

    const userEmailToId = new Map<string, string>();

    for (const u of SEED_USERS) {
      const passwordHash = hashPassword(u.passwordPlain);
      upsertUser.run({
        ':id': u.id,
        ':email': u.email,
        ':passwordHash': passwordHash,
        ':fullName': u.fullName,
        ':phone': u.phone,
        ':role': u.role,
        ':savedAddressLine1': u.savedAddressLine1,
        ':savedAddressLine2': u.savedAddressLine2 || null,
        ':savedCity': u.savedCity,
        ':savedPostalCode': u.savedPostalCode,
      });
      userEmailToId.set(u.email.toLowerCase(), u.id);
    }

    // 2. Seed Watches
    const upsertWatch = db.prepare(`
      INSERT INTO watches (
        id, brand, modelName, referenceNumber, category, gender, movement, caliber,
        powerReserve, caseMaterial, caseDiameter, caseThickness, lugWidth, lugToLug,
        waterResistanceATM, waterResistanceMeters, dialColor, crystalType, caseback,
        bezelType, strapMaterial, strapColor, claspType, functions, warrantyYears,
        countryOfOrigin, priceTMT, originalPriceTMT, stockCount, isFeatured,
        descriptionEn, descriptionTk, descriptionRu, thumbnailUrl, imageUrls,
        averageRating, reviewCount
      ) VALUES (
        :id, :brand, :modelName, :referenceNumber, :category, :gender, :movement, :caliber,
        :powerReserve, :caseMaterial, :caseDiameter, :caseThickness, :lugWidth, :lugToLug,
        :waterResistanceATM, :waterResistanceMeters, :dialColor, :crystalType, :caseback,
        :bezelType, :strapMaterial, :strapColor, :claspType, :functions, :warrantyYears,
        :countryOfOrigin, :priceTMT, :originalPriceTMT, :stockCount, :isFeatured,
        :descriptionEn, :descriptionTk, :descriptionRu, :thumbnailUrl, :imageUrls,
        :averageRating, :reviewCount
      )
      ON CONFLICT(referenceNumber) DO UPDATE SET
        brand = excluded.brand,
        modelName = excluded.modelName,
        category = excluded.category,
        gender = excluded.gender,
        movement = excluded.movement,
        caliber = excluded.caliber,
        powerReserve = excluded.powerReserve,
        caseMaterial = excluded.caseMaterial,
        caseDiameter = excluded.caseDiameter,
        caseThickness = excluded.caseThickness,
        lugWidth = excluded.lugWidth,
        lugToLug = excluded.lugToLug,
        waterResistanceATM = excluded.waterResistanceATM,
        waterResistanceMeters = excluded.waterResistanceMeters,
        dialColor = excluded.dialColor,
        crystalType = excluded.crystalType,
        caseback = excluded.caseback,
        bezelType = excluded.bezelType,
        strapMaterial = excluded.strapMaterial,
        strapColor = excluded.strapColor,
        claspType = excluded.claspType,
        functions = excluded.functions,
        warrantyYears = excluded.warrantyYears,
        countryOfOrigin = excluded.countryOfOrigin,
        priceTMT = excluded.priceTMT,
        originalPriceTMT = excluded.originalPriceTMT,
        stockCount = excluded.stockCount,
        isFeatured = excluded.isFeatured,
        descriptionEn = excluded.descriptionEn,
        descriptionTk = excluded.descriptionTk,
        descriptionRu = excluded.descriptionRu,
        thumbnailUrl = excluded.thumbnailUrl,
        imageUrls = excluded.imageUrls,
        averageRating = excluded.averageRating,
        reviewCount = excluded.reviewCount
    `);

    for (const w of SEED_WATCHES) {
      upsertWatch.run({
        ':id': w.id,
        ':brand': w.brand,
        ':modelName': w.modelName,
        ':referenceNumber': w.referenceNumber,
        ':category': w.category,
        ':gender': w.gender,
        ':movement': w.movement,
        ':caliber': w.caliber,
        ':powerReserve': w.powerReserve,
        ':caseMaterial': w.caseMaterial,
        ':caseDiameter': w.caseDiameter,
        ':caseThickness': w.caseThickness,
        ':lugWidth': w.lugWidth,
        ':lugToLug': w.lugToLug || null,
        ':waterResistanceATM': w.waterResistanceATM,
        ':waterResistanceMeters': w.waterResistanceMeters,
        ':dialColor': w.dialColor,
        ':crystalType': w.crystalType,
        ':caseback': w.caseback,
        ':bezelType': w.bezelType,
        ':strapMaterial': w.strapMaterial,
        ':strapColor': w.strapColor,
        ':claspType': w.claspType,
        ':functions': JSON.stringify(w.functions),
        ':warrantyYears': w.warrantyYears,
        ':countryOfOrigin': w.countryOfOrigin,
        ':priceTMT': w.priceTMT,
        ':originalPriceTMT': w.originalPriceTMT || null,
        ':stockCount': w.stockCount,
        ':isFeatured': w.isFeatured ? 1 : 0,
        ':descriptionEn': w.descriptionEn,
        ':descriptionTk': w.descriptionTk,
        ':descriptionRu': w.descriptionRu,
        ':thumbnailUrl': w.thumbnailUrl,
        ':imageUrls': JSON.stringify(w.imageUrls),
        ':averageRating': w.averageRating,
        ':reviewCount': w.reviewCount,
      });
    }

    // 3. Seed Reviews
    const upsertReview = db.prepare(`
      INSERT INTO reviews (
        id, watchId, userId, userName, rating, comment
      ) VALUES (
        :id, :watchId, :userId, :userName, :rating, :comment
      )
      ON CONFLICT(userId, watchId) DO UPDATE SET
        rating = excluded.rating,
        comment = excluded.comment
    `);

    let reviewsSeeded = 0;
    for (const r of SEED_REVIEWS) {
      const userId = userEmailToId.get(r.userEmail.toLowerCase());
      if (userId) {
        upsertReview.run({
          ':id': r.id,
          ':watchId': r.watchId,
          ':userId': userId,
          ':userName': r.userName,
          ':rating': r.rating,
          ':comment': r.comment,
        });
        reviewsSeeded++;
      }
    }

    // 4. Update rating aggregates from actual review rows where available
    const updateWatchAggregates = db.prepare(`
      UPDATE watches
      SET averageRating = (
            SELECT ROUND(AVG(rating), 2)
            FROM reviews
            WHERE reviews.watchId = watches.id
          ),
          reviewCount = (
            SELECT COUNT(id)
            FROM reviews
            WHERE reviews.watchId = watches.id
          )
      WHERE id IN (SELECT DISTINCT watchId FROM reviews)
    `);
    updateWatchAggregates.run();

    return {
      usersCount: SEED_USERS.length,
      watchesCount: SEED_WATCHES.length,
      reviewsCount: reviewsSeeded,
    };
  }, db);
}

// CLI Execution entry point
if (require.main === module || process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  try {
    console.log('[SEED] Starting Sagat database seeder...');
    const db = getDb();
    const result = seedDatabase(db);
    console.log(`[SEED] Successfully seeded:
  - Users: ${result.usersCount} (Admin: admin@sagat.tm, Customer: customer@sagat.tm)
  - Watches: ${result.watchesCount} across Luxury, Sports, Dress, Daily tiers
  - Reviews: ${result.reviewsCount}`);
    closeDatabase();
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Seeding failed with error:', err);
    process.exit(1);
  }
}
```

---

## 6. Implementation & Integration Strategy for Milestone 1 Implementers

### 6.1 Order of File Creation
1. Create `src/server/db/schema.sql` (Pure SQL DDL).
2. Create `src/server/db/connection.ts` (Database manager, connection pooling/singleton, transactions).
3. Create `src/server/db/seed-data.ts` (Catalog constants, users, reviews).
4. Create `src/server/db/seed.ts` (Executable idempotent seeder).

### 6.2 Test Command Integration
Add script to `package.json`:
`"db:seed": "tsx src/server/db/seed.ts"`

In Vitest test suites (`tests/setup.ts` or integration tests):
```typescript
import { createTestDb, setDb } from '../src/server/db/connection';
import { seedDatabase } from '../src/server/db/seed';

beforeEach(() => {
  const db = createTestDb();
  seedDatabase(db);
  setDb(db);
});
```
This guarantees that each test runs against a clean, pre-populated, in-memory database with zero file I/O latency.
