// scripts/forensic-m2-probe.ts
import { createTestDb, runTransaction } from '../src/server/db/connection';
import { seedDatabase } from '../src/server/db/seed';

console.log('[PROBE] Initializing in-memory SQLite test database...');
const db = createTestDb();
seedDatabase(db);

// 1. Verify initial stock of wtch_01
const w1: any = db.prepare('SELECT stockCount FROM watches WHERE id = ?').get('wtch_01');
console.log('[PROBE] Check 1: Initial stock of wtch_01 =', w1.stockCount);

// 2. Verify transaction rollback on failure
try {
  runTransaction(() => {
    db.prepare('UPDATE watches SET stockCount = stockCount - 1 WHERE id = ?').run('wtch_01');
    throw new Error('Simulated failure during checkout transaction');
  }, db);
} catch (e: any) {
  console.log('[PROBE] Check 2: Caught expected transaction error:', e.message);
}

const w1AfterRollback: any = db.prepare('SELECT stockCount FROM watches WHERE id = ?').get('wtch_01');
console.log('[PROBE] Check 2: Stock after rollback =', w1AfterRollback.stockCount);
if (w1AfterRollback.stockCount !== w1.stockCount) {
  console.error('[PROBE] INTEGRITY ERROR: Rollback failed to restore stock!');
  process.exit(1);
}

// 3. Verify SQLite CHECK constraint preventing negative stock
let caughtCheckViolation = false;
try {
  db.prepare('UPDATE watches SET stockCount = -5 WHERE id = ?').run('wtch_01');
} catch (e: any) {
  caughtCheckViolation = true;
  console.log('[PROBE] Check 3: Caught CHECK constraint for negative stock:', e.message);
}
if (!caughtCheckViolation) {
  console.error('[PROBE] INTEGRITY ERROR: Schema permitted negative stock!');
  process.exit(1);
}

// 4. Verify compound UNIQUE constraint on reviews (userId, watchId)
const u1: any = db.prepare('SELECT id FROM users LIMIT 1').get();
db.prepare(`
  INSERT INTO reviews (id, watchId, userId, userName, rating, comment)
  VALUES (?, ?, ?, ?, ?, ?)
`).run('rev_probe_1', 'wtch_01', u1.id, 'Auditor Tester', 5, 'Authentic Review');

let caughtUniqueViolation = false;
try {
  db.prepare(`
    INSERT INTO reviews (id, watchId, userId, userName, rating, comment)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('rev_probe_2', 'wtch_01', u1.id, 'Auditor Tester', 4, 'Duplicate Review');
} catch (e: any) {
  caughtUniqueViolation = true;
  console.log('[PROBE] Check 4: Caught UNIQUE constraint for duplicate review:', e.message);
}
if (!caughtUniqueViolation) {
  console.error('[PROBE] INTEGRITY ERROR: Schema permitted duplicate user review on same watch!');
  process.exit(1);
}

console.log('[PROBE] ALL FORENSIC INTEGRITY PROBES SUCCEEDED EMPIRICALLY!');
process.exit(0);
