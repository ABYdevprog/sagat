/**
 * Sagat Horological Platform - Milestone 1 Adversarial Challenge Harness
 * Agent: challenger_m1_1
 * 
 * Empirically stress-tests:
 * 1. Concurrency, multi-connection locks & transaction rollbacks in node:sqlite
 * 2. Foreign key integrity enforcement (RESTRICT vs SET NULL vs CASCADE)
 * 3. SQL Check constraints (negative prices, invalid movement/category/strap enums, diameter <= 0, etc.)
 * 4. TMT Currency calculation precision & edge cases (floating noise, boundaries, extreme numbers)
 */

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  initSchema,
  runTransaction,
  initDatabase,
} from '../../../src/server/db/connection';
import {
  formatTMT,
  calculateCartTotals,
  generateOrderReference,
  FREE_SHIPPING_THRESHOLD_TMT,
  STANDARD_SHIPPING_FEE_TMT,
} from '../../../src/shared/constants';

interface TestResult {
  category: string;
  name: string;
  passed: boolean;
  error?: string;
  details?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, category: string, name: string, details?: string) {
  if (condition) {
    results.push({ category, name, passed: true, details });
    console.log(`  [PASS] ${name}`);
  } else {
    results.push({ category, name, passed: false, error: 'Assertion failed', details });
    console.error(`  [FAIL] ${name} - details: ${details}`);
  }
}

function assertThrows(
  fn: () => void,
  category: string,
  name: string,
  expectedPattern?: RegExp
) {
  try {
    fn();
    results.push({
      category,
      name,
      passed: false,
      error: 'Expected function to throw, but it succeeded without error',
    });
    console.error(`  [FAIL] ${name} - Did NOT throw as expected`);
  } catch (err: any) {
    if (expectedPattern && !expectedPattern.test(err.message)) {
      results.push({
        category,
        name,
        passed: false,
        error: `Threw error, but pattern ${expectedPattern} did not match: ${err.message}`,
      });
      console.error(`  [FAIL] ${name} - Pattern mismatch: ${err.message}`);
    } else {
      results.push({ category, name, passed: true, details: `Caught: ${err.message}` });
      console.log(`  [PASS] ${name} (caught expected error)`);
    }
  }
}

// Helper to seed a valid dummy watch
function insertValidWatch(db: DatabaseSync, id: string = 'w_test_valid', ref: string = 'REF-TEST-001') {
  db.prepare(`
    INSERT INTO watches (
      id, brand, modelName, referenceNumber, category, movement,
      caliber, powerReserve, caseMaterial, caseDiameter, caseThickness,
      lugWidth, waterResistanceATM, waterResistanceMeters, dialColor,
      crystalType, caseback, bezelType, strapMaterial, strapColor,
      claspType, countryOfOrigin, priceTMT, stockCount, descriptionEn, descriptionTk,
      descriptionRu, thumbnailUrl
    ) VALUES (
      ?, 'Rolex', 'Submariner', ?, 'LUXURY', 'AUTOMATIC',
      '3235', '70h', 'Oystersteel', 41.0, 12.5,
      21.0, 30, 300, 'Black',
      'SAPPHIRE', 'Solid', 'Cerachrom', 'STEEL', 'Silver',
      'Oysterlock', 'Switzerland', 145000.0, 5, 'En', 'Tk', 'Ru', 'http://img.jpg'
    )
  `).run(id, ref);
}

// Helper to seed a valid dummy user
function insertValidUser(db: DatabaseSync, id: string = 'u_test_valid', email: string = 'test@sagat.tm') {
  db.prepare(`
    INSERT INTO users (id, email, passwordHash, fullName, role)
    VALUES (?, ?, 'hash123', 'Test User', 'CUSTOMER')
  `).run(id, email);
}

