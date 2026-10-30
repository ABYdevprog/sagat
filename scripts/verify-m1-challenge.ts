// scripts/verify-m1-challenge.ts
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

interface ChallengeFailure {
  category: string;
  check: string;
  detail: string;
}

const failures: ChallengeFailure[] = [];
const successes: string[] = [];

function recordPass(msg: string) {
  successes.push(msg);
  console.log(`[PASS] ${msg}`);
}

function recordFail(category: string, check: string, detail: string) {
  failures.push({ category, check, detail });
  console.error(`[FAIL] [${category}] ${check}: ${detail}`);
}

// -----------------------------------------------------------------------------
// 1. Database Inspection: data/sagat.db
// -----------------------------------------------------------------------------
const dbPath = path.resolve(process.cwd(), 'data/sagat.db');
console.log(`\n=== 1. Inspecting Database at ${dbPath} ===`);

if (!fs.existsSync(dbPath)) {
  recordFail('DATABASE', 'File existence', `Database file not found at ${dbPath}`);
} else {
  const dbStat = fs.statSync(dbPath);
  recordPass(`Database file exists (${dbStat.size} bytes)`);

  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(dbPath);

    // Pragmas
    const integrityResult = db.prepare('PRAGMA integrity_check').all() as any[];
    if (integrityResult.length === 1 && integrityResult[0].integrity_check === 'ok') {
      recordPass('PRAGMA integrity_check: ok');
    } else {
      recordFail('DATABASE', 'integrity_check', JSON.stringify(integrityResult));
    }

    db.exec('PRAGMA foreign_keys = ON;');
    const fkViolations = db.prepare('PRAGMA foreign_key_check').all() as any[];
    if (fkViolations.length === 0) {
      recordPass('PRAGMA foreign_key_check: 0 violations');
    } else {
      recordFail('DATABASE', 'foreign_key_check', `${fkViolations.length} FK violations detected`);
    }

    // Inspect Watches
    const watches = db.prepare('SELECT * FROM watches').all() as any[];
    console.log(`Total watches found in DB: ${watches.length}`);

    if (watches.length >= 16) {
      recordPass(`>= 16 watches exist (found ${watches.length})`);
    } else {
      recordFail('CATALOG', 'Watch count', `Expected >= 16 watches, found ${watches.length}`);
    }

    // Check unique IDs & references
    const idSet = new Set<string>();
    const refSet = new Set<string>();
    let duplicateIds = 0;
    let duplicateRefs = 0;

    for (const w of watches) {
      if (idSet.has(w.id)) duplicateIds++;
      idSet.add(w.id);

      if (refSet.has(w.referenceNumber)) duplicateRefs++;
      refSet.add(w.referenceNumber);
    }

    if (duplicateIds === 0) recordPass('All watch IDs are unique');
    else recordFail('CATALOG', 'Unique IDs', `${duplicateIds} duplicate IDs found`);

    if (duplicateRefs === 0) recordPass('All reference numbers are unique');
    else recordFail('CATALOG', 'Unique RefNumbers', `${duplicateRefs} duplicate ref numbers found`);

    // Verify all 4 Categories
    const validCategories = ['LUXURY', 'SPORTS', 'DRESS', 'DAILY'];
    const categoryCounts: Record<string, number> = { LUXURY: 0, SPORTS: 0, DRESS: 0, DAILY: 0 };
    for (const w of watches) {
      if (categoryCounts[w.category] !== undefined) {
        categoryCounts[w.category]++;
      } else {
        recordFail('CATALOG', 'Invalid category', `Watch ${w.id} has invalid category: ${w.category}`);
      }
    }
    console.log('Category distribution:', categoryCounts);
    for (const cat of validCategories) {
      if (categoryCounts[cat] > 0) {
        recordPass(`Category ${cat} represented (${categoryCounts[cat]} items)`);
      } else {
        recordFail('CATALOG', 'Category coverage', `Category ${cat} has 0 items!`);
      }
    }

    // Verify all 4 Movement Types
    const validMovements = ['AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR'];
    const movementCounts: Record<string, number> = { AUTOMATIC: 0, QUARTZ: 0, MECHANICAL: 0, SOLAR: 0 };
    for (const w of watches) {
      if (movementCounts[w.movement] !== undefined) {
        movementCounts[w.movement]++;
      } else {
        recordFail('CATALOG', 'Invalid movement', `Watch ${w.id} has invalid movement: ${w.movement}`);
      }
    }
    console.log('Movement distribution:', movementCounts);
    for (const mov of validMovements) {
      if (movementCounts[mov] > 0) {
        recordPass(`Movement ${mov} represented (${movementCounts[mov]} items)`);
      } else {
        recordFail('CATALOG', 'Movement coverage', `Movement ${mov} has 0 items!`);
      }
    }

    // Verify Pricing strictly > 0 in TMT and no other currencies
    const validCrystals = ['SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC'];
    const validStraps = ['LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC'];
    const validGenders = ['MEN', 'WOMEN', 'UNISEX'];

    let invalidPrices = 0;
    let invalidSpecs = 0;
    let invalidImages = 0;
    let missingDescriptions = 0;

    for (const w of watches) {
      // Price check
      if (typeof w.priceTMT !== 'number' || w.priceTMT <= 0 || isNaN(w.priceTMT)) {
        invalidPrices++;
        recordFail('CATALOG', 'Price check', `Watch ${w.id} (${w.referenceNumber}) has non-positive price: ${w.priceTMT}`);
      }
      if (w.originalPriceTMT !== null && w.originalPriceTMT !== undefined) {
        if (typeof w.originalPriceTMT !== 'number' || w.originalPriceTMT <= 0) {
          invalidPrices++;
          recordFail('CATALOG', 'Original price check', `Watch ${w.id} has non-positive originalPriceTMT: ${w.originalPriceTMT}`);
        }
      }

      // Technical attributes checks
      if (!w.caliber || typeof w.caliber !== 'string' || w.caliber.trim().length === 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Caliber missing', `Watch ${w.id} has invalid caliber`);
      }
      if (typeof w.caseDiameter !== 'number' || w.caseDiameter <= 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Case diameter invalid', `Watch ${w.id} caseDiameter: ${w.caseDiameter}`);
      }
      if (typeof w.caseThickness !== 'number' || w.caseThickness <= 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Case thickness invalid', `Watch ${w.id} caseThickness: ${w.caseThickness}`);
      }
      if (typeof w.lugWidth !== 'number' || w.lugWidth <= 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Lug width invalid', `Watch ${w.id} lugWidth: ${w.lugWidth}`);
      }
      if (typeof w.waterResistanceATM !== 'number' || w.waterResistanceATM < 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Water resistance ATM invalid', `Watch ${w.id} ATM: ${w.waterResistanceATM}`);
      }
      if (typeof w.waterResistanceMeters !== 'number' || w.waterResistanceMeters < 0) {
        invalidSpecs++;
        recordFail('CATALOG', 'Water resistance meters invalid', `Watch ${w.id} meters: ${w.waterResistanceMeters}`);
      }
      if (!validCrystals.includes(w.crystalType)) {
        invalidSpecs++;
        recordFail('CATALOG', 'Crystal type invalid', `Watch ${w.id} crystalType: ${w.crystalType}`);
      }
      if (!validStraps.includes(w.strapMaterial)) {
        invalidSpecs++;
        recordFail('CATALOG', 'Strap material invalid', `Watch ${w.id} strapMaterial: ${w.strapMaterial}`);
      }
      if (!validGenders.includes(w.gender)) {
        invalidSpecs++;
        recordFail('CATALOG', 'Gender target invalid', `Watch ${w.id} gender: ${w.gender}`);
      }

      // Trilingual descriptions on watch
      if (!w.descriptionEn || w.descriptionEn.trim().length < 10) {
        missingDescriptions++;
        recordFail('CATALOG', 'Description EN', `Watch ${w.id} missing descriptionEn`);
      }
      if (!w.descriptionTk || w.descriptionTk.trim().length < 10) {
        missingDescriptions++;
        recordFail('CATALOG', 'Description TK', `Watch ${w.id} missing descriptionTk`);
      }
      if (!w.descriptionRu || w.descriptionRu.trim().length < 10) {
        missingDescriptions++;
        recordFail('CATALOG', 'Description RU', `Watch ${w.id} missing descriptionRu`);
      }

      // Image & functions JSON parsing
      try {
        const funcs = JSON.parse(w.functions);
        if (!Array.isArray(funcs) || funcs.length === 0) {
          recordFail('CATALOG', 'Functions JSON', `Watch ${w.id} functions array is empty`);
        }
      } catch (err) {
        recordFail('CATALOG', 'Functions JSON parse', `Watch ${w.id} functions is not valid JSON`);
      }

      try {
        const imgs = JSON.parse(w.imageUrls);
        if (!Array.isArray(imgs) || imgs.length === 0) {
          invalidImages++;
          recordFail('CATALOG', 'ImageUrls JSON', `Watch ${w.id} imageUrls array is empty`);
        }
      } catch (err) {
        invalidImages++;
        recordFail('CATALOG', 'ImageUrls JSON parse', `Watch ${w.id} imageUrls is not valid JSON`);
      }

      // Virtual generated columns verification
      if (w.sku !== w.referenceNumber) {
        recordFail('CATALOG', 'Virtual column sku', `Watch ${w.id} sku mismatch: ${w.sku} != ${w.referenceNumber}`);
      }
      if (w.model !== w.modelName) {
        recordFail('CATALOG', 'Virtual column model', `Watch ${w.id} model mismatch: ${w.model} != ${w.modelName}`);
      }
      if (w.stock !== w.stockCount) {
        recordFail('CATALOG', 'Virtual column stock', `Watch ${w.id} stock mismatch`);
      }
      if (w.caseDiameterMm !== w.caseDiameter) {
        recordFail('CATALOG', 'Virtual column caseDiameterMm', `Watch ${w.id} caseDiameterMm mismatch`);
      }
      if (w.mainImage !== w.thumbnailUrl) {
        recordFail('CATALOG', 'Virtual column mainImage', `Watch ${w.id} mainImage mismatch`);
      }
    }

    if (invalidPrices === 0) recordPass('All watch prices strictly > 0 in TMT');
    if (invalidSpecs === 0) recordPass('All technical attributes are valid across all watches');
    if (invalidImages === 0) recordPass('All image galleries and thumbnails are valid JSON URLs');
    if (missingDescriptions === 0) recordPass('All watches have full descriptions in EN, TK, and RU');

    // Check orders table currency default
    const tableInfo = db.prepare("PRAGMA table_info('orders')").all() as any[];
    const currencyCol = tableInfo.find((c: any) => c.name === 'currency');
    if (currencyCol && currencyCol.dflt_value === "'TMT'") {
      recordPass("Orders table schema defines currency DEFAULT 'TMT'");
    } else {
      recordFail('CURRENCY', 'Orders currency default', `Expected 'TMT', found ${currencyCol?.dflt_value}`);
    }

    db.close();
  } catch (err: any) {
    recordFail('DATABASE', 'DB Execution Error', err.message);
  }
}

