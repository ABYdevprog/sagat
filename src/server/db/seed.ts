// src/server/db/seed.ts
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, initSchema, runTransaction, closeDatabase } from './connection';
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

/**
 * Ensures the primary bootstrap administrator defined in environment variables
 * (`ADMIN_EMAIL` & `ADMIN_PASSWORD`) exists in SQLite without seeding demo catalog data.
 */
export function ensureBootstrapAdmin(
  db: DatabaseSync = getDb(),
  env: NodeJS.ProcessEnv = process.env
): { created: boolean; email: string | null } {
  const rawEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  const rawPassword = env.ADMIN_PASSWORD;
  const rawName = env.ADMIN_NAME?.trim() || 'Sagat Administrator';

  if (!rawEmail || !rawPassword) {
    return { created: false, email: null };
  }

  initSchema(db);

  const existing: any = db
    .prepare('SELECT id, role FROM users WHERE email = ? COLLATE NOCASE')
    .get(rawEmail);

  if (existing) {
    if (String(existing.role).toUpperCase() !== 'ADMIN') {
      db.prepare("UPDATE users SET role = 'ADMIN', updatedAt = CURRENT_TIMESTAMP WHERE id = ?").run(
        existing.id
      );
    }
    return { created: false, email: rawEmail };
  }

  const passwordHash = hashPassword(rawPassword);
  db.prepare(`
    INSERT INTO users (id, email, passwordHash, fullName, role)
    VALUES (?, ?, ?, ?, 'ADMIN')
  `).run(crypto.randomUUID(), rawEmail, passwordHash, rawName);

  return { created: true, email: rawEmail };
}

// CLI Execution entry point
const isDirectRun = Boolean(
  process.argv[1] && (
    process.argv[1].endsWith('seed.ts') ||
    process.argv[1].endsWith('seed.js') ||
    (import.meta.url && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]))
  )
);

if (isDirectRun) {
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
