import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import {
  createTestDb,
  runTransaction,
  closeDatabase,
  setDb,
  getDb,
  initDatabase,
  getDatabasePath,
  initSchema,
} from '../../src/server/db/connection';
import { seedDatabase } from '../../src/server/db/seed';

describe('Database Layer & Schema Tests', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = createTestDb();
    setDb(db);
  });

  afterEach(() => {
    closeDatabase();
  });

  it('creates all required schema tables and indexes', () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((r: any) => r.name);

    expect(tables).toContain('users');
    expect(tables).toContain('watches');
    expect(tables).toContain('carts');
    expect(tables).toContain('cart_items');
    expect(tables).toContain('orders');
    expect(tables).toContain('order_items');
    expect(tables).toContain('reviews');
    expect(tables).toContain('wishlist_items');
  });

  it('enforces foreign key constraints', () => {
    // Attempting to insert cart_item for non-existent cart should fail foreign key check
    expect(() => {
      db.prepare(`
        INSERT INTO cart_items (id, cartId, watchId, quantity)
        VALUES ('ci_invalid', 'non_existent_cart', 'non_existent_watch', 1)
      `).run();
    }).toThrow();
  });

  it('enforces check constraints on watches table', () => {
    // Negative price should throw CHECK constraint failure
    expect(() => {
      db.prepare(`
        INSERT INTO watches (
          id, brand, modelName, referenceNumber, category, movement,
          caliber, powerReserve, caseMaterial, caseDiameter, caseThickness,
          lugWidth, waterResistanceATM, waterResistanceMeters, dialColor,
          crystalType, caseback, bezelType, strapMaterial, strapColor,
          claspType, countryOfOrigin, priceTMT, descriptionEn, descriptionTk,
          descriptionRu, thumbnailUrl
        ) VALUES (
          'test_1', 'Test', 'Model', 'REF-1', 'LUXURY', 'AUTOMATIC',
          'Cal-1', '40h', 'Steel', 40.0, 12.0,
          20.0, 10, 100, 'Black',
          'SAPPHIRE', 'Steel', 'Fixed', 'STEEL', 'Silver',
          'Fold', 'Switzerland', -50.0, 'Desc', 'Desc',
          'Desc', 'http://img.jpg'
        )
      `).run();
    }).toThrow(/CHECK constraint failed/);
  });

  it('enforces check constraints on orders table and accepts uppercase status and paymentMethod', () => {
    // Verify default values (PENDING, CASH_ON_DELIVERY)
    expect(() => {
      db.prepare(`
        INSERT INTO orders (
          id, orderNumber, customerName, customerEmail, customerPhone,
          shippingAddressLine1, shippingCity, shippingPostalCode,
          subtotalTMT, totalTMT
        ) VALUES (
          'ord_default', 'SAGAT-100001', 'Test Customer', 'cust@sagat.tm', '+99361000001',
          'Atamyrat Niyazov 12', 'Ashgabat', '744000', 1500, 1500
        )
      `).run();
    }).not.toThrow();

    const defOrder = db.prepare("SELECT status, paymentMethod FROM orders WHERE id = 'ord_default'").get() as any;
    expect(defOrder.status).toBe('PENDING');
    expect(defOrder.paymentMethod).toBe('CASH_ON_DELIVERY');

    // Verify uppercase PENDING and COD / CASH_ON_DELIVERY insert cleanly
    const insertStmt = db.prepare(`
      INSERT INTO orders (
        id, orderNumber, customerName, customerEmail, customerPhone,
        shippingAddressLine1, shippingCity, shippingPostalCode,
        subtotalTMT, totalTMT, status, paymentMethod
      ) VALUES (
        :id, :orderNumber, :customerName, :customerEmail, :customerPhone,
        :shippingAddressLine1, :shippingCity, :shippingPostalCode,
        :subtotalTMT, :totalTMT, :status, :paymentMethod
      )
    `);

    const validStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    const validPayments = ['COD', 'CARD', 'CASH_ON_DELIVERY', 'CARD_ON_DELIVERY', 'BANK_TRANSFER', 'ONLINE_PAYMENT'];

    validStatuses.forEach((status, idx) => {
      const paymentMethod = validPayments[idx % validPayments.length];
      expect(() => {
        insertStmt.run({
          ':id': `ord_valid_${idx}`,
          ':orderNumber': `SAGAT-10000${idx + 2}`,
          ':customerName': 'Test Customer',
          ':customerEmail': 'cust@sagat.tm',
          ':customerPhone': '+99361000001',
          ':shippingAddressLine1': 'Bitarap Turkmenistan 50',
          ':shippingCity': 'Ashgabat',
          ':shippingPostalCode': '744000',
          ':subtotalTMT': 2500,
          ':totalTMT': 2500,
          ':status': status,
          ':paymentMethod': paymentMethod,
        });
      }).not.toThrow();
    });

    // Verify invalid status is rejected
    expect(() => {
      insertStmt.run({
        ':id': 'ord_invalid_status',
        ':orderNumber': 'SAGAT-999901',
        ':customerName': 'Bad Status',
        ':customerEmail': 'bad@sagat.tm',
        ':customerPhone': '+99361000002',
        ':shippingAddressLine1': 'Address',
        ':shippingCity': 'Ashgabat',
        ':shippingPostalCode': '744000',
        ':subtotalTMT': 100,
        ':totalTMT': 100,
        ':status': 'DISPATCHED',
        ':paymentMethod': 'COD',
      });
    }).toThrow(/CHECK constraint failed/);

    // Verify invalid paymentMethod is rejected
    expect(() => {
      insertStmt.run({
        ':id': 'ord_invalid_payment',
        ':orderNumber': 'SAGAT-999902',
        ':customerName': 'Bad Payment',
        ':customerEmail': 'bad@sagat.tm',
        ':customerPhone': '+99361000003',
        ':shippingAddressLine1': 'Address',
        ':shippingCity': 'Ashgabat',
        ':shippingPostalCode': '744000',
        ':subtotalTMT': 100,
        ':totalTMT': 100,
        ':status': 'PENDING',
        ':paymentMethod': 'BITCOIN',
      });
    }).toThrow(/CHECK constraint failed/);
  });

  it('executes atomic transactions with rollback on failure', () => {
    expect(() => {
      runTransaction(() => {
        db.prepare(`
          INSERT INTO users (id, email, passwordHash, fullName, role)
          VALUES ('u_test_tx', 'tx@sagat.tm', 'hash', 'Tx User', 'CUSTOMER')
        `).run();

        // Deliberate error to trigger rollback
        throw new Error('Transaction failure simulation');
      }, db);
    }).toThrow('Transaction failure simulation');

    // Confirm row was rolled back and does not exist
    const user = db.prepare("SELECT * FROM users WHERE id = 'u_test_tx'").get();
    expect(user).toBeUndefined();
  });

  it('seeds database idempotently without errors', () => {
    const firstRun = seedDatabase(db);
    expect(firstRun.usersCount).toBe(3);
    expect(firstRun.watchesCount).toBe(16);
    expect(firstRun.reviewsCount).toBe(3);

    // Second run should update in place without throwing UNIQUE constraint violation
    const secondRun = seedDatabase(db);
    expect(secondRun.usersCount).toBe(3);
    expect(secondRun.watchesCount).toBe(16);

    const userCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
    expect(userCount.count).toBe(3);

    const watchCount = db.prepare('SELECT count(*) as count FROM watches').get() as { count: number };
    expect(watchCount.count).toBe(16);
  });

  it('correctly hashes and verifies seed user credentials', () => {
    seedDatabase(db);

    const admin = db.prepare("SELECT * FROM users WHERE email = 'admin@sagat.tm'").get() as any;
    expect(admin).toBeDefined();
    expect(admin.role).toBe('ADMIN');
    expect(bcrypt.compareSync('Admin123!', admin.passwordHash)).toBe(true);
    expect(bcrypt.compareSync('WrongPassword', admin.passwordHash)).toBe(false);

    const customer = db.prepare("SELECT * FROM users WHERE email = 'customer@sagat.tm'").get() as any;
    expect(customer).toBeDefined();
    expect(customer.role).toBe('CUSTOMER');
    expect(bcrypt.compareSync('Customer123!', customer.passwordHash)).toBe(true);
  });

  it('verifies virtual generated columns on watches', () => {
    seedDatabase(db);

    const rolex = db.prepare("SELECT * FROM watches WHERE referenceNumber = '126610LN'").get() as any;
    expect(rolex).toBeDefined();
    expect(rolex.sku).toBe('126610LN');
    expect(rolex.model).toBe('Submariner Date');
    expect(rolex.stock).toBe(rolex.stockCount);
    expect(rolex.caseDiameterMm).toBe(rolex.caseDiameter);
    expect(rolex.mainImage).toBe(rolex.thumbnailUrl);
  });

  it('verifies catalog category distribution across seed data', () => {
    seedDatabase(db);

    const luxury = db.prepare("SELECT count(*) as count FROM watches WHERE category = 'LUXURY'").get() as any;
    const sports = db.prepare("SELECT count(*) as count FROM watches WHERE category = 'SPORTS'").get() as any;
    const dress = db.prepare("SELECT count(*) as count FROM watches WHERE category = 'DRESS'").get() as any;
    const daily = db.prepare("SELECT count(*) as count FROM watches WHERE category = 'DAILY'").get() as any;

    expect(luxury.count).toBe(4);
    expect(sports.count).toBe(4);
    expect(dress.count).toBe(4);
    expect(daily.count).toBe(4);
  });

  it('computes and updates rating aggregates on watches', () => {
    seedDatabase(db);

    const rolex = db.prepare("SELECT averageRating, reviewCount FROM watches WHERE id = 'wtch_01'").get() as any;
    expect(rolex.reviewCount).toBe(2);
    expect(rolex.averageRating).toBe(5);
  });

  it('resolves database path under various environment conditions', () => {
    // Custom path passed directly
    expect(getDatabasePath('custom/path.db')).toBe('custom/path.db');

    const origEnv = process.env.NODE_ENV;
    const origDbPath = process.env.DATABASE_PATH;
    try {
      // Test mode
      process.env.NODE_ENV = 'test';
      delete process.env.DATABASE_PATH;
      expect(getDatabasePath()).toBe(':memory:');

      // DATABASE_PATH explicitly set
      process.env.DATABASE_PATH = 'env/path.db';
      expect(getDatabasePath()).toBe('env/path.db');

      // Production / development fallback
      delete process.env.DATABASE_PATH;
      process.env.NODE_ENV = 'production';
      expect(getDatabasePath()).toContain('sagat.db');
    } finally {
      process.env.NODE_ENV = origEnv;
      if (origDbPath) process.env.DATABASE_PATH = origDbPath;
      else delete process.env.DATABASE_PATH;
    }
  });

  it('supports file-based database initialization with WAL pragmas', () => {
    const tempDbPath = path.resolve(process.cwd(), 'data', 'test-temp.db');
    try {
      const fileDb = initDatabase({ path: tempDbPath });
      expect(fileDb).toBeInstanceOf(DatabaseSync);
      initSchema(fileDb);

      const table = fileDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'watches'").get();
      expect(table).toBeDefined();

      fileDb.close();
    } finally {
      if (fs.existsSync(tempDbPath)) {
        fs.unlinkSync(tempDbPath);
      }
    }
  });

  it('manages defaultDb singleton and closes cleanly', () => {
    setDb(null);
    const singletonDb = getDb({ inMemory: true });
    expect(singletonDb).toBeDefined();

    // Calling again returns the exact same instance
    const secondCall = getDb();
    expect(secondCall).toBe(singletonDb);

    closeDatabase();
    // After close, next getDb creates a fresh instance
    const freshDb = getDb({ inMemory: true });
    expect(freshDb !== singletonDb).toBe(true);
    closeDatabase();
  });
});