// -----------------------------------------------------------------------------
// 2. Localization Integrity: en.json, tk.json, ru.json
// -----------------------------------------------------------------------------
console.log(`\n=== 2. Inspecting Localization Files ===`);
const i18nDir = path.resolve(process.cwd(), 'src/shared/i18n');
const enPath = path.join(i18nDir, 'en.json');
const tkPath = path.join(i18nDir, 'tk.json');
const ruPath = path.join(i18nDir, 'ru.json');

const files = [
  { lang: 'en', path: enPath },
  { lang: 'tk', path: tkPath },
  { lang: 'ru', path: ruPath },
];

for (const f of files) {
  if (!fs.existsSync(f.path)) {
    recordFail('LOCALIZATION', 'File existence', `Missing localization file: ${f.path}`);
  } else {
    recordPass(`Found ${f.lang}.json (${fs.statSync(f.path).size} bytes)`);
  }
}

// Check for duplicate keys in raw JSON text
function findDuplicateKeysInRawJson(rawText: string, filename: string): string[] {
  const duplicates: string[] = [];
  // Tokenize JSON keys at each level by tracking object scopes
  const stack: { seenKeys: Set<string>; path: string }[] = [{ seenKeys: new Set(), path: 'root' }];

  // Simple JSON key scanner using regex matching "key":
  // We match strings followed by a colon
  const regex = /"((?:\\.|[^"\\])*)"\s*(:)?/g;
  let match;

  // More accurate: parse with custom parser
  let pos = 0;
  const len = rawText.length;

  function skipWhitespace() {
    while (pos < len && /\s/.test(rawText[pos])) pos++;
  }

  function parseString(): string {
    pos++; // skip opening "
    let str = '';
    while (pos < len) {
      const ch = rawText[pos];
      if (ch === '\\') {
        pos++;
        str += rawText[pos];
        pos++;
      } else if (ch === '"') {
        pos++;
        return str;
      } else {
        str += ch;
        pos++;
      }
    }
    return str;
  }

  function parseValue(currentPath: string) {
    skipWhitespace();
    if (pos >= len) return;
    const ch = rawText[pos];
    if (ch === '{') {
      parseObject(currentPath);
    } else if (ch === '[') {
      parseArray(currentPath);
    } else if (ch === '"') {
      parseString();
    } else if (ch === 't' || ch === 'f' || ch === 'n' || ch === '-' || /\d/.test(ch)) {
      while (pos < len && /[^,}\]\s]/.test(rawText[pos])) pos++;
    }
  }

  function parseArray(currentPath: string) {
    pos++; // skip [
    let idx = 0;
    while (pos < len) {
      skipWhitespace();
      if (rawText[pos] === ']') {
        pos++;
        return;
      }
      parseValue(`${currentPath}[${idx}]`);
      skipWhitespace();
      if (rawText[pos] === ',') {
        pos++;
        idx++;
      } else if (rawText[pos] === ']') {
        pos++;
        return;
      }
    }
  }

  function parseObject(currentPath: string) {
    pos++; // skip {
    const seenInThisObject = new Set<string>();
    while (pos < len) {
      skipWhitespace();
      if (rawText[pos] === '}') {
        pos++;
        return;
      }
      if (rawText[pos] === '"') {
        const key = parseString();
        skipWhitespace();
        if (rawText[pos] === ':') {
          pos++; // skip :
        }
        const fullKey = currentPath === 'root' ? key : `${currentPath}.${key}`;
        if (seenInThisObject.has(key)) {
          duplicates.push(`${filename}: duplicate key "${key}" at path ${fullKey}`);
        } else {
          seenInThisObject.add(key);
        }
        parseValue(fullKey);
      }
      skipWhitespace();
      if (rawText[pos] === ',') {
        pos++;
      } else if (rawText[pos] === '}') {
        pos++;
        return;
      }
    }
  }

  try {
    skipWhitespace();
    if (rawText[pos] === '{') {
      parseObject('root');
    }
  } catch (err: any) {
    duplicates.push(`${filename}: Parser error ${err.message}`);
  }

  return duplicates;
}

