/**
 * Sagat Horological Platform - Milestone 2 Adversarial Challenge Harness
 * Agent: challenger_m2_1 (critic, specialist)
 * Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\challenger_m2_1
 * 
 * Empirically stress-tests the 4 core Milestone 2 requirements:
 * 1. Race conditions during checkout: concurrent checkout requests against a watch with stockCount = 1.
 *    Verifies that exactly one succeeds and the other receives HTTP 409 Conflict without overselling.
 * 2. RBAC security violations: unauthenticated requests and non-admin customer requests against /api/admin/*
 *    endpoints must strictly return 401 and 403 respectively.
 * 3. Order cancellation: cancelling an order must restore the watch inventory count atomically.
 * 4. Duplicate review prevention: submitting a second review for the same (userId, watchId) must be rejected.
 */

import request from 'supertest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { DatabaseSync } from 'node:sqlite';

import { app } from '../../../src/server/app';
import {
  getDb,
  setDb,
  createTestDb,
  initDatabase,
  initSchema,
  runTransaction,
} from '../../../src/server/db/connection';
import { seedDatabase } from '../../../src/server/db/seed';
import { JWT_SECRET } from '../../../src/server/middleware/auth';

interface ProbeResult {
  suite: string;
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  details?: string;
  durationMs: number;
}

const probeResults: ProbeResult[] = [];

