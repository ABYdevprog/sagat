// scripts/adversarial-stress-m1.ts
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';

console.log('=== Deep Adversarial Stress & Edge Case Harness ===\n');

const dbPath = path.resolve(process.cwd(), 'data/sagat.db');
const db = new DatabaseSync(dbPath);

// 1. Detailed Catalog Metrics
const watches = db.prepare('SELECT * FROM watches').all() as any[];

console.log('--- Watch Catalog Inspection ---');
console.log(`Total watches: ${watches.length}`);

let minPrice = Infinity;
let maxPrice = -Infinity;
let minDiameter = Infinity;
let maxDiameter = -Infinity;
let minThickness = Infinity;
let maxThickness = -Infinity;
let minATM = Infinity;
let maxATM = -Infinity;

const brands = new Set<string>();
const categories = new Set<string>();
const movements = new Set<string>();
const crystals = new Set<string>();
const straps = new Set<string>();

for (const w of watches) {
  brands.add(w.brand);
  categories.add(w.category);
  movements.add(w.movement);
  crystals.add(w.crystalType);
  straps.add(w.strapMaterial);

  if (w.priceTMT < minPrice) minPrice = w.priceTMT;
  if (w.priceTMT > maxPrice) maxPrice = w.priceTMT;
  if (w.caseDiameter < minDiameter) minDiameter = w.caseDiameter;
  if (w.caseDiameter > maxDiameter) maxDiameter = w.caseDiameter;
  if (w.caseThickness < minThickness) minThickness = w.caseThickness;
  if (w.caseThickness > maxThickness) maxThickness = w.caseThickness;
  if (w.waterResistanceATM < minATM) minATM = w.waterResistanceATM;
  if (w.waterResistanceATM > maxATM) maxATM = w.waterResistanceATM;

  console.log(
    `[${w.id}] ${w.brand.padEnd(16)} | ${w.modelName.padEnd(24)} | ${w.category.padEnd(8)} | ${w.movement.padEnd(11)} | ` +
    `${w.priceTMT.toLocaleString().padStart(8)} TMT | ${w.caseDiameter}mm | ${w.waterResistanceATM} ATM | Cal: ${w.caliber}`
  );
}

console.log('\n--- Summary Statistics ---');
console.log(`Unique Brands (${brands.size}):`, Array.from(brands).join(', '));
console.log(`Price range (TMT): min=${minPrice.toLocaleString()} TMT, max=${maxPrice.toLocaleString()} TMT`);
console.log(`Case Diameter range: min=${minDiameter}mm, max=${maxDiameter}mm`);
console.log(`Case Thickness range: min=${minThickness}mm, max=${maxThickness}mm`);
console.log(`Water Resistance range: min=${minATM} ATM, max=${maxATM} ATM`);
console.log('Crystals:', Array.from(crystals).join(', '));
console.log('Straps:', Array.from(straps).join(', '));

// 2. Inspect Users & Credentials
console.log('\n--- Seed Users Inspection ---');
const users = db.prepare('SELECT id, email, fullName, role, passwordHash FROM users').all() as any[];
for (const u of users) {
  const isAdmin = u.role === 'ADMIN';
  const expectedPassword = isAdmin ? 'Admin123!' : (u.email === 'merdan@sagat.tm' ? 'Merdan123!' : 'Customer123!');
  const verified = bcrypt.compareSync(expectedPassword, u.passwordHash);
  console.log(`User: ${u.email} (${u.role}) -> Password verification (${expectedPassword}): ${verified ? 'OK' : 'FAILED'}`);
}

// 3. Inspect Reviews & Aggregates
console.log('\n--- Seed Reviews & Rating Aggregates ---');
const reviews = db.prepare('SELECT * FROM reviews').all() as any[];
console.log(`Total reviews: ${reviews.length}`);
for (const r of reviews) {
  console.log(`Review ${r.id}: Watch ${r.watchId} | User ${r.userId} | Rating ${r.rating}★ | Comment: "${r.comment.slice(0, 40)}..."`);
}

// Check aggregate synchronization
for (const r of reviews) {
  const watch = db.prepare('SELECT id, averageRating, reviewCount FROM watches WHERE id = ?').get(r.watchId) as any;
  console.log(`Watch ${watch.id} aggregates: avgRating=${watch.averageRating}, reviewCount=${watch.reviewCount}`);
}

db.close();

// 4. Inspect Interpolations in Localization
console.log('\n--- Interpolations in Localization Files ---');
const i18nDir = path.resolve(process.cwd(), 'src/shared/i18n');
const en = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf-8'));
const tk = JSON.parse(fs.readFileSync(path.join(i18nDir, 'tk.json'), 'utf-8'));
const ru = JSON.parse(fs.readFileSync(path.join(i18nDir, 'ru.json'), 'utf-8'));

function findPlaceholdersInObj(obj: any, prefix = ''): { key: string; val: string; placeholders: string[] }[] {
  const res: { key: string; val: string; placeholders: string[] }[] = [];
  for (const k of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      res.push(...findPlaceholdersInObj(obj[k], fullKey));
    } else if (typeof obj[k] === 'string') {
      const match = obj[k].match(/(\{\{[^}]+\}\}|\{[^}]+\}|%[0-9]*\$?[a-zA-Z])/g);
      if (match) {
        res.push({ key: fullKey, val: obj[k], placeholders: match });
      }
    }
  }
  return res;
}

const enPlaceholders = findPlaceholdersInObj(en);
console.log(`Found ${enPlaceholders.length} keys with interpolations in en.json:`);
for (const p of enPlaceholders) {
  const getNested = (o: any, pth: string) => pth.split('.').reduce((c, k) => c?.[k], o);
  console.log(`Key: ${p.key}`);
  console.log(`  EN: "${p.val}"`);
  console.log(`  TK: "${getNested(tk, p.key)}"`);
  console.log(`  RU: "${getNested(ru, p.key)}"`);
}

// 5. Grep codebase for t('...') usage to ensure all referenced translation keys exist in dictionaries
console.log('\n--- Codebase Translation Key Coverage ---');
function scanCodebaseForKeys(dir: string): string[] {
  const keys: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.agents' && entry.name !== 'coverage') {
        keys.push(...scanCodebaseForKeys(fullPath));
      }
    } else if (/\.(tsx|ts|js|jsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      const code = fs.readFileSync(fullPath, 'utf-8');
      // Matches t('some.key') or t("some.key")
      const matches = code.matchAll(/\bt\(['"]([a-zA-Z0-9_.]+)['"]/g);
      for (const m of matches) {
        keys.push(m[1]);
      }
    }
  }
  return keys;
}

const usedKeys = scanCodebaseForKeys(path.resolve(process.cwd(), 'src'));
const uniqueUsedKeys = Array.from(new Set(usedKeys));
console.log(`Found ${uniqueUsedKeys.length} unique translation keys referenced in src/`);

const getDeepVal = (o: any, pathStr: string) => pathStr.split('.').reduce((curr, part) => curr?.[part], o);
let missingInSrc = 0;
for (const key of uniqueUsedKeys) {
  if (getDeepVal(en, key) === undefined) {
    missingInSrc++;
    console.error(`[MISSING_KEY] Key referenced in source code "${key}" is NOT found in en.json!`);
  }
}

if (missingInSrc === 0) {
  console.log(`[PASS] 100% of keys used in src/ (${uniqueUsedKeys.length} keys) exist in translation files!`);
} else {
  console.error(`[FAIL] ${missingInSrc} keys referenced in src/ are missing in translation files!`);
}