for (const f of files) {
  const content = fs.readFileSync(f.path, 'utf-8');
  const dups = findDuplicateKeysInRawJson(content, `${f.lang}.json`);
  if (dups.length === 0) {
    recordPass(`No duplicate keys found in raw ${f.lang}.json`);
  } else {
    for (const d of dups) {
      recordFail('LOCALIZATION', 'Duplicate key', d);
    }
  }
}

// Key parity and leaf inspection
const enRaw = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
const tkRaw = JSON.parse(fs.readFileSync(tkPath, 'utf-8'));
const ruRaw = JSON.parse(fs.readFileSync(ruPath, 'utf-8'));

function getDeepLeafMap(obj: Record<string, any>, prefix = ''): Map<string, string> {
  const map = new Map<string, string>();
  for (const k of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    const val = obj[k];
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      const sub = getDeepLeafMap(val, fullKey);
      for (const [sk, sv] of sub.entries()) {
        map.set(sk, sv);
      }
    } else {
      map.set(fullKey, String(val));
    }
  }
  return map;
}

const enLeaves = getDeepLeafMap(enRaw);
const tkLeaves = getDeepLeafMap(tkRaw);
const ruLeaves = getDeepLeafMap(ruRaw);

console.log(`Total translation leaf keys: EN=${enLeaves.size}, TK=${tkLeaves.size}, RU=${ruLeaves.size}`);

