import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { DatabaseSync } from 'node:sqlite';

import { createApp } from '../../src/server/app';
import { createTestDb, setDb } from '../../src/server/db/connection';
import { seedDatabase, ensureBootstrapAdmin } from '../../src/server/db/seed';
import {
  DEV_FALLBACK_JWT_SECRET,
  validateProductionConfig,
} from '../../src/server/config/env';
import { createRateLimiter } from '../../src/server/middleware/security';
import { buildOrderTelegramMessage, notifyNewOrder } from '../../src/server/services/notifications';
import { I18nProvider } from '../../src/client/context/I18nContext';
import { AuthProvider } from '../../src/client/context/AuthContext';
import LoginPage from '../../src/client/pages/LoginPage';
import AdminUsersPage from '../../src/client/pages/admin/AdminUsersPage';

// Minimal valid 1x1 transparent PNG
const VALID_1X1_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Production Readiness: Security, Admin Staff Management, Photo Uploads & SPA Serving', () => {
  let testDb: DatabaseSync;
  let tempDir: string;
  let uploadsDir: string;
  let clientDistDir: string;
  let adminToken: string;
  let customerToken: string;
  let app: express.Express;

  const originalUploadsDir = process.env.UPLOADS_DIR;
  const originalClientDistDir = process.env.CLIENT_DIST_DIR;
  const originalServeStatic = process.env.SERVE_STATIC;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sagat-prod-ready-'));
    uploadsDir = path.join(tempDir, 'uploads');
    clientDistDir = path.join(tempDir, 'dist-client');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.mkdirSync(clientDistDir, { recursive: true });
    fs.writeFileSync(
      path.join(clientDistDir, 'index.html'),
      '<!doctype html><html><body><div id="root">SAGAT_SPA_SHELL</div></body></html>',
      'utf-8'
    );

    process.env.UPLOADS_DIR = uploadsDir;
    process.env.CLIENT_DIST_DIR = clientDistDir;
    process.env.SERVE_STATIC = 'true';

    testDb = createTestDb();
    setDb(testDb);
    seedDatabase(testDb);

    app = createApp();

    const admRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@sagat.tm', password: 'Admin123!' });
    adminToken = admRes.body.token;

    const custRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@sagat.tm', password: 'Customer123!' });
    customerToken = custRes.body.token;
  });

  afterEach(() => {
    if (originalUploadsDir === undefined) delete process.env.UPLOADS_DIR;
    else process.env.UPLOADS_DIR = originalUploadsDir;

    if (originalClientDistDir === undefined) delete process.env.CLIENT_DIST_DIR;
    else process.env.CLIENT_DIST_DIR = originalClientDistDir;

    if (originalServeStatic === undefined) delete process.env.SERVE_STATIC;
    else process.env.SERVE_STATIC = originalServeStatic;

    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore temp cleanup warning on Windows
    }
  });

  it('removes public demo quick-fill credentials from LoginPage', () => {
    const html = renderToString(
      React.createElement(MemoryRouter, {
        children: React.createElement(I18nProvider, {
          initialLocale: 'en',
          children: React.createElement(AuthProvider, {
            children: React.createElement(LoginPage),
          }),
        }),
      })
    );

    expect(html).not.toContain('Admin123!');
    expect(html).not.toContain('Customer123!');
    expect(html).not.toContain('Fill Admin');
    expect(html).not.toContain('Fill Customer');
    expect(html).not.toContain('admin@sagat.tm');
  });

  it('renders AdminUsersPage cleanly inside providers', () => {
    const html = renderToString(
      React.createElement(MemoryRouter, {
        children: React.createElement(I18nProvider, {
          initialLocale: 'tk',
          children: React.createElement(AuthProvider, {
            children: React.createElement(AdminUsersPage),
          }),
        }),
      })
    );
    expect(html.length).toBeGreaterThan(50);
  });

  it('enforces strong JWT_SECRET in production mode and provisions bootstrap admin cleanly', () => {
    expect(() =>
      validateProductionConfig({ NODE_ENV: 'production' } as any)
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      validateProductionConfig({
        NODE_ENV: 'production',
        JWT_SECRET: DEV_FALLBACK_JWT_SECRET,
      } as any)
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      validateProductionConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'short-secret',
      } as any)
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      validateProductionConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-very-strong-production-random-secret-at-least-32-chars-long!',
      } as any)
    ).not.toThrow();

    // Verify clean DB bootstrap admin creation without seeding demo watches
    const emptyDb = createTestDb();
    const res1 = ensureBootstrapAdmin(emptyDb, {
      ADMIN_EMAIL: 'owner@sagat.com.tm',
      ADMIN_PASSWORD: 'OwnerStrongPassword99!',
      ADMIN_NAME: 'Boutique Owner',
    } as any);
    expect(res1.created).toBe(true);
    expect(res1.email).toBe('owner@sagat.com.tm');

    const watchCnt: any = emptyDb.prepare('SELECT COUNT(*) as cnt FROM watches').get();
    expect(Number(watchCnt.cnt)).toBe(0);

    // Idempotent second call
    const res2 = ensureBootstrapAdmin(emptyDb, {
      ADMIN_EMAIL: 'owner@sagat.com.tm',
      ADMIN_PASSWORD: 'OwnerStrongPassword99!',
    } as any);
    expect(res2.created).toBe(false);
  });

  it('attaches hardened HTTP security headers and enforces rate limits when enabled', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(health.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(health.headers['x-powered-by']).toBeUndefined();

    // Isolated rate-limiter test
    const miniApp = express();
    miniApp.use(
      createRateLimiter({
        windowMs: 60_000,
        max: 2,
        keyPrefix: 'test-rl',
        forceEnableInTest: true,
      })
    );
    miniApp.get('/ping', (_req, res) => res.status(200).json({ ok: true }));

    const r1 = await request(miniApp).get('/ping');
    const r2 = await request(miniApp).get('/ping');
    const r3 = await request(miniApp).get('/ping');

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.error).toBe('TooManyRequests');
    expect(r3.headers['retry-after']).toBeDefined();
  });

  it('allows authenticated users to change their password securely', async () => {
    // Wrong current password
    const wrongCurrent = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ currentPassword: 'WrongPassword1!', newPassword: 'NewStrongPass99!' });
    expect(wrongCurrent.status).toBe(401);

    // Weak new password
    const weakNew = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ currentPassword: 'Customer123!', newPassword: 'weak' });
    expect(weakNew.status).toBe(400);

    // Valid password update
    const okUpdate = await request(app)
      .put('/api/auth/password')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ currentPassword: 'Customer123!', newPassword: 'NewStrongPass99!' });
    expect(okUpdate.status).toBe(200);

    // Old password rejected
    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@sagat.tm', password: 'Customer123!' });
    expect(oldLogin.status).toBe(401);

    // New password accepted
    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@sagat.tm', password: 'NewStrongPass99!' });
    expect(newLogin.status).toBe(200);
  });

  it('manages secondary admins, enforces self/last-admin guards, and revokes demoted admin tokens immediately', async () => {
    // Non-admin blocked
    const forbidden = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);

    // Admin lists users without passwordHash leak
    const listRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.users.length).toBeGreaterThanOrEqual(2);
    expect(listRes.body.users[0].passwordHash).toBeUndefined();

    const primaryAdmin = listRes.body.users.find((u: any) => u.email === 'admin@sagat.tm');
    expect(primaryAdmin).toBeDefined();

    // Prevent self-demotion and self-deletion
    const selfDemote = await request(app)
      .patch(`/api/admin/users/${primaryAdmin.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'CUSTOMER' });
    expect(selfDemote.status).toBe(400);

    const selfDelete = await request(app)
      .delete(`/api/admin/users/${primaryAdmin.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(selfDelete.status).toBe(400);

    // Create a second staff admin
    const createStaff = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Staff Manager',
        email: 'manager@sagat.tm',
        phone: '+99365112233',
        password: 'StaffPassword123!',
        role: 'ADMIN',
      });
    expect(createStaff.status).toBe(201);
    expect(createStaff.body.role).toBe('ADMIN');
    const staffId = createStaff.body.id;

    // Staff admin logs in and accesses analytics
    const staffLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'manager@sagat.tm', password: 'StaffPassword123!' });
    expect(staffLogin.status).toBe(200);
    const staffToken = staffLogin.body.token;

    const staffAccessBefore = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffAccessBefore.status).toBe(200);

    // Demote staff admin -> existing JWT immediately loses admin access!
    const demoteRes = await request(app)
      .patch(`/api/admin/users/${staffId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'CUSTOMER' });
    expect(demoteRes.status).toBe(200);
    expect(demoteRes.body.role).toBe('CUSTOMER');

    const staffAccessAfterDemote = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffAccessAfterDemote.status).toBe(403);

    // Delete staff user
    const delRes = await request(app)
      .delete(`/api/admin/users/${staffId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
  });

  it('validates image magic bytes on upload and serves uploaded watch photos safely', async () => {
    // Disguised HTML/script rejected
    const fakeScriptBase64 = Buffer.from('<script>alert(1)</script>').toString('base64');
    const badUpload = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dataBase64: `data:image/png;base64,${fakeScriptBase64}` });
    expect(badUpload.status).toBe(400);

    // Real PNG accepted and served from /uploads/*
    const goodUpload = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dataBase64: VALID_1X1_PNG_DATA_URL });
    expect(goodUpload.status).toBe(201);
    expect(goodUpload.body.url).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);
    expect(goodUpload.body.mimeType).toBe('image/png');

    const servedImg = await request(app).get(goodUpload.body.url);
    expect(servedImg.status).toBe(200);
    expect(servedImg.headers['x-content-type-options']).toBe('nosniff');
    expect(servedImg.headers['content-type']).toContain('image/png');
  });

  it('serves SPA index.html for browser navigation (/admin, /catalog) without breaking JSON API routes', async () => {
    // Browser HTML request to /admin returns SPA shell
    const browserAdmin = await request(app)
      .get('/admin')
      .set('Accept', 'text/html,application/xhtml+xml');
    expect(browserAdmin.status).toBe(200);
    expect(browserAdmin.text).toContain('SAGAT_SPA_SHELL');

    // Browser HTML request to /admin/users returns SPA shell
    const browserAdminUsers = await request(app)
      .get('/admin/users')
      .set('Accept', 'text/html,application/xhtml+xml');
    expect(browserAdminUsers.status).toBe(200);
    expect(browserAdminUsers.text).toContain('SAGAT_SPA_SHELL');

    // API JSON request to /admin/analytics still hits Express adminRouter
    const apiAdminJson = await request(app)
      .get('/admin/analytics')
      .set('Accept', 'application/json');
    expect(apiAdminJson.status).toBe(401);
  });

  it('formats Telegram order notifications cleanly in TMT and handles unset credentials gracefully', async () => {
    const msg = buildOrderTelegramMessage({
      orderNumber: 'SAGAT-998877',
      customerName: 'Merdan Orazow',
      customerPhone: '+993 65 123456',
      shippingAddress: { city: 'Ashgabat', addressLine1: '10 ýyl Abadançylyk 24' },
      paymentMethod: 'CASH_ON_DELIVERY',
      totalTMT: 28500,
      items: [{ brand: 'Omega', modelName: 'Seamaster Diver 300M', quantity: 1, subtotalTMT: 28500 }],
    });

    expect(msg).toContain('SAGAT-998877');
    expect(msg).toContain('Merdan Orazow');
    expect(msg).toContain('Omega Seamaster Diver 300M x1');
    expect(msg).toContain('28,500 TMT');

    const sent = await notifyNewOrder({
      orderNumber: 'SAGAT-998877',
      customerName: 'Merdan Orazow',
      customerPhone: '+993 65 123456',
      totalTMT: 28500,
    });
    expect(sent).toBe(false);
  });
});