async function runAllTests() {
  console.log('================================================================');
  console.log('STARTING EMPIRICAL ADVERSARIAL CHALLENGE HARNESS');
  console.log('================================================================\n');

  // ==========================================================================
  // CATEGORY 1: Concurrency & Transaction Rollbacks
  // ==========================================================================
  console.log('--- CATEGORY 1: Concurrency & Transaction Rollbacks ---');

  // 1.1 In-memory transaction rollback verification
  {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    initSchema(db);

    assertThrows(
      () => {
        runTransaction(() => {
          insertValidUser(db, 'u_rollback_1', 'u1@sagat.tm');
          insertValidWatch(db, 'w_rollback_1', 'REF-RB-01');
          throw new Error('Simulated crash midway through checkout');
        }, db);
      },
      'Concurrency & Rollbacks',
      '1.1 runTransaction rolls back multi-table writes on error',
      /Simulated crash/
    );

    const user = db.prepare("SELECT * FROM users WHERE id = 'u_rollback_1'").get();
    const watch = db.prepare("SELECT * FROM watches WHERE id = 'w_rollback_1'").get();
    assert(user === undefined, 'Concurrency & Rollbacks', '1.1b User record was rolled back cleanly');
    assert(watch === undefined, 'Concurrency & Rollbacks', '1.1c Watch record was rolled back cleanly');

    // 1.2 Connection usability after rollback
    let postRollbackWriteSucceeded = false;
    try {
      insertValidUser(db, 'u_after_rb', 'after@sagat.tm');
      const u = db.prepare("SELECT * FROM users WHERE id = 'u_after_rb'").get();
      postRollbackWriteSucceeded = u !== undefined;
    } catch (e: any) {
      postRollbackWriteSucceeded = false;
    }
    assert(postRollbackWriteSucceeded, 'Concurrency & Rollbacks', '1.2 Connection remains functional after rollback');

    // 1.3 Nested transactions detection
    assertThrows(
      () => {
        runTransaction(() => {
          runTransaction(() => {
            // SQLite does not support nested BEGIN IMMEDIATE
          }, db);
        }, db);
      },
      'Concurrency & Rollbacks',
      '1.3 Nested runTransaction calls are rejected by SQLite transaction lock',
      /cannot start a transaction within a transaction/
    );

    db.close();
  }

  // 1.4 Multi-Connection File DB Concurrency Stress Test
  {
    const tempDbPath = path.resolve(process.cwd(), 'data', 'challenge_concurrency_temp.db');
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
    if (fs.existsSync(`${tempDbPath}-wal`)) fs.unlinkSync(`${tempDbPath}-wal`);
    if (fs.existsSync(`${tempDbPath}-shm`)) fs.unlinkSync(`${tempDbPath}-shm`);

    // Create DB with WAL and busy timeout
    const dbMain = initDatabase({ path: tempDbPath });
    initSchema(dbMain);
    insertValidWatch(dbMain, 'w_concurrent_stock', 'REF-CONC-01');

    // Open 4 distinct connections simultaneously to simulate concurrent HTTP requests
    const conn1 = new DatabaseSync(tempDbPath);
    conn1.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    const conn2 = new DatabaseSync(tempDbPath);
    conn2.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    const conn3 = new DatabaseSync(tempDbPath);
    conn3.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

    // Test concurrent writes across separate connections
    let c1Success = false;
    let c2Success = false;
    let c3Success = false;

    try {
      runTransaction(() => {
        insertValidUser(conn1, 'u_conn1', 'conn1@sagat.tm');
      }, conn1);
      c1Success = true;
    } catch (e: any) {
      console.error('Conn1 write failed:', e);
    }

    try {
      runTransaction(() => {
        insertValidUser(conn2, 'u_conn2', 'conn2@sagat.tm');
      }, conn2);
      c2Success = true;
    } catch (e: any) {
      console.error('Conn2 write failed:', e);
    }

    try {
      runTransaction(() => {
        insertValidUser(conn3, 'u_conn3', 'conn3@sagat.tm');
      }, conn3);
      c3Success = true;
    } catch (e: any) {
      console.error('Conn3 write failed:', e);
    }

    assert(c1Success && c2Success && c3Success, 'Concurrency & Rollbacks', '1.4 Concurrent connections can write serially under WAL mode');

    // 1.5 Atomic stock decrement race condition simulation
    // Watch has stockCount = 1. Two connections attempt to decrement simultaneously.
    dbMain.prepare("UPDATE watches SET stockCount = 1 WHERE id = 'w_concurrent_stock'").run();

    const stmt1 = conn1.prepare("UPDATE watches SET stockCount = stockCount - 1 WHERE id = 'w_concurrent_stock' AND stockCount >= 1");
    const stmt2 = conn2.prepare("UPDATE watches SET stockCount = stockCount - 1 WHERE id = 'w_concurrent_stock' AND stockCount >= 1");

    const res1 = stmt1.run() as any;
    const res2 = stmt2.run() as any;

    const totalStockDecrements = (res1.changes || 0) + (res2.changes || 0);
    const updatedWatch = dbMain.prepare("SELECT stockCount FROM watches WHERE id = 'w_concurrent_stock'").get() as any;

    assert(
      totalStockDecrements === 1 && updatedWatch.stockCount === 0,
      'Concurrency & Rollbacks',
      '1.5 Atomic stock decrement prevents overselling when stock = 1',
      `Changes: c1=${res1.changes}, c2=${res2.changes}, finalStock=${updatedWatch.stockCount}`
    );

    // Clean up
    conn1.close();
    conn2.close();
    conn3.close();
    dbMain.close();

    try {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
      if (fs.existsSync(`${tempDbPath}-wal`)) fs.unlinkSync(`${tempDbPath}-wal`);
      if (fs.existsSync(`${tempDbPath}-shm`)) fs.unlinkSync(`${tempDbPath}-shm`);
    } catch {
      // Ignore cleanup error if Windows holds lock briefly
    }
  }

  // ==========================================================================
  // CATEGORY 2: Foreign Key Integrity Violations
  // ==========================================================================
  console.log('\n--- CATEGORY 2: Foreign Key Integrity Violations ---');

  {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    initSchema(db);

    insertValidUser(db, 'u_fk_1', 'fk1@sagat.tm');
    insertValidWatch(db, 'w_fk_1', 'REF-FK-01');

    // 2.1 Inserting orphan child records must fail
    assertThrows(
      () => {
        db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r1', 'w_nonexistent', 'u_fk_1', 'Name', 5, 'Great')").run();
      },
      'Foreign Key Integrity',
      '2.1 Review with non-existent watchId fails foreign key constraint',
      /FOREIGN KEY constraint failed/
    );

    assertThrows(
      () => {
        db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r2', 'w_fk_1', 'u_nonexistent', 'Name', 5, 'Great')").run();
      },
      'Foreign Key Integrity',
      '2.2 Review with non-existent userId fails foreign key constraint',
      /FOREIGN KEY constraint failed/
    );

    assertThrows(
      () => {
        db.prepare("INSERT INTO order_items (id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT) VALUES ('oi1', 'o_nonexistent', 'w_fk_1', 'Rolex', 'Sub', 100, 1, 100)").run();
      },
      'Foreign Key Integrity',
      '2.3 Order item with non-existent orderId fails foreign key constraint',
      /FOREIGN KEY constraint failed/
    );

    assertThrows(
      () => {
        // First create valid order
        db.prepare(`
          INSERT INTO orders (id, orderNumber, userId, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT)
          VALUES ('o_fk_valid', 'SAGAT-999001', 'u_fk_1', 'John', 'fk1@sagat.tm', '+99361234567', 'Magtymguly 10', 'Ashgabat', '744000', 100, 100)
        `).run();

        // Attempt order_item with non-existent watchId
        db.prepare("INSERT INTO order_items (id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT) VALUES ('oi_bad', 'o_fk_valid', 'w_nonexistent', 'Rolex', 'Sub', 100, 1, 100)").run();
      },
      'Foreign Key Integrity',
      '2.4 Order item with non-existent watchId fails foreign key constraint',
      /FOREIGN KEY constraint failed/
    );

    // 2.5 Deleting a Watch referenced in order_items MUST BE RESTRICTED
    // Seed order_item referencing w_fk_1
    db.prepare("INSERT INTO order_items (id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT) VALUES ('oi_valid_1', 'o_fk_valid', 'w_fk_1', 'Rolex', 'Sub', 100, 1, 100)").run();

    assertThrows(
      () => {
        db.prepare("DELETE FROM watches WHERE id = 'w_fk_1'").run();
      },
      'Foreign Key Integrity',
      '2.5 Deleting a watch referenced in order_items is RESTRICTED (protects order history)',
      /FOREIGN KEY constraint failed/
    );

    // Verify watch was NOT deleted
    const preservedWatch = db.prepare("SELECT * FROM watches WHERE id = 'w_fk_1'").get();
    assert(preservedWatch !== undefined, 'Foreign Key Integrity', '2.5b Watch was preserved after restricted delete');

    // 2.6 Deleting a User who has placed Orders -> userId in orders becomes SET NULL
    db.prepare("DELETE FROM users WHERE id = 'u_fk_1'").run();
    const preservedOrder = db.prepare("SELECT * FROM orders WHERE id = 'o_fk_valid'").get() as any;
    assert(
      preservedOrder !== undefined && preservedOrder.userId === null,
      'Foreign Key Integrity',
      '2.6 User deletion sets orders.userId to NULL without deleting customer order (ON DELETE SET NULL)',
      `userId is: ${preservedOrder?.userId}`
    );

    // 2.7 Deleting a Watch with Reviews, Wishlist, and Cart -> CASCADE deletes children
    insertValidUser(db, 'u_cascade_test', 'casc@sagat.tm');
    insertValidWatch(db, 'w_cascade_test', 'REF-CASC-01');

    // Add review
    db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('rev_casc', 'w_cascade_test', 'u_cascade_test', 'Cas', 5, 'Super')").run();

    // Add wishlist item
    db.prepare("INSERT INTO wishlist_items (id, userId, watchId) VALUES ('wl_casc', 'u_cascade_test', 'w_cascade_test')").run();

    // Add cart & cart item
    db.prepare("INSERT INTO carts (id, userId) VALUES ('cart_casc', 'u_cascade_test')").run();
    db.prepare("INSERT INTO cart_items (id, cartId, watchId, quantity) VALUES ('ci_casc', 'cart_casc', 'w_cascade_test', 2)").run();

    // Now delete watch (it is not in order_items, so CASCADE applies)
    db.prepare("DELETE FROM watches WHERE id = 'w_cascade_test'").run();

    const rev = db.prepare("SELECT * FROM reviews WHERE id = 'rev_casc'").get();
    const wl = db.prepare("SELECT * FROM wishlist_items WHERE id = 'wl_casc'").get();
    const ci = db.prepare("SELECT * FROM cart_items WHERE id = 'ci_casc'").get();

    assert(rev === undefined, 'Foreign Key Integrity', '2.7a Reviews cascade delete on watch removal');
    assert(wl === undefined, 'Foreign Key Integrity', '2.7b Wishlist items cascade delete on watch removal');
    assert(ci === undefined, 'Foreign Key Integrity', '2.7c Cart items cascade delete on watch removal');

    db.close();
  }

  // ==========================================================================
  // CATEGORY 3: SQL Check Constraints Violations
  // ==========================================================================
  console.log('\n--- CATEGORY 3: SQL Check Constraints Violations ---');

  {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    initSchema(db);

    const baseWatch = {
      id: 'w_chk_test',
      brand: 'Omega',
      modelName: 'Speedmaster',
      referenceNumber: '310.30.42.50.01.001',
      category: 'SPORTS',
      gender: 'MEN',
      movement: 'MECHANICAL',
      caliber: '3861',
      powerReserve: '50h',
      caseMaterial: 'Steel',
      caseDiameter: 42.0,
      caseThickness: 13.2,
      lugWidth: 20.0,
      waterResistanceATM: 5,
      waterResistanceMeters: 50,
      dialColor: 'Black',
      crystalType: 'SAPPHIRE',
      caseback: 'Exhibition',
      bezelType: 'Tachymeter',
      strapMaterial: 'STEEL',
      strapColor: 'Silver',
      claspType: 'Fold',
      countryOfOrigin: 'Switzerland',
      priceTMT: 95000.0,
      stockCount: 3,
      isFeatured: 1,
      averageRating: 4.8,
      reviewCount: 12,
      descriptionEn: 'En',
      descriptionTk: 'Tk',
      descriptionRu: 'Ru',
      thumbnailUrl: 'http://img.jpg',
    };

    function tryInsertWatch(overrides: Partial<typeof baseWatch>, testName: string) {
      const data = { ...baseWatch, ...overrides };
      assertThrows(
        () => {
          db.prepare(`
            INSERT INTO watches (
              id, brand, modelName, referenceNumber, category, gender, movement,
              caliber, powerReserve, caseMaterial, caseDiameter, caseThickness,
              lugWidth, waterResistanceATM, waterResistanceMeters, dialColor,
              crystalType, caseback, bezelType, strapMaterial, strapColor,
              claspType, countryOfOrigin, priceTMT, stockCount, isFeatured,
              averageRating, reviewCount, descriptionEn, descriptionTk, descriptionRu, thumbnailUrl
            ) VALUES (
              @id, @brand, @modelName, @referenceNumber, @category, @gender, @movement,
              @caliber, @powerReserve, @caseMaterial, @caseDiameter, @caseThickness,
              @lugWidth, @waterResistanceATM, @waterResistanceMeters, @dialColor,
              @crystalType, @caseback, @bezelType, @strapMaterial, @strapColor,
              @claspType, @countryOfOrigin, @priceTMT, @stockCount, @isFeatured,
              @averageRating, @reviewCount, @descriptionEn, @descriptionTk, @descriptionRu, @thumbnailUrl
            )
          `).run(data);
        },
        'SQL Check Constraints',
        testName,
        /CHECK constraint failed/
      );
    }

    // 3.1 Negative priceTMT
    tryInsertWatch({ priceTMT: -0.01 }, '3.1 Negative priceTMT (-0.01) rejected by CHECK(priceTMT >= 0)');
    tryInsertWatch({ priceTMT: -5000 }, '3.1b Negative priceTMT (-5000) rejected by CHECK(priceTMT >= 0)');

    // 3.2 Diameter <= 0
    tryInsertWatch({ caseDiameter: 0 }, '3.2 Case diameter 0 rejected by CHECK(caseDiameter > 0)');
    tryInsertWatch({ caseDiameter: -42.0 }, '3.2b Negative case diameter rejected by CHECK(caseDiameter > 0)');

    // 3.3 Thickness <= 0
    tryInsertWatch({ caseThickness: 0 }, '3.3 Case thickness 0 rejected by CHECK(caseThickness > 0)');
    tryInsertWatch({ caseThickness: -10 }, '3.3b Negative case thickness rejected by CHECK(caseThickness > 0)');

    // 3.4 Lug width <= 0
    tryInsertWatch({ lugWidth: 0 }, '3.4 Lug width 0 rejected by CHECK(lugWidth > 0)');
    tryInsertWatch({ lugWidth: -20 }, '3.4b Negative lug width rejected by CHECK(lugWidth > 0)');

    // 3.5 Negative water resistance
    tryInsertWatch({ waterResistanceATM: -1 }, '3.5 Negative waterResistanceATM rejected by CHECK(waterResistanceATM >= 0)');
    tryInsertWatch({ waterResistanceMeters: -10 }, '3.5b Negative waterResistanceMeters rejected by CHECK(waterResistanceMeters >= 0)');

    // 3.6 Invalid Movement Enum
    tryInsertWatch({ movement: 'KINETIC' as any }, '3.6 Invalid movement "KINETIC" rejected by enum CHECK');
    tryInsertWatch({ movement: 'automatic' as any }, '3.6b Lowercase movement "automatic" rejected (case sensitivity check)');

    // 3.7 Invalid Category Enum
    tryInsertWatch({ category: 'SMARTWATCH' as any }, '3.7 Invalid category "SMARTWATCH" rejected by enum CHECK');

    // 3.8 Invalid Crystal Type Enum
    tryInsertWatch({ crystalType: 'PLASTIC' as any }, '3.8 Invalid crystalType "PLASTIC" rejected by enum CHECK');

    // 3.9 Invalid Strap Material Enum
    tryInsertWatch({ strapMaterial: 'RUBBER' as any }, '3.9 Invalid strapMaterial "RUBBER" rejected by enum CHECK');

    // 3.10 Invalid Gender Enum
    tryInsertWatch({ gender: 'CHILDREN' as any }, '3.10 Invalid gender "CHILDREN" rejected by enum CHECK');

    // 3.11 Invalid isFeatured boolean (must be 0 or 1)
    tryInsertWatch({ isFeatured: 2 as any }, '3.11 Invalid isFeatured (2) rejected by CHECK(isFeatured IN (0, 1))');
    tryInsertWatch({ isFeatured: -1 as any }, '3.11b Invalid isFeatured (-1) rejected by CHECK(isFeatured IN (0, 1))');

    // 3.12 Rating boundaries
    tryInsertWatch({ averageRating: 5.1 }, '3.12 Average rating > 5.0 (5.1) rejected by CHECK(averageRating <= 5)');
    tryInsertWatch({ averageRating: -0.1 }, '3.12b Negative average rating (-0.1) rejected by CHECK(averageRating >= 0)');

    // 3.13 Review count negative
    tryInsertWatch({ reviewCount: -1 }, '3.13 Negative review count (-1) rejected by CHECK(reviewCount >= 0)');

    // 3.14 Stock count negative
    tryInsertWatch({ stockCount: -5 }, '3.14 Negative stock count (-5) rejected by CHECK(stockCount >= 0)');

    // 3.15 User Role Check constraint
    assertThrows(
      () => {
        db.prepare("INSERT INTO users (id, email, passwordHash, fullName, role) VALUES ('u_bad_role', 'hacker@sagat.tm', 'h', 'Hacker', 'SUPERUSER')").run();
      },
      'SQL Check Constraints',
      '3.15 Invalid user role "SUPERUSER" rejected by CHECK(UPPER(role) IN (CUSTOMER, ADMIN))',
      /CHECK constraint failed/
    );

    // 3.16 Case-Insensitive Unique Email (COLLATE NOCASE)
    db.prepare("INSERT INTO users (id, email, passwordHash, fullName, role) VALUES ('u_email_1', 'admin@sagat.tm', 'h', 'Admin', 'ADMIN')").run();
    assertThrows(
      () => {
        db.prepare("INSERT INTO users (id, email, passwordHash, fullName, role) VALUES ('u_email_2', 'ADMIN@SAGAT.TM', 'h', 'Admin Upper', 'ADMIN')").run();
      },
      'SQL Check Constraints',
      '3.16 Case-insensitive duplicate email (ADMIN@SAGAT.TM) rejected by UNIQUE COLLATE NOCASE',
      /UNIQUE constraint failed/
    );

    // 3.17 Review Rating boundaries (1 to 5)
    insertValidWatch(db, 'w_rev_test', 'REF-REV-01');
    assertThrows(
      () => {
        db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r_zero', 'w_rev_test', 'u_email_1', 'Admin', 0, 'Zero')").run();
      },
      'SQL Check Constraints',
      '3.17 Rating 0 rejected by CHECK(rating >= 1 AND rating <= 5)',
      /CHECK constraint failed/
    );

    assertThrows(
      () => {
        db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r_six', 'w_rev_test', 'u_email_1', 'Admin', 6, 'Six')").run();
      },
      'SQL Check Constraints',
      '3.17b Rating 6 rejected by CHECK(rating >= 1 AND rating <= 5)',
      /CHECK constraint failed/
    );

    // 3.18 Duplicate Review per (userId, watchId)
    db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r_valid', 'w_rev_test', 'u_email_1', 'Admin', 5, 'Great')").run();
    assertThrows(
      () => {
        db.prepare("INSERT INTO reviews (id, watchId, userId, userName, rating, comment) VALUES ('r_dup', 'w_rev_test', 'u_email_1', 'Admin', 4, 'Again')").run();
      },
      'SQL Check Constraints',
      '3.18 Duplicate review for same (userId, watchId) rejected by UNIQUE',
      /UNIQUE constraint failed/
    );

    // 3.19 Cart item quantity <= 0
    db.prepare("INSERT INTO carts (id, userId) VALUES ('c_test', 'u_email_1')").run();
    assertThrows(
      () => {
        db.prepare("INSERT INTO cart_items (id, cartId, watchId, quantity) VALUES ('ci_bad', 'c_test', 'w_rev_test', 0)").run();
      },
      'SQL Check Constraints',
      '3.19 Cart item quantity 0 rejected by CHECK(quantity > 0)',
      /CHECK constraint failed/
    );

    assertThrows(
      () => {
        db.prepare("INSERT INTO cart_items (id, cartId, watchId, quantity) VALUES ('ci_bad2', 'c_test', 'w_rev_test', -2)").run();
      },
      'SQL Check Constraints',
      '3.19b Cart item quantity -2 rejected by CHECK(quantity > 0)',
      /CHECK constraint failed/
    );

    // 3.20 Order items quantity <= 0 and negative price
    db.prepare(`
      INSERT INTO orders (id, orderNumber, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT)
      VALUES ('o_chk_ord', 'SAGAT-888001', 'Cust', 'c@s.tm', '+99361', 'Add', 'Ashgabat', '744', 100, 100)
    `).run();

    assertThrows(
      () => {
        db.prepare("INSERT INTO order_items (id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT) VALUES ('oi_zero_qty', 'o_chk_ord', 'w_rev_test', 'Omega', 'Speed', 100, 0, 0)").run();
      },
      'SQL Check Constraints',
      '3.20 Order item quantity 0 rejected by CHECK(quantity > 0)',
      /CHECK constraint failed/
    );

    assertThrows(
      () => {
        db.prepare("INSERT INTO order_items (id, orderId, watchId, brand, model, unitPriceTMT, quantity, subtotalTMT) VALUES ('oi_neg_price', 'o_chk_ord', 'w_rev_test', 'Omega', 'Speed', -50, 1, -50)").run();
      },
      'SQL Check Constraints',
      '3.20b Order item unitPriceTMT -50 rejected by CHECK(unitPriceTMT >= 0)',
      /CHECK constraint failed/
    );

    // 3.21 Order invalid status and negative financials
    assertThrows(
      () => {
        db.prepare(`
          INSERT INTO orders (id, orderNumber, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT, status)
          VALUES ('o_bad_status', 'SAGAT-888002', 'Cust', 'c@s.tm', '+99361', 'Add', 'Ashgabat', '744', 100, 100, 'DISPATCHED')
        `).run();
      },
      'SQL Check Constraints',
      '3.21 Invalid order status "DISPATCHED" rejected by enum CHECK',
      /CHECK constraint failed/
    );

    assertThrows(
      () => {
        db.prepare(`
          INSERT INTO orders (id, orderNumber, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT)
          VALUES ('o_neg_sub', 'SAGAT-888003', 'Cust', 'c@s.tm', '+99361', 'Add', 'Ashgabat', '744', -100, -100)
        `).run();
      },
      'SQL Check Constraints',
      '3.21b Negative order subtotalTMT (-100) rejected by CHECK(subtotalTMT >= 0)',
      /CHECK constraint failed/
    );

    db.close();
  }

  // ==========================================================================
  // CATEGORY 4: Currency Engine & Precision Stress Tests
  // ==========================================================================
  console.log('\n--- CATEGORY 4: Currency Engine & Precision Stress Tests ---');

  // 4.1 formatTMT float precision & rounding
  {
    assert(formatTMT(0.1 + 0.2) === '0.30 TMT', 'Currency Engine', '4.1a 0.1 + 0.2 (0.30000000000000004) formats cleanly to "0.30 TMT"', `Got: ${formatTMT(0.1 + 0.2)}`);
    assert(formatTMT(19.99 * 3) === '59.97 TMT', 'Currency Engine', '4.1b 19.99 * 3 (59.970000000000006) formats cleanly to "59.97 TMT"', `Got: ${formatTMT(19.99 * 3)}`);
    assert(formatTMT(199.99999999999997) === '200 TMT', 'Currency Engine', '4.1c 199.99999999999997 rounds cleanly to "200 TMT"', `Got: ${formatTMT(199.99999999999997)}`);
    assert(formatTMT(100.005, true) === '100.01 TMT', 'Currency Engine', '4.1d Half-cent rounding 100.005 -> "100.01 TMT"', `Got: ${formatTMT(100.005, true)}`);
    assert(formatTMT(100.004, true) === '100.00 TMT', 'Currency Engine', '4.1e Rounding down 100.004 -> "100.00 TMT"', `Got: ${formatTMT(100.004, true)}`);
  }

  // 4.2 Extreme values and edge inputs
  {
    assert(formatTMT(0) === '0 TMT', 'Currency Engine', '4.2a Zero formats to "0 TMT"');
    assert(formatTMT(0, true) === '0.00 TMT', 'Currency Engine', '4.2b Zero with forceDecimals formats to "0.00 TMT"');
    assert(formatTMT(0.01) === '0.01 TMT', 'Currency Engine', '4.2c Minimum positive fractional 0.01 formats to "0.01 TMT"');
    assert(formatTMT(1_000_000_000) === '1,000,000,000 TMT', 'Currency Engine', '4.2d 1 Billion TMT formats with standard commas "1,000,000,000 TMT"');
    assert(formatTMT(-150) === '-150 TMT', 'Currency Engine', '4.2e Negative values format without throwing "-150 TMT"', `Got: ${formatTMT(-150)}`);
    assert(formatTMT(null as any) === '0 TMT', 'Currency Engine', '4.2f null returns "0 TMT"');
    assert(formatTMT(undefined as any) === '0 TMT', 'Currency Engine', '4.2g undefined returns "0 TMT"');
    assert(formatTMT(NaN) === '0 TMT', 'Currency Engine', '4.2h NaN returns "0 TMT"');
  }

  // 4.3 Cart calculation financial integrity
  {
    // Threshold boundaries
    const justBelow = calculateCartTotals([{ priceTMT: 999.99, quantity: 1 }]);
    assert(
      justBelow.subtotalTMT === 999.99 && justBelow.shippingFeeTMT === 50 && justBelow.grandTotalTMT === 1049.99 && !justBelow.freeShippingEligible,
      'Currency Engine',
      '4.3a 999.99 TMT triggers 50 TMT shipping fee and 1049.99 TMT grand total'
    );

    const exactThreshold = calculateCartTotals([{ priceTMT: 1000.00, quantity: 1 }]);
    assert(
      exactThreshold.subtotalTMT === 1000 && exactThreshold.shippingFeeTMT === 0 && exactThreshold.grandTotalTMT === 1000 && exactThreshold.freeShippingEligible,
      'Currency Engine',
      '4.3b Exact 1,000.00 TMT triggers free shipping'
    );

    const justAbove = calculateCartTotals([{ priceTMT: 1000.01, quantity: 1 }]);
    assert(
      justAbove.subtotalTMT === 1000.01 && justAbove.shippingFeeTMT === 0 && justAbove.grandTotalTMT === 1000.01 && justAbove.freeShippingEligible,
      'Currency Engine',
      '4.3c 1000.01 TMT triggers free shipping'
    );

    // Floating precision accumulation over 100 items
    const hundredItems = Array.from({ length: 100 }, () => ({ priceTMT: 19.99, quantity: 1 }));
    const totals100 = calculateCartTotals(hundredItems);
    assert(
      totals100.subtotalTMT === 1999 && totals100.grandTotalTMT === 1999 && totals100.itemCount === 100,
      'Currency Engine',
      '4.3d Accumulation of 100 items at 19.99 TMT rounds cleanly to 1999.00 TMT',
      `Subtotal: ${totals100.subtotalTMT}, GrandTotal: ${totals100.grandTotalTMT}`
    );

    // Decimal quantities protection (e.g. 2.9 should be floored to 2)
    const decimalQty = calculateCartTotals([{ priceTMT: 50, quantity: 2.9 }]);
    assert(
      decimalQty.itemCount === 2 && decimalQty.subtotalTMT === 100,
      'Currency Engine',
      '4.3e Fractional item quantity (2.9) is safely floored to integer (2 items, 100 TMT)',
      `itemCount: ${decimalQty.itemCount}, subtotal: ${decimalQty.subtotalTMT}`
    );

    // Negative quantity protection
    const negQty = calculateCartTotals([
      { priceTMT: 50, quantity: -5 },
      { priceTMT: 100, quantity: 1 },
    ]);
    assert(
      negQty.itemCount === 1 && negQty.subtotalTMT === 100,
      'Currency Engine',
      '4.3f Negative quantity (-5) is clamped to 0 without corrupting totals',
      `itemCount: ${negQty.itemCount}, subtotal: ${negQty.subtotalTMT}`
    );
  }

  // 4.4 Order reference uniqueness & format stress test
  {
    const generated = new Set<string>();
    const count = 10000;
    let formatViolations = 0;

    for (let i = 0; i < count; i++) {
      const ref = generateOrderReference();
      if (!/^SAGAT-\d{6}$/.test(ref)) {
        formatViolations++;
      }
      generated.add(ref);
    }

    assert(
      formatViolations === 0,
      'Currency Engine',
      `4.4a 10,000 generated order references strictly adhere to ^SAGAT-\\d{6}$ pattern`,
      `Violations: ${formatViolations}`
    );

    // Expected distinct out of 10k from 900k pool is ~9945 (due to birthday problem)
    const distinctRatio = generated.size / count;
    assert(
      distinctRatio > 0.95,
      'Currency Engine',
      `4.4b High entropy in order references: ${generated.size}/${count} distinct (${(distinctRatio * 100).toFixed(2)}%)`
    );
    // 4.5 Extreme floating point and zero sign edge cases
    assert(formatTMT(-0) === '-0 TMT' || formatTMT(-0) === '0 TMT', 'Currency Engine', '4.5a -0 does not throw and formats gracefully');
    assert(typeof formatTMT(Infinity) === 'string', 'Currency Engine', '4.5b Infinity does not crash formatTMT');
    assert(typeof formatTMT(-Infinity) === 'string', 'Currency Engine', '4.5c -Infinity does not crash formatTMT');
  }

  // ==========================================================================
  // CATEGORY 5: Integration Findings & Schema Compatibility Probes
  // ==========================================================================
  console.log('\n--- CATEGORY 5: Integration Findings & Schema Compatibility Probes ---');

  {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    initSchema(db);

    insertValidUser(db, 'u_compat_1', 'compat@sagat.tm');

    // 5.1 One cart per user enforcement
    db.prepare("INSERT INTO carts (id, userId) VALUES ('cart_1', 'u_compat_1')").run();
    assertThrows(
      () => {
        db.prepare("INSERT INTO carts (id, userId) VALUES ('cart_2', 'u_compat_1')").run();
      },
      'Integration Findings',
      '5.1 Duplicate cart per user rejected by UNIQUE(userId)',
      /UNIQUE constraint failed/
    );

    // 5.2 User cascade deletes cart and wishlist
    insertValidWatch(db, 'w_compat_1', 'REF-COMPAT-01');
    db.prepare("INSERT INTO wishlist_items (id, userId, watchId) VALUES ('wl_compat', 'u_compat_1', 'w_compat_1')").run();
    db.prepare("INSERT INTO cart_items (id, cartId, watchId, quantity) VALUES ('ci_compat', 'cart_1', 'w_compat_1', 1)").run();

    db.prepare("DELETE FROM users WHERE id = 'u_compat_1'").run();
    const cartAfterUserDel = db.prepare("SELECT * FROM carts WHERE id = 'cart_1'").get();
    const ciAfterUserDel = db.prepare("SELECT * FROM cart_items WHERE id = 'ci_compat'").get();
    const wlAfterUserDel = db.prepare("SELECT * FROM wishlist_items WHERE id = 'wl_compat'").get();

    assert(cartAfterUserDel === undefined, 'Integration Findings', '5.2a Cart cascades on user delete');
    assert(ciAfterUserDel === undefined, 'Integration Findings', '5.2b Cart items cascade on user delete');
    assert(wlAfterUserDel === undefined, 'Integration Findings', '5.2c Wishlist items cascade on user delete');

    // 5.3 Probing Schema enum casing vs TypeScript types & E2E expectations
    // Finding: E2E tests and types.ts expect UPPERCASE 'PENDING' / 'PROCESSING', whereas schema.sql specifies TitleCase 'Pending'
    console.log('  [PROBE] Checking schema.sql order status case constraint:');
    try {
      db.prepare(`
        INSERT INTO orders (id, orderNumber, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT, status)
        VALUES ('o_case_test', 'SAGAT-777001', 'Cust', 'c@s.tm', '+99361', 'Add', 'Ashgabat', '744', 100, 100, 'PENDING')
      `).run();
      assert(true, 'Integration Findings', '5.3a UPPERCASE PENDING accepted by schema');
    } catch (e: any) {
      assert(false, 'Integration Findings', '5.3a UPPERCASE PENDING accepted by schema', `Schema requires TitleCase 'Pending', but types.ts/E2E sends UPPERCASE 'PENDING': ${e.message}`);
    }

    // Finding: E2E tests send paymentMethod 'CASH_ON_DELIVERY' / types.ts defines 'COD'|'CARD', whereas schema.sql specifies 'cash_on_delivery'
    console.log('  [PROBE] Checking schema.sql paymentMethod constraint:');
    try {
      db.prepare(`
        INSERT INTO orders (id, orderNumber, customerName, customerEmail, customerPhone, shippingAddressLine1, shippingCity, shippingPostalCode, subtotalTMT, totalTMT, status, paymentMethod)
        VALUES ('o_pay_test', 'SAGAT-777002', 'Cust', 'c@s.tm', '+99361', 'Add', 'Ashgabat', '744', 100, 100, 'Pending', 'COD')
      `).run();
      assert(true, 'Integration Findings', '5.3b COD paymentMethod accepted by schema');
    } catch (e: any) {
      assert(false, 'Integration Findings', '5.3b COD paymentMethod accepted by schema', `Schema requires 'cash_on_delivery'/'card_on_delivery', but types.ts sends 'COD'/'CARD': ${e.message}`);
    }

    db.close();
  }

  // ==========================================================================
  // SUMMARY & VERDICT
  // ==========================================================================
  console.log('\n================================================================');
  console.log('CHALLENGE HARNESS EXECUTION SUMMARY');
  console.log('================================================================');

  const passedTests = results.filter((r) => r.passed);
  const failedTests = results.filter((r) => !r.passed);

  console.log(`Total Adversarial Probes: ${results.length}`);
  console.log(`Passed: ${passedTests.length}`);
  console.log(`Failed: ${failedTests.length}`);

  if (failedTests.length > 0) {
    console.error('\nFAILED TESTS:');
    for (const f of failedTests) {
      console.error(`- [${f.category}] ${f.name}: ${f.error}`);
    }
    console.log('\nFINAL VERDICT: CHALLENGE_FAILED');
    return false;
  } else {
    console.log('\nAll adversarial conditions were successfully handled and validated!');
    console.log('FINAL VERDICT: APPROVE');
    return true;
  }
}

runAllTests().then((success) => {
  process.exit(success ? 0 : 1);
});