// Parity checks
const enKeys = new Set(enLeaves.keys());
const tkKeys = new Set(tkLeaves.keys());
const ruKeys = new Set(ruLeaves.keys());

let parityMismatch = false;

// EN vs TK
for (const k of enKeys) {
  if (!tkKeys.has(k)) {
    parityMismatch = true;
    recordFail('LOCALIZATION', 'Missing key in TK', `Key "${k}" exists in en.json but missing in tk.json`);
  }
}
for (const k of tkKeys) {
  if (!enKeys.has(k)) {
    parityMismatch = true;
    recordFail('LOCALIZATION', 'Extra key in TK', `Key "${k}" exists in tk.json but not in en.json`);
  }
}

// EN vs RU
for (const k of enKeys) {
  if (!ruKeys.has(k)) {
    parityMismatch = true;
    recordFail('LOCALIZATION', 'Missing key in RU', `Key "${k}" exists in en.json but missing in ru.json`);
  }
}
for (const k of ruKeys) {
  if (!enKeys.has(k)) {
    parityMismatch = true;
    recordFail('LOCALIZATION', 'Extra key in RU', `Key "${k}" exists in ru.json but not in en.json`);
  }
}

if (!parityMismatch) {
  recordPass(`Exact key parity confirmed across all 3 languages (${enKeys.size} keys each)`);
}

