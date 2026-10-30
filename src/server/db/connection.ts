// src/server/db/connection.ts
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(UPPER(status) IN ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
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
    paymentMethod TEXT NOT NULL DEFAULT 'CASH_ON_DELIVERY' CHECK(UPPER(paymentMethod) IN ('COD', 'CARD', 'CASH_ON_DELIVERY', 'CARD_ON_DELIVERY', 'BANK_TRANSFER', 'ONLINE_PAYMENT')),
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
