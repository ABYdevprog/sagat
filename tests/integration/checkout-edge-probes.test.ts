/**
 * Sagat Horological Platform - Milestone 2 Adversarial Edge Probes
 * Focus: /api/checkout and /checkout route alias parity, atomic rollbacks,
 * guest isolation, malformed auth resilience, and cancellation payload consistency.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../../src/server/app';
import { DatabaseSync } from 'node:sqlite';
import {
  createTestDb,
  setDb,
} from '../../src/server/db/connection';
import { seedDatabase } from '../../src/server/db/seed';
import { JWT_SECRET } from '../../src/server/middleware/auth';

describe('Adversarial Edge Probes: /api/checkout and /checkout Routes', () => {
  let testDb: DatabaseSync;
  let customer1Token: string;
  let customer1Id: string;
  let customer2Token: string;
  let customer2Id: string;
  let adminToken: string;

  beforeEach(async () => {
    testDb = createTestDb();
    setDb(testDb);
    seedDatabase(testDb);

    // Customer 1
    const c1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@sagat.tm', password: 'Customer123!' });
    customer1Token = c1Login.body.token;
    customer1Id = c1Login.body.user.id;

    // Customer 2 (extra customer)
    customer2Id = 'user_edge_cust_2';
    testDb.prepare(`
      INSERT INTO users (id, email, passwordHash, fullName, role, phone)
      VALUES (?, 'cust2_edge@sagat.tm', 'dummy_hash', 'Customer Two', 'CUSTOMER', '+99365222333')
    `).run(customer2Id);
    customer2Token = jwt.sign(
      { id: customer2Id, email: 'cust2_edge@sagat.tm', role: 'CUSTOMER', fullName: 'Customer Two' },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Admin
    const admLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@sagat.tm', password: 'Admin123!' });
    adminToken = admLogin.body.token;
  });

  function insertWatch(id: string, ref: string, stock: number, price: number = 20000) {
    testDb.prepare(`
      INSERT INTO watches (
        id, brand, modelName, referenceNumber, category, gender, movement, caliber,
        powerReserve, caseMaterial, caseDiameter, caseThickness, lugWidth,
        waterResistanceATM, waterResistanceMeters, dialColor, crystalType, caseback,
        bezelType, strapMaterial, strapColor, claspType, functions, warrantyYears,
        countryOfOrigin, priceTMT, stockCount, descriptionEn, descriptionTk,
        descriptionRu, thumbnailUrl, imageUrls, averageRating, reviewCount
      ) VALUES (
        ?, 'Edge Brand', 'Edge Model', ?, 'LUXURY', 'MEN', 'AUTOMATIC', 'ED-1',
        '40h', 'Steel', 41.0, 11.5, 20.0,
        10, 100, 'Blue', 'SAPPHIRE', 'Solid',
        'Fixed', 'STEEL', 'Silver', 'Folding', '[]', 2,
        'Switzerland', ?, ?, 'Desc EN', 'Desc TK',
        'Desc RU', 'https://img.tm/test.jpg', '[]', 0, 0
      )
    `).run(id, ref, price, stock);
  }

  // Probe E1: Route alias parity - POST /checkout with Bearer token sets userId and supports cancellation
  it('E1: POST /checkout (non-api alias) retains userId, supports /orders/my-orders and cancellation', async () => {
    const watchId = 'wtch_edge_alias';
    insertWatch(watchId, 'REF-EDGE-ALIAS', 5);

    const res = await request(app)
      .post('/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: {
          fullName: 'Customer One',
          phone: '+99365111111',
          city: 'Ashgabat',
          addressLine: 'Neutrality Ave 1',
        },
        items: [{ watchId, quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(customer1Id);
    const orderId = res.body.id;

    // Check DB
    const orderRow: any = testDb.prepare('SELECT userId, status FROM orders WHERE id = ?').get(orderId);
    expect(orderRow.userId).toBe(customer1Id);
    expect(orderRow.status).toBe('PENDING');

    // Appears in /orders/my-orders and /api/orders/my-orders
    const historyRes = await request(app)
      .get('/orders/my-orders')
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.some((o: any) => o.id === orderId)).toBe(true);

    // Cancel order
    const cancelRes = await request(app)
      .patch(`/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('CANCELLED');

    // Stock restored to 5
    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    expect(watchRow.stockCount).toBe(5);
  });

  // Probe E2: Atomic multi-item rollback - one item insufficient stock rolls back all decrements
  it('E2: POST /api/checkout fails atomically (409) if any item has insufficient stock, zero inventory lost', async () => {
    const watchA = 'wtch_edge_stock_a';
    const watchB = 'wtch_edge_stock_b';
    insertWatch(watchA, 'REF-STOCK-A', 5);
    insertWatch(watchB, 'REF-STOCK-B', 1);

    // Request 2 of watchA (available) and 2 of watchB (only 1 available)
    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: {
          fullName: 'Customer One',
          phone: '+99365111111',
          city: 'Ashgabat',
          addressLine: 'Neutrality Ave 1',
        },
        items: [
          { watchId: watchA, quantity: 2 },
          { watchId: watchB, quantity: 2 },
        ],
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/insufficient|stock/i);

    // Verify atomic rollback: Watch A must still have 5, Watch B must still have 1
    const rowA: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchA);
    const rowB: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchB);
    expect(rowA.stockCount).toBe(5);
    expect(rowB.stockCount).toBe(1);

    // Verify zero orders inserted
    const ordersCount: any = testDb.prepare('SELECT COUNT(*) as count FROM orders').get();
    expect(ordersCount.count).toBe(0);
  });

  // Probe E3: Concurrency on /checkout alias route against stockCount = 1
  it('E3: Concurrent checkouts on /checkout alias against stockCount = 1 allow exactly 1 success and 1 409', async () => {
    const watchId = 'wtch_edge_concurrent';
    insertWatch(watchId, 'REF-EDGE-CONC', 1);

    const payload = {
      shippingAddress: {
        fullName: 'Racer',
        phone: '+99365123456',
        city: 'Ashgabat',
        addressLine: 'Oguzhan 5',
      },
      items: [{ watchId, quantity: 1 }],
      paymentMethod: 'CASH_ON_DELIVERY',
    };

    const [resA, resB] = await Promise.all([
      request(app).post('/checkout').set('Authorization', `Bearer ${customer1Token}`).send(payload),
      request(app).post('/checkout').set('Authorization', `Bearer ${customer2Token}`).send(payload),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    expect(watchRow.stockCount).toBe(0);
  });

  // Probe E4: Malformed JWT token on /api/checkout gracefully defaults to guest checkout
  it('E4: Malformed Authorization Bearer header defaults to guest checkout (userId = NULL) without 500 error', async () => {
    const watchId = 'wtch_edge_malformed';
    insertWatch(watchId, 'REF-EDGE-MALF', 3);

    const res = await request(app)
      .post('/api/checkout')
      .set('Authorization', 'Bearer invalid.token.payload.signature')
      .send({
        shippingAddress: {
          fullName: 'Guest User',
          phone: '+99365999000',
          city: 'Mary',
          addressLine: 'Bauman 12',
        },
        items: [{ watchId, quantity: 1 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.userId).toBeNull();
    const orderId = res.body.id;

    // Customer 1 cannot cancel guest order (403 Forbidden)
    const cancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(cancelRes.status).toBe(403);

    // Unauthenticated request cannot cancel guest order (401 Unauthorized)
    const unauthCancelRes = await request(app)
      .patch(`/api/orders/${orderId}/cancel`);
    expect(unauthCancelRes.status).toBe(401);

    // Admin CAN cancel guest order
    const adminCancelRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(adminCancelRes.status).toBe(200);

    // Stock restored to 3
    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    expect(watchRow.stockCount).toBe(3);
  });

  // Probe E5: Repeat cancellation payload returns full items list
  it('E5: Repeated cancellations return status 200 with complete item array populated', async () => {
    const watchId = 'wtch_edge_idem_items';
    insertWatch(watchId, 'REF-EDGE-IDEM', 5, 12500);

    const orderRes = await request(app)
      .post('/api/checkout')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({
        shippingAddress: {
          fullName: 'Customer One',
          phone: '+99365111111',
          city: 'Ashgabat',
          addressLine: 'St 1',
        },
        items: [{ watchId, quantity: 2 }],
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.id;

    // First cancel
    const cancel1 = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(cancel1.status).toBe(200);
    expect(cancel1.body.status).toBe('CANCELLED');
    expect(Array.isArray(cancel1.body.items)).toBe(true);
    expect(cancel1.body.items.length).toBe(1);
    expect(cancel1.body.items[0].watchId).toBe(watchId);
    expect(cancel1.body.items[0].quantity).toBe(2);

    // Second cancel (idempotent)
    const cancel2 = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(cancel2.status).toBe(200);
    expect(cancel2.body.status).toBe('CANCELLED');
    expect(Array.isArray(cancel2.body.items)).toBe(true);
    expect(cancel2.body.items.length).toBe(1);
    expect(cancel2.body.items[0].watchId).toBe(watchId);
    expect(cancel2.body.items[0].quantity).toBe(2);

    // Third cancel via Admin
    const cancel3 = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancel3.status).toBe(200);

    // Verify stock is exactly 5 (restored once, never double-restored)
    const watchRow: any = testDb.prepare('SELECT stockCount FROM watches WHERE id = ?').get(watchId);
    expect(watchRow.stockCount).toBe(5);
  });
});