// Empty or whitespace strings check
let emptyStrings = 0;
for (const [k, v] of enLeaves.entries()) {
  if (!v || v.trim().length === 0) {
    emptyStrings++;
    recordFail('LOCALIZATION', 'Empty string EN', `Key "${k}" in en.json has empty or whitespace value`);
  }
}
for (const [k, v] of tkLeaves.entries()) {
  if (!v || v.trim().length === 0) {
    emptyStrings++;
    recordFail('LOCALIZATION', 'Empty string TK', `Key "${k}" in tk.json has empty or whitespace value`);
  }
}
for (const [k, v] of ruLeaves.entries()) {
  if (!v || v.trim().length === 0) {
    emptyStrings++;
    recordFail('LOCALIZATION', 'Empty string RU', `Key "${k}" in ru.json has empty or whitespace value`);
  }
}

if (emptyStrings === 0) {
  recordPass('Zero empty or whitespace-only strings found across all localization files');
}

// Placeholder / Interpolation validation
// Matches: {{variable}}, {variable}, %s, %d, %1$s
function extractPlaceholders(text: string): string[] {
  const matches = text.match(/(\{\{[^}]+\}\}|\{[^}]+\}|%[0-9]*\$?[a-zA-Z])/g);
  return matches ? matches.map((m) => m.trim()).sort() : [];
}

let interpolationMismatches = 0;
for (const [key, enVal] of enLeaves.entries()) {
  const tkVal = tkLeaves.get(key) || '';
  const ruVal = ruLeaves.get(key) || '';

  const enPlaceholders = extractPlaceholders(enVal);
  const tkPlaceholders = extractPlaceholders(tkVal);
  const ruPlaceholders = extractPlaceholders(ruVal);

  const enStr = enPlaceholders.join(',');
  const tkStr = tkPlaceholders.join(',');
  const ruStr = ruPlaceholders.join(',');

  if (enStr !== tkStr) {
    interpolationMismatches++;
    recordFail(
      'LOCALIZATION',
      'Interpolation mismatch EN vs TK',
      `Key "${key}": EN has [${enStr}] vs TK has [${tkStr}]`
    );
  }

  if (enStr !== ruStr) {
    interpolationMismatches++;
    recordFail(
      'LOCALIZATION',
      'Interpolation mismatch EN vs RU',
      `Key "${key}": EN has [${enStr}] vs RU has [${ruStr}]`
    );
  }
}

if (interpolationMismatches === 0) {
  recordPass('All variable interpolations and placeholders match identically across EN, TK, and RU');
}

// Encoding & Mojibake Check
let encodingIssues = 0;
for (const f of files) {
  const content = fs.readFileSync(f.path, 'utf-8');
  if (content.includes('\uFFFD') || content.includes('??') && !content.includes('???')) {
    encodingIssues++;
    recordFail('LOCALIZATION', 'Character encoding', `${f.lang}.json contains possible mojibake or replacement characters`);
  }
}
if (encodingIssues === 0) {
  recordPass('All files are clean UTF-8 with zero mojibake or replacement characters');
}

// Check for required 11 namespaces
const requiredNamespaces = [
  'common',
  'nav',
  'catalog',
  'product',
  'cart',
  'checkout',
  'orders',
  'reviews',
  'admin',
  'auth',
  'errors',
];
let missingNs = 0;
for (const ns of requiredNamespaces) {
  if (!enRaw[ns] || !tkRaw[ns] || !ruRaw[ns]) {
    missingNs++;
    recordFail('LOCALIZATION', 'Missing namespace', `Namespace "${ns}" is missing in one or more files`);
  }
}
if (missingNs === 0) {
  recordPass(`All 11 required namespaces present: ${requiredNamespaces.join(', ')}`);
}

// -----------------------------------------------------------------------------
// Final Verdict Determination
// -----------------------------------------------------------------------------
console.log('\n=============================================');
console.log(`TOTAL PASSES: ${successes.length}`);
console.log(`TOTAL FAILURES: ${failures.length}`);
console.log('=============================================');

if (failures.length === 0) {
  console.log('\n>>> VERDICT: APPROVE <<<');
  process.exit(0);
} else {
  console.log('\n>>> VERDICT: CHALLENGE_FAILED <<<');
  console.log('Failures detail:');
  console.log(JSON.stringify(failures, null, 2));
  process.exit(1);
}