function recordProbe(
  suite: string,
  name: string,
  passed: boolean,
  expected: string,
  actual: string,
  details?: string,
  durationMs: number = 0
) {
  probeResults.push({
    suite,
    name,
    passed,
    expected,
    actual,
    details,
    durationMs,
  });

  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${icon} [${suite}] ${name}`);
  if (!passed) {
    console.error(`   Expected: ${expected}`);
    console.error(`   Actual:   ${actual}`);
    if (details) console.error(`   Details:  ${details}`);
  }
}

// Helper to insert a dedicated test watch with controlled stock
function insertTestWatch(
  db: DatabaseSync,
  options: {
    id: string;
    ref: string;
    stockCount: number;
    priceTMT?: number;
    modelName?: string;
  }
): void {
  const { id, ref, stockCount, priceTMT = 15000, modelName = 'Challenge Chrono' } = options;
  db.prepare(`
    INSERT INTO watches (
      id, brand, modelName, referenceNumber, category, gender, movement, caliber,
      powerReserve, caseMaterial, caseDiameter, caseThickness, lugWidth,
      waterResistanceATM, waterResistanceMeters, dialColor, crystalType, caseback,
      bezelType, strapMaterial, strapColor, claspType, functions, warrantyYears,
      countryOfOrigin, priceTMT, stockCount, descriptionEn, descriptionTk,
      descriptionRu, thumbnailUrl, imageUrls, averageRating, reviewCount
    ) VALUES (
      ?, 'Sagat Challenge', ?, ?, 'LUXURY', 'MEN', 'AUTOMATIC', 'CH-99',
      '48h', 'Titanium', 42.0, 12.0, 22.0,
      10, 100, 'Black', 'SAPPHIRE', 'Exhibition',
      'Ceramic', 'TITANIUM', 'Silver', 'Deployant', '["Chronograph"]', 3,
      'Switzerland', ?, ?, 'Adversarial test watch', 'Synag sagady',
      'Тестовые часы', 'https://images.unsplash.com/test.jpg', '[]', 0.0, 0
    )
  `).run(id, modelName, ref, priceTMT, stockCount);
}

// Helper to create an extra customer user
function createExtraCustomer(
  db: DatabaseSync,
  id: string,
  email: string,
  fullName: string
): string {
  // Insert directly with standard dummy hash
  db.prepare(`
    INSERT INTO users (id, email, passwordHash, fullName, role, phone)
    VALUES (?, ?, 'dummy_hash', ?, 'CUSTOMER', '+99365998877')
  `).run(id, email.toLowerCase(), fullName);

  return jwt.sign(
    { id, email: email.toLowerCase(), role: 'CUSTOMER', fullName },
    JWT_SECRET,
    { expiresIn: '1d' }
  );
}

async function runChallengeHarness() {
  console.log('='.repeat(80));
  console.log('🚀 SAGAT ADVERSARIAL CHALLENGE HARNESS — MILESTONE 2 REST API');
  console.log('='.repeat(80));
  const overallStartTime = Date.now();

  // ---------------------------------------------------------------------------
  // 0. Setup isolated test database & credentials
  // ---------------------------------------------------------------------------
  console.log('\n--- Setting up isolated in-memory test database ---');
  const testDb = createTestDb();
  setDb(testDb);
  seedDatabase(testDb);

  // Authenticate Admin
  const adminLoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@sagat.tm', password: 'Admin123!' });

  if (adminLoginRes.status !== 200 || !adminLoginRes.body.token) {
    throw new Error(`Failed to login as admin: ${JSON.stringify(adminLoginRes.body)}`);
  }
  const adminToken = adminLoginRes.body.token;

  // Authenticate Customer 1
  const customer1LoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'customer@sagat.tm', password: 'Customer123!' });

  if (customer1LoginRes.status !== 200 || !customer1LoginRes.body.token) {
    throw new Error(`Failed to login as customer: ${JSON.stringify(customer1LoginRes.body)}`);
  }
  const customer1Token = customer1LoginRes.body.token;
  const customer1Id = customer1LoginRes.body.user.id;

  // Create & authenticate Customer 2
  const customer2Id = 'user_challenger_cust2';
  const customer2Token = createExtraCustomer(
    testDb,
    customer2Id,
    'cust2_adversarial@sagat.tm',
    'Customer Two'
  );

  console.log('✔ Admin & Customer tokens issued.');

  // ===========================================================================
  // SUITE 1: Race conditions during checkout
  // ===========================================================================
  console.log('\n' + '='.repeat(80));
  console.log('SUITE 1: Race Conditions During Checkout');
  console.log('='.repeat(80));

  // Probe 1.1: Concurrent checkout requests against stockCount = 1 (2 simultaneous requests)
  {
    const t0 = Date.now();
    const watchId = 'wtch_race_1';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-RACE-001', stockCount: 1 });

    const orderPayload = {
      shippingAddress: {
        fullName: 'Race Tester 1',
        phone: '+99365111111',
        addressLine: 'Bitaraplyk 10',
        city: 'Ashgabat',
        postalCode: '744000',
      },
      items: [{ watchId, quantity: 1 }],
      paymentMethod: 'CASH_ON_DELIVERY',
    };

    // Fire 2 concurrent checkout requests simultaneously
    const [resA, resB] = await Promise.all([
      request(app).post('/api/checkout').set('Authorization', `Bearer ${customer1Token}`).send(orderPayload),
      request(app).post('/api/checkout').set('Authorization', `Bearer ${customer2Token}`).send(orderPayload),
    ]);

    const statuses = [resA.status, resB.status].sort();
    const oneCreatedOneConflict = statuses[0] === 201 && statuses[1] === 409;

    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const finalStockZero = watchRow && watchRow.stockCount === 0;

    const ordersCountRow: any = testDb
      .prepare('SELECT COUNT(*) as cnt FROM order_items WHERE watchId = ?')
      .get(watchId);
    const exactlyOneOrderPlaced = ordersCountRow && ordersCountRow.cnt === 1;

    const passed = oneCreatedOneConflict && finalStockZero && exactlyOneOrderPlaced;

    recordProbe(
      'Checkout Race',
      'Dual concurrent checkout with stockCount = 1 yields exactly one 201 and one 409 without oversell',
      passed,
      'Statuses [201, 409], final stockCount = 0, exactly 1 order row',
      `Statuses [${statuses.join(', ')}], final stockCount = ${watchRow?.stockCount}, order items = ${ordersCountRow?.cnt}`,
      `resA: ${resA.status} (${resA.body?.error || 'OK'}), resB: ${resB.status} (${resB.body?.error || 'OK'})`,
      Date.now() - t0
    );
  }

  // Probe 1.2: High-concurrency checkout race: 10 concurrent requests competing for stockCount = 1
  {
    const t0 = Date.now();
    const watchId = 'wtch_race_10_stock_1';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-RACE-010', stockCount: 1 });

    const requests = Array.from({ length: 10 }, (_, i) =>
      request(app)
        .post('/api/checkout')
        .set('Authorization', `Bearer ${i % 2 === 0 ? customer1Token : customer2Token}`)
        .send({
          shippingAddress: {
            fullName: `Competitor ${i}`,
            phone: `+9936500000${i}`,
            addressLine: `Street ${i}`,
            city: 'Ashgabat',
          },
          items: [{ watchId, quantity: 1 }],
        })
    );

    const responses = await Promise.all(requests);
    const statusCounts: Record<number, number> = {};
    for (const r of responses) {
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    }

    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const ordersCountRow: any = testDb
      .prepare('SELECT COUNT(*) as cnt FROM order_items WHERE watchId = ?')
      .get(watchId);

    const exactlyOne201 = statusCounts[201] === 1;
    const exactlyNine409 = statusCounts[409] === 9;
    const noOversell = watchRow && watchRow.stockCount === 0;
    const oneOrderTotal = ordersCountRow && ordersCountRow.cnt === 1;

    const passed = exactlyOne201 && exactlyNine409 && noOversell && oneOrderTotal;

    recordProbe(
      'Checkout Race',
      '10 concurrent checkouts for single-unit watch: exactly 1x 201, 9x 409, final stock = 0',
      passed,
      '1x 201, 9x 409, stock = 0, orders = 1',
      `201 count: ${statusCounts[201] || 0}, 409 count: ${statusCounts[409] || 0}, final stock: ${watchRow?.stockCount}, orders: ${ordersCountRow?.cnt}`,
      `Response statuses: ${responses.map((r) => r.status).join(', ')}`,
      Date.now() - t0
    );
  }

  // Probe 1.3: Concurrency checkout race: 10 concurrent requests competing for stockCount = 3
  {
    const t0 = Date.now();
    const watchId = 'wtch_race_10_stock_3';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-RACE-013', stockCount: 3 });

    const requests = Array.from({ length: 10 }, (_, i) =>
      request(app)
        .post('/api/checkout')
        .set('Authorization', `Bearer ${i % 2 === 0 ? customer1Token : customer2Token}`)
        .send({
          shippingAddress: {
            fullName: `Competitor ${i}`,
            phone: `+9936500000${i}`,
            addressLine: `Street ${i}`,
            city: 'Ashgabat',
          },
          items: [{ watchId, quantity: 1 }],
        })
    );

    const responses = await Promise.all(requests);
    const statusCounts: Record<number, number> = {};
    for (const r of responses) {
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    }

    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const ordersCountRow: any = testDb
      .prepare('SELECT COUNT(*) as cnt FROM order_items WHERE watchId = ?')
      .get(watchId);

    const exactlyThree201 = statusCounts[201] === 3;
    const exactlySeven409 = statusCounts[409] === 7;
    const zeroStock = watchRow && watchRow.stockCount === 0;
    const threeOrders = ordersCountRow && ordersCountRow.cnt === 3;

    const passed = exactlyThree201 && exactlySeven409 && zeroStock && threeOrders;

    recordProbe(
      'Checkout Race',
      '10 concurrent checkouts for stockCount = 3: exactly 3x 201, 7x 409, final stock = 0',
      passed,
      '3x 201, 7x 409, stock = 0, orders = 3',
      `201 count: ${statusCounts[201] || 0}, 409 count: ${statusCounts[409] || 0}, final stock: ${watchRow?.stockCount}, orders: ${ordersCountRow?.cnt}`,
      `Response breakdown: ${JSON.stringify(statusCounts)}`,
      Date.now() - t0
    );
  }

  // Probe 1.4: Multi-item atomic rollback on partial stock exhaustion
  {
    const t0 = Date.now();
    const watchA = 'wtch_atomic_a';
    const watchB = 'wtch_atomic_b';
    insertTestWatch(testDb, { id: watchA, ref: 'REF-ATOM-A', stockCount: 5 });
    insertTestWatch(testDb, { id: watchB, ref: 'REF-ATOM-B', stockCount: 0 }); // out of stock

    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: {
          fullName: 'Atomic Tester',
          phone: '+99365223344',
          addressLine: 'Archabil Ave 1',
          city: 'Ashgabat',
        },
        items: [
          { watchId: watchA, quantity: 1 },
          { watchId: watchB, quantity: 1 },
        ],
      });

    const is409 = res.status === 409;
    const watchARow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchA);
    const watchARollback = watchARow && watchARow.stockCount === 5;

    const passed = is409 && watchARollback;

    recordProbe(
      'Checkout Race',
      'Multi-item checkout rolls back atomically if any item has insufficient stock',
      passed,
      'HTTP 409 Conflict, Watch A stock remains intact at 5',
      `Status: ${res.status}, Watch A stock: ${watchARow?.stockCount}`,
      `Response: ${JSON.stringify(res.body)}`,
      Date.now() - t0
    );
  }

  // Probe 1.5: Checkout requesting quantity exceeding current stock
  {
    const t0 = Date.now();
    const watchId = 'wtch_excess_qty';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-EXCESS', stockCount: 2 });

    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Excess Buyer', phone: '+99365111111', city: 'Ashgabat', addressLine: 'Main St' },
        items: [{ watchId, quantity: 5 }],
      });

    const is409 = res.status === 409;
    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const stockIntact = watchRow && watchRow.stockCount === 2;

    const passed = is409 && stockIntact;

    recordProbe(
      'Checkout Race',
      'Ordering quantity > available stock strictly returns 409 without decrementing stock',
      passed,
      'HTTP 409 Conflict, stock remains 2',
      `Status: ${res.status}, stock: ${watchRow?.stockCount}`,
      `Error body: ${JSON.stringify(res.body)}`,
      Date.now() - t0
    );
  }

  // Probe 1.6: Checkout validation: missing shipping address returns 400
  {
    const t0 = Date.now();
    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        items: [{ watchId: 'wtch_01', quantity: 1 }],
      });

    const passed = res.status === 400;
    recordProbe(
      'Checkout Validation',
      'Checkout without shippingAddress returns HTTP 400 ValidationError',
      passed,
      'HTTP 400',
      `HTTP ${res.status}`,
      `Response body: ${JSON.stringify(res.body)}`,
      Date.now() - t0
    );
  }

  // Probe 1.7: Multi-connection physical SQLite lock concurrency stress
  {
    const t0 = Date.now();
    const tempDbPath = path.resolve(process.cwd(), 'data', `challenge_race_${Date.now()}.db`);
    try {
      const conn1 = initDatabase({ path: tempDbPath });
      initSchema(conn1);

      insertTestWatch(conn1, { id: 'wtch_file_conn', ref: 'REF-CONN-LOCK', stockCount: 1 });

      const conn2 = initDatabase({ path: tempDbPath });

      // Run two immediate transactions concurrently from separate connections
      let conn1Success = false;
      let conn2Success = false;
      let conn2Conflict = false;

      // Conn 1 enters immediate transaction and decrements
      runTransaction(() => {
        const update1 = conn1
          .prepare('UPDATE watches SET stockCount = stockCount - 1 WHERE id = ? AND stockCount >= 1')
          .run('wtch_file_conn');
        if (update1.changes === 1) conn1Success = true;
      }, conn1);

      // Conn 2 attempts immediate transaction after conn 1 decremented
      try {
        runTransaction(() => {
          const update2 = conn2
            .prepare('UPDATE watches SET stockCount = stockCount - 1 WHERE id = ? AND stockCount >= 1')
            .run('wtch_file_conn');
          if (update2.changes === 1) {
            conn2Success = true;
          } else {
            conn2Conflict = true;
          }
        }, conn2);
      } catch {
        conn2Conflict = true;
      }

      const finalRow: any = conn1.prepare('SELECT stockCount FROM watches WHERE id = ?').get('wtch_file_conn');
      const passed = conn1Success && !conn2Success && conn2Conflict && finalRow.stockCount === 0;

      conn1.close();
      conn2.close();

      recordProbe(
        'Checkout Race',
        'Physical dual-connection SQLite WAL lock ensures exactly 1 decrement and 1 conflict',
        passed,
        'Conn 1 success, Conn 2 conflict, final stock = 0',
        `Conn1: ${conn1Success}, Conn2: ${conn2Success}, Conn2Conflict: ${conn2Conflict}, stock: ${finalRow?.stockCount}`,
        undefined,
        Date.now() - t0
      );
    } finally {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
      if (fs.existsSync(`${tempDbPath}-wal`)) fs.unlinkSync(`${tempDbPath}-wal`);
      if (fs.existsSync(`${tempDbPath}-shm`)) fs.unlinkSync(`${tempDbPath}-shm`);
    }
  }

  // ===========================================================================
  // SUITE 2: RBAC Security Violations on /api/admin/*
  // ===========================================================================
  console.log('\n' + '='.repeat(80));
  console.log('SUITE 2: RBAC Security Violations on /api/admin/*');
  console.log('='.repeat(80));

  interface AdminEndpointSpec {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    payload?: any;
    description: string;
  }

  const adminEndpoints: AdminEndpointSpec[] = [
    { method: 'GET', path: '/api/admin/watches', description: 'List catalog watches' },
    {
      method: 'POST',
      path: '/api/admin/watches',
      payload: { brand: 'Test', modelName: 'Watch', caseDiameter: 40, priceTMT: 500, stockCount: 1 },
      description: 'Create watch',
    },
    {
      method: 'PUT',
      path: '/api/admin/watches/wtch_01',
      payload: { priceTMT: 9999 },
      description: 'Update watch specs & price',
    },
    {
      method: 'PATCH',
      path: '/api/admin/watches/wtch_01/inventory',
      payload: { stockCount: 10 },
      description: 'Update watch stock inventory',
    },
    { method: 'DELETE', path: '/api/admin/watches/wtch_rbac_del', description: 'Delete watch' },
    { method: 'GET', path: '/api/admin/orders', description: 'List customer orders' },
    { method: 'GET', path: '/api/admin/orders/some_order_id', description: 'Get order details' },
    {
      method: 'PATCH',
      path: '/api/admin/orders/some_order_id/status',
      payload: { status: 'PROCESSING' },
      description: 'Update order status',
    },
    {
      method: 'PATCH',
      path: '/api/admin/orders/some_order_id',
      payload: { status: 'SHIPPED' },
      description: 'Update order status alias',
    },
    { method: 'GET', path: '/api/admin/reviews', description: 'List customer reviews' },
    { method: 'DELETE', path: '/api/admin/reviews/some_review_id', description: 'Delete customer review' },
    { method: 'GET', path: '/api/admin/analytics', description: 'Get store analytics summary' },
    { method: 'GET', path: '/api/admin/analytics/summary', description: 'Get store analytics alias' },
  ];

  for (const ep of adminEndpoints) {
    const t0 = Date.now();

    // 1. Unauthenticated request (no auth header) -> STRICT 401
    let unauthReq = request(app)[ep.method.toLowerCase() as 'get'](ep.path);
    if (ep.payload) unauthReq = unauthReq.send(ep.payload);
    const unauthRes = await unauthReq;
    const unauthPassed = unauthRes.status === 401;

    recordProbe(
      'RBAC Security',
      `Unauthenticated ${ep.method} ${ep.path} strictly returns 401 Unauthorized`,
      unauthPassed,
      'HTTP 401',
      `HTTP ${unauthRes.status}`,
      `Response: ${JSON.stringify(unauthRes.body)}`,
      Date.now() - t0
    );

    // 2. Malformed token -> STRICT 401
    const t1 = Date.now();
    let badTokenReq = request(app)
      [ep.method.toLowerCase() as 'get'](ep.path)
      .set('Authorization', 'Bearer invalid.jwt.token.here');
    if (ep.payload) badTokenReq = badTokenReq.send(ep.payload);
    const badTokenRes = await badTokenReq;
    const badTokenPassed = badTokenRes.status === 401;

    recordProbe(
      'RBAC Security',
      `Malformed Bearer token on ${ep.method} ${ep.path} strictly returns 401 Unauthorized`,
      badTokenPassed,
      'HTTP 401',
      `HTTP ${badTokenRes.status}`,
      `Response: ${JSON.stringify(badTokenRes.body)}`,
      Date.now() - t1
    );

    // 3. Non-admin Customer authenticated -> STRICT 403
    const t2 = Date.now();
    let custReq = request(app)
      [ep.method.toLowerCase() as 'get'](ep.path)
      .set('Authorization', `Bearer ${customer1Token}`);
    if (ep.payload) custReq = custReq.send(ep.payload);
    const custRes = await custReq;
    const custPassed = custRes.status === 403;

    recordProbe(
      'RBAC Security',
      `Customer token on ${ep.method} ${ep.path} strictly returns 403 Forbidden`,
      custPassed,
      'HTTP 403',
      `HTTP ${custRes.status}`,
      `Response: ${JSON.stringify(custRes.body)}`,
      Date.now() - t2
    );

    // 4. Admin authenticated -> Allowed (200, 201, 400, or 404, but strictly NOT 401 or 403)
    const t3 = Date.now();
    let adminReq = request(app)
      [ep.method.toLowerCase() as 'get'](ep.path)
      .set('Authorization', `Bearer ${adminToken}`);
    if (ep.payload) adminReq = adminReq.send(ep.payload);
    const adminRes = await adminReq;
    const adminPassed = adminRes.status !== 401 && adminRes.status !== 403;

    recordProbe(
      'RBAC Security',
      `Admin token on ${ep.method} ${ep.path} is authorized (status !== 401 && !== 403)`,
      adminPassed,
      'Non-401/403 (Authorized)',
      `HTTP ${adminRes.status}`,
      undefined,
      Date.now() - t3
    );
  }

  // Probe 2.14: Forged token attack: JWT with role='ADMIN' signed with an illegitimate secret
  {
    const t0 = Date.now();
    const forgedToken = jwt.sign(
      { id: 'hacker_1', email: 'hacker@evil.tm', role: 'ADMIN' },
      'wrong-secret-key-12345'
    );

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${forgedToken}`);

    const passed = res.status === 401;
    recordProbe(
      'RBAC Security',
      'Forged JWT with role=ADMIN signed with rogue key strictly returns 401 Unauthorized',
      passed,
      'HTTP 401',
      `HTTP ${res.status}`,
      `Response: ${JSON.stringify(res.body)}`,
      Date.now() - t0
    );
  }

  // ===========================================================================
  // SUITE 3: Order Cancellation & Inventory Restoration
  // ===========================================================================
  console.log('\n' + '='.repeat(80));
  console.log('SUITE 3: Order Cancellation & Inventory Restoration');
  console.log('='.repeat(80));

  // Probe 3.1: Single-item order cancellation by owner restores inventory atomically (via POST /api/orders)
  {
    const t0 = Date.now();
    const watchId = 'wtch_cancel_single';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CANCEL-001', stockCount: 10 });

    // Place order for 2 units via POST /api/orders
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [{ watchId, quantity: 2 }],
      });

    const orderId = orderRes.body.id;
    const postOrderRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const postOrderStockCorrect = postOrderRow && postOrderRow.stockCount === 8;

    // Customer cancels order
    const cancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);

    const cancelStatus200 = cancelRes.status === 200;
    const orderStatusCancelled = cancelRes.body.status === 'CANCELLED';

    const restoredRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const stockRestored = restoredRow && restoredRow.stockCount === 10;

    const passed = orderRes.status === 201 && postOrderStockCorrect && cancelStatus200 && orderStatusCancelled && stockRestored;

    recordProbe(
      'Order Cancellation',
      'Customer cancels order placed via /api/orders: status transitions to CANCELLED and stock restored (+2) to 10',
      passed,
      'Order 201, post-order stock=8, cancel 200, status CANCELLED, restored stock=10',
      `Order status: ${orderRes.status}, post-stock: ${postOrderRow?.stockCount}, cancel status: ${cancelRes.status}, final stock: ${restoredRow?.stockCount}`,
      `Cancel body: ${JSON.stringify(cancelRes.body)}`,
      Date.now() - t0
    );
  }

  // Probe 3.2: Multi-item order cancellation restores all items atomically (via POST /api/orders)
  {
    const t0 = Date.now();
    const watchA = 'wtch_cancel_multi_a';
    const watchB = 'wtch_cancel_multi_b';
    insertTestWatch(testDb, { id: watchA, ref: 'REF-CANCEL-MA', stockCount: 10 });
    insertTestWatch(testDb, { id: watchB, ref: 'REF-CANCEL-MB', stockCount: 10 });

    // Place order: Watch A qty 2, Watch B qty 3 via POST /api/orders
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [
          { watchId: watchA, quantity: 2 },
          { watchId: watchB, quantity: 3 },
        ],
      });

    const orderId = orderRes.body.id;
    const postA: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchA);
    const postB: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchB);

    const postCorrect = postA?.stockCount === 8 && postB?.stockCount === 7;

    // Cancel order
    const cancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);

    const restoredA: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchA);
    const restoredB: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchB);

    const stocksRestored = restoredA?.stockCount === 10 && restoredB?.stockCount === 10;
    const passed = cancelRes.status === 200 && postCorrect && stocksRestored;

    recordProbe(
      'Order Cancellation',
      'Multi-item order cancellation restores stock for all constituent watches atomically',
      passed,
      'Watch A restored to 10 (+2), Watch B restored to 10 (+3)',
      `Post-order: A=${postA?.stockCount}, B=${postB?.stockCount}; Restored: A=${restoredA?.stockCount}, B=${restoredB?.stockCount}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 3.3: Admin order cancellation via /api/admin/orders/:id/status restores inventory
  {
    const t0 = Date.now();
    const watchId = 'wtch_cancel_admin';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CANCEL-ADM', stockCount: 6 });

    // Place order for 2 units
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        shippingAddress: { fullName: 'Customer Two', phone: '+99365998877', city: 'Ashgabat', addressLine: 'St 2' },
        items: [{ watchId, quantity: 2 }],
      });

    const orderId = orderRes.body.id;
    const postOrderRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);

    // Admin updates status to CANCELLED
    const adminCancelRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });

    const restoredRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const passed =
      adminCancelRes.status === 200 &&
      postOrderRow?.stockCount === 4 &&
      restoredRow?.stockCount === 6 &&
      adminCancelRes.body.inventoryRestored === true;

    recordProbe(
      'Order Cancellation',
      'Admin status update to CANCELLED restores watch stock count atomically',
      passed,
      'Status 200, stock decremented to 4 then restored to 6, inventoryRestored=true',
      `Status: ${adminCancelRes.status}, post-stock: ${postOrderRow?.stockCount}, final-stock: ${restoredRow?.stockCount}, inventoryRestored: ${adminCancelRes.body.inventoryRestored}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 3.4: Cancellation idempotency: second cancellation call does NOT double-restore stock
  {
    const t0 = Date.now();
    const watchId = 'wtch_cancel_idempotent';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CANCEL-IDEM', stockCount: 5 });

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [{ watchId, quantity: 1 }],
      });
    const orderId = orderRes.body.id;

    // First cancel
    await request(app).patch(`/api/orders/${orderId}/cancel`).set('Authorization', `Bearer ${customer1Token}`);
    const stockAfterFirstCancel: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);

    // Second cancel attempt via customer endpoint
    const secondCancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);

    // Third cancel attempt via admin endpoint
    const thirdCancelRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });

    const finalStock: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const passed =
      stockAfterFirstCancel.stockCount === 5 &&
      finalStock.stockCount === 5 &&
      secondCancelRes.status === 200 &&
      thirdCancelRes.status === 200;

    recordProbe(
      'Order Cancellation',
      'Repeated cancellations (customer or admin) are idempotent and do not double-restore stock',
      passed,
      'Stock remains exactly 5 after repeated cancellations',
      `First cancel stock: ${stockAfterFirstCancel?.stockCount}, final stock after 3 cancel calls: ${finalStock?.stockCount}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 3.5: Cannot cancel SHIPPED or DELIVERED orders
  {
    const t0 = Date.now();
    const watchId = 'wtch_cancel_shipped';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CANCEL-SHIP', stockCount: 10 });

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [{ watchId, quantity: 2 }],
      });
    const orderId = orderRes.body.id;

    // Admin marks order as SHIPPED
    await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SHIPPED' });

    // Customer attempts to cancel SHIPPED order
    const cancelShippedRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);

    const shippedStock: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    const shippedOrderRow: any = testDb.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);

    const passed =
      cancelShippedRes.status === 400 &&
      cancelShippedRes.body.error === 'InvalidTransition' &&
      shippedOrderRow.status === 'SHIPPED' &&
      shippedStock.stockCount === 8;

    recordProbe(
      'Order Cancellation',
      'Cancelling a SHIPPED order strictly returns HTTP 400 InvalidTransition with stock untouched',
      passed,
      'HTTP 400 InvalidTransition, order status=SHIPPED, stock=8',
      `Cancel status: ${cancelShippedRes.status}, order status: ${shippedOrderRow?.status}, stock: ${shippedStock?.stockCount}`,
      `Error body: ${JSON.stringify(cancelShippedRes.body)}`,
      Date.now() - t0
    );
  }

  // Probe 3.6: Customer B cannot cancel Customer A's order (403 Forbidden)
  {
    const t0 = Date.now();
    const watchId = 'wtch_cancel_auth';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CANCEL-RBAC', stockCount: 10 });

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [{ watchId, quantity: 2 }],
      });
    const orderId = orderRes.body.id;

    // Customer 2 attempts to cancel Customer 1's order
    const crossCancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer2Token}`);

    // Unauthenticated attempt
    const unauthCancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`);

    const orderRow: any = testDb.prepare('SELECT status FROM orders WHERE id = ?').get(orderId);
    const stockRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);

    const passed =
      crossCancelRes.status === 403 &&
      unauthCancelRes.status === 401 &&
      orderRow.status === 'PENDING' &&
      stockRow.stockCount === 8;

    recordProbe(
      'Order Cancellation',
      'Unauthorized / cross-customer order cancellation strictly rejected with 401 / 403',
      passed,
      'Cross: 403, Unauth: 401, status remains PENDING, stock remains 8',
      `Cross status: ${crossCancelRes.status}, Unauth status: ${unauthCancelRes.status}, order status: ${orderRow?.status}, stock: ${stockRow?.stockCount}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 3.7: ADVERSARIAL DISCOVERY: POST /api/checkout and /checkout route mounts drop req.user
  {
    const t0 = Date.now();
    const watchId = 'wtch_checkout_bug';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-CHK-BUG', stockCount: 5 });

    // Place order via POST /api/checkout with valid Customer Bearer token
    const checkoutRes = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: { fullName: 'Customer One', phone: '+99365111111', city: 'Ashgabat', addressLine: 'St 1' },
        items: [{ watchId, quantity: 1 }],
      });

    const orderId = checkoutRes.body.id;
    const dbOrder: any = testDb.prepare('SELECT userId FROM orders WHERE id = ?').get(orderId);

    // Try to cancel the order placed via /api/checkout as customer1
    const cancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);

    // Check customer's order history
    const historyRes = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${customer1Token}`);

    const historyContainsOrder = Array.isArray(historyRes.body) && historyRes.body.some((o: any) => o.id === orderId);

    // Expected for a production bug-free system: dbOrder.userId === customer1Id, cancelRes.status === 200, historyContainsOrder === true
    // Actual bug observed: dbOrder.userId is NULL because app.post('/api/checkout', handleOrderCheckout) omitted optionalAuth middleware!
    const bugFree = dbOrder?.userId === customer1Id && cancelRes.status === 200 && historyContainsOrder;

    recordProbe(
      'Order Cancellation',
      'POST /api/checkout preserves customer userId, enables customer cancellation, and links to order history',
      bugFree,
      `userId === '${customer1Id}', cancel status 200, order present in /my-orders`,
      `userId in DB: ${dbOrder?.userId ?? 'NULL'}, cancel status: ${cancelRes.status} (${cancelRes.body?.error}), in /my-orders: ${historyContainsOrder}`,
      `VULNERABILITY: app.post('/api/checkout') in src/server/app.ts lacks optionalAuth middleware, causing authenticated checkouts to lose user ownership`,
      Date.now() - t0
    );
  }

  // ===========================================================================
  // SUITE 4: Duplicate Review Prevention & Rating Calculation
  // ===========================================================================
  console.log('\n' + '='.repeat(80));
  console.log('SUITE 4: Duplicate Review Prevention & Rating Calculation');
  console.log('='.repeat(80));

  // Probe 4.1: Submitting initial review succeeds and updates watch rating
  {
    const t0 = Date.now();
    const watchId = 'wtch_rev_single';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-REV-001', stockCount: 5 });

    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        watchId,
        rating: 4,
        title: 'Great watch',
        comment: 'High accuracy and great finishing',
      });

    const watchRow: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);
    const passed = res.status === 201 && watchRow.averageRating === 4.0 && watchRow.reviewCount === 1;

    recordProbe(
      'Review Integrity',
      'First review submission succeeds (201) and sets averageRating = 4.0, reviewCount = 1',
      passed,
      'HTTP 201, avgRating=4.0, count=1',
      `HTTP ${res.status}, avgRating=${watchRow?.averageRating}, count=${watchRow?.reviewCount}`,
      `Response: ${JSON.stringify(res.body)}`,
      Date.now() - t0
    );
  }

  // Probe 4.2: Submitting a second review for the same (userId, watchId) is strictly rejected (409)
  {
    const t0 = Date.now();
    const watchId = 'wtch_rev_single';

    const dupRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        watchId,
        rating: 5,
        title: 'Second review attempt',
        comment: 'Trying to review again',
      });

    const watchRow: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);
    const totalReviewsRow: any = testDb
      .prepare('SELECT COUNT(*) as cnt FROM reviews WHERE watchId = ? AND userId = ?')
      .get(watchId, customer1Id);

    const passed =
      dupRes.status === 409 &&
      dupRes.body.error === 'Conflict' &&
      watchRow.averageRating === 4.0 &&
      watchRow.reviewCount === 1 &&
      totalReviewsRow.cnt === 1;

    recordProbe(
      'Review Integrity',
      'Submitting second review for same (userId, watchId) strictly returns HTTP 409 Conflict',
      passed,
      'HTTP 409 Conflict, DB review count for user remains 1, watch avgRating remains 4.0',
      `HTTP ${dupRes.status} (${dupRes.body.error}), DB review count: ${totalReviewsRow?.cnt}, avgRating: ${watchRow?.averageRating}`,
      `Error body: ${JSON.stringify(dupRes.body)}`,
      Date.now() - t0
    );
  }

  // Probe 4.3: Concurrent review submission race: two identical review requests submitted simultaneously
  {
    const t0 = Date.now();
    const watchId = 'wtch_rev_race';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-REV-RACE', stockCount: 5 });

    const reviewPayload = {
      watchId,
      rating: 5,
      title: 'Race Review',
      comment: 'Testing concurrent submissions',
    };

    // Customer 1 fires 2 identical review requests simultaneously
    const [resA, resB] = await Promise.all([
      request(app).post('/api/reviews').set('Authorization', `Bearer ${customer1Token}`).send(reviewPayload),
      request(app).post('/api/reviews').set('Authorization', `Bearer ${customer1Token}`).send(reviewPayload),
    ]);

    const statuses = [resA.status, resB.status].sort();
    const one201one409 = statuses[0] === 201 && statuses[1] === 409;

    const totalReviewsRow: any = testDb
      .prepare('SELECT COUNT(*) as cnt FROM reviews WHERE watchId = ? AND userId = ?')
      .get(watchId, customer1Id);
    const watchRow: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);

    const passed =
      one201one409 &&
      totalReviewsRow.cnt === 1 &&
      watchRow.reviewCount === 1 &&
      watchRow.averageRating === 5.0;

    recordProbe(
      'Review Integrity',
      'Simultaneous concurrent review requests by same user: exactly 1x 201 and 1x 409',
      passed,
      'Statuses [201, 409], exactly 1 DB review row inserted, reviewCount=1',
      `Statuses [${statuses.join(', ')}], DB review count: ${totalReviewsRow?.cnt}, watch reviewCount: ${watchRow?.reviewCount}`,
      `resA: ${resA.status}, resB: ${resB.status}`,
      Date.now() - t0
    );
  }

  // Probe 4.4: Different customer reviewing the same watch updates average rating dynamically
  {
    const t0 = Date.now();
    const watchId = 'wtch_rev_single'; // already has rating 4.0 from customer 1

    const res2 = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        watchId,
        rating: 5,
        title: 'Review from Cust 2',
        comment: 'Also loved it',
      });

    const watchRow: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);
    // (4 + 5) / 2 = 4.5
    const passed = res2.status === 201 && watchRow.averageRating === 4.5 && watchRow.reviewCount === 2;

    recordProbe(
      'Review Integrity',
      'Different customer reviews same watch: allowed (201) and recomputes avgRating to 4.5',
      passed,
      'HTTP 201, avgRating=4.5, reviewCount=2',
      `HTTP ${res2.status}, avgRating=${watchRow?.averageRating}, reviewCount=${watchRow?.reviewCount}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 4.5: Same customer can review a DIFFERENT watch without collision
  {
    const t0 = Date.now();
    const watchDiff = 'wtch_rev_diff';
    insertTestWatch(testDb, { id: watchDiff, ref: 'REF-REV-DIFF', stockCount: 5 });

    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        watchId: watchDiff,
        rating: 3,
        comment: 'Review for a different watch',
      });

    const passed = res.status === 201;
    recordProbe(
      'Review Integrity',
      'Same customer reviewing a distinct watch succeeds (201) without collision',
      passed,
      'HTTP 201',
      `HTTP ${res.status}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 4.6: Unauthenticated review submission strictly returns 401
  {
    const t0 = Date.now();
    const res = await request(app)
      .post('/api/reviews')
      .send({ watchId: 'wtch_01', rating: 5, comment: 'Anon' });

    const passed = res.status === 401;
    recordProbe(
      'Review Integrity',
      'Unauthenticated review submission strictly returns HTTP 401 Unauthorized',
      passed,
      'HTTP 401',
      `HTTP ${res.status}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 4.7: Review rating validation bounds (0, 6, 3.5 float, non-existent watch)
  {
    const t0 = Date.now();
    const testCases = [
      { rating: 0, expected: 400, desc: 'Rating 0' },
      { rating: 6, expected: 400, desc: 'Rating 6' },
      { rating: 3.5, expected: 400, desc: 'Rating 3.5 non-integer' },
      { rating: 'five', expected: 400, desc: 'Rating string' },
    ];

    let allBoundsPassed = true;
    for (const tc of testCases) {
      const res = await request(app)
        .post('/api/reviews')
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({ watchId: 'wtch_rev_bounds', rating: tc.rating, comment: 'Bad' });

      if (res.status !== tc.expected) {
        allBoundsPassed = false;
        console.error(`  Bound check failed for ${tc.desc}: received ${res.status}`);
      }
    }

    // Non-existent watch
    const nonExistRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ watchId: 'non_existent_watch_9999', rating: 5, comment: 'Non exist' });

    const nonExistPassed = nonExistRes.status === 404;
    const passed = allBoundsPassed && nonExistPassed;

    recordProbe(
      'Review Integrity',
      'Invalid ratings (<1, >5, float, string) return 400; non-existent watch returns 404',
      passed,
      'Bounds 400, Non-existent 404',
      `Bounds: ${allBoundsPassed ? 'PASS' : 'FAIL'}, Non-existent: ${nonExistRes.status}`,
      undefined,
      Date.now() - t0
    );
  }

  // Probe 4.8: Admin review deletion dynamically recalculates watch rating and review count
  {
    const t0 = Date.now();
    const watchId = 'wtch_rev_delete_test';
    insertTestWatch(testDb, { id: watchId, ref: 'REF-REV-DEL', stockCount: 5 });

    // Insert 2 reviews
    const r1 = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ watchId, rating: 3, comment: 'Rev 1' });

    const r2 = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({ watchId, rating: 5, comment: 'Rev 2' });

    const review1Id = r1.body.id;
    const preDeleteWatch: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);
    // (3 + 5) / 2 = 4.0
    const preDeleteOk = preDeleteWatch.averageRating === 4.0 && preDeleteWatch.reviewCount === 2;

    // Admin deletes review 1 (rating 3)
    const delRes = await request(app)
      .delete(`/api/admin/reviews/${review1Id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const postDeleteWatch: any = testDb.prepare('SELECT averageRating, reviewCount FROM watches WHERE id = ?').get(watchId);
    // Remaining review rating is 5 -> avgRating should be 5.0, count should be 1
    const postDeleteOk =
      delRes.status === 200 &&
      postDeleteWatch.averageRating === 5.0 &&
      postDeleteWatch.reviewCount === 1;

    const passed = preDeleteOk && postDeleteOk;

    recordProbe(
      'Review Integrity',
      'Admin deleting a review dynamically recomputes watch averageRating and reviewCount',
      passed,
      'Pre: avg=4.0 cnt=2 -> Delete rev1 -> Post: avg=5.0 cnt=1',
      `Pre: avg=${preDeleteWatch?.averageRating} cnt=${preDeleteWatch?.reviewCount}; Post: avg=${postDeleteWatch?.averageRating} cnt=${postDeleteWatch?.reviewCount}`,
      `Delete res: ${JSON.stringify(delRes.body)}`,
      Date.now() - t0
    );
  }

  // ---------------------------------------------------------------------------
  // Summary & Verdict
  // ---------------------------------------------------------------------------
  const totalDuration = Date.now() - overallStartTime;
  const totalProbes = probeResults.length;
  const passedProbes = probeResults.filter((p) => p.passed).length;
  const failedProbes = probeResults.filter((p) => !p.passed);

  console.log('\n' + '='.repeat(80));
  console.log('🏁 ADVERSARIAL CHALLENGE SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total Adversarial Probes Executed: ${totalProbes}`);
  console.log(`Passed:                            ${passedProbes}`);
  console.log(`Failed:                            ${failedProbes.length}`);
  console.log(`Total Execution Time:              ${totalDuration}ms`);

  if (failedProbes.length > 0) {
    console.log('\n❌ FAILED PROBES:');
    for (const f of failedProbes) {
      console.log(`- [${f.suite}] ${f.name}`);
      console.log(`  Expected: ${f.expected}`);
      console.log(`  Actual:   ${f.actual}`);
      if (f.details) console.log(`  Details:  ${f.details}`);
    }
  }

  const verdict = failedProbes.length === 0 ? 'APPROVE' : 'CHALLENGE_FAILED';
  console.log('\n' + '='.repeat(80));
  console.log(`EXPLICIT VERDICT: ${verdict}`);
  console.log('='.repeat(80));

  return {
    verdict,
    totalProbes,
    passedProbes,
    failedProbes,
    durationMs: totalDuration,
  };
}

// Execute harness when invoked directly
runChallengeHarness().catch((err) => {
  console.error('Fatal crash during challenge harness execution:', err);
  process.exit(1);
});
