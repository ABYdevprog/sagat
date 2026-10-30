const fs = require('fs');
const path = require('path');

const en = JSON.parse(fs.readFileSync('src/shared/i18n/en.json', 'utf8'));
const tk = JSON.parse(fs.readFileSync('src/shared/i18n/tk.json', 'utf8'));
const ru = JSON.parse(fs.readFileSync('src/shared/i18n/ru.json', 'utf8'));

function getKeys(obj, prefix = '') {
  let res = [];
  for (const k of Object.keys(obj)) {
    const p = prefix ? prefix + '.' + k : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      res = res.concat(getKeys(obj[k], p));
    } else {
      res.push(p);
    }
  }
  return res;
}

const enKeys = new Set(getKeys(en));
const tkKeys = new Set(getKeys(tk));
const ruKeys = new Set(getKeys(ru));

console.log('--- DICTIONARY KEYS ---');
console.log('En:', enKeys.size, 'Tk:', tkKeys.size, 'Ru:', ruKeys.size);

function scanDir(dir) {
  let files = [];
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) files = files.concat(scanDir(full));
    else if (full.endsWith('.ts') || full.endsWith('.tsx')) files.push(full);
  }
  return files;
}

const clientFiles = scanDir('src/client');
console.log('\n--- SCANNING CLIENT FILES (' + clientFiles.length + ' files) ---');

const missingKeys = [];
const dynamicCalls = [];

for (const f of clientFiles) {
  const content = fs.readFileSync(f, 'utf8');

  // Regex for t('key') or t("key")
  const tRegex = /\bt\(\s*['"]([a-zA-Z0-9_\.]+)['"]/g;
  let m;
  while ((m = tRegex.exec(content)) !== null) {
    const key = m[1];
    const inEn = enKeys.has(key);
    const inTk = tkKeys.has(key);
    const inRu = ruKeys.has(key);
    if (!inEn || !inTk || !inRu) {
      missingKeys.push({
        file: f,
        key,
        missingIn: [
          !inEn ? 'en' : null,
          !inTk ? 'tk' : null,
          !inRu ? 'ru' : null,
        ].filter(Boolean)
      });
    }
  }

  // Regex for t(`template`)
  const templateRegex = /\bt\(\s*`([^`]+)`/g;
  while ((m = templateRegex.exec(content)) !== null) {
    dynamicCalls.push({ file: f, expr: m[1] });
  }
}

console.log('\nMissing Keys count:', missingKeys.length);
if (missingKeys.length > 0) {
  console.log('Missing Keys details:', JSON.stringify(missingKeys, null, 2));
}

console.log('\nDynamic calls count:', dynamicCalls.length);
if (dynamicCalls.length > 0) {
  console.log('Dynamic calls details:', JSON.stringify(dynamicCalls, null, 2));
}
