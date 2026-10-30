const fs = require('fs');

const en = JSON.parse(fs.readFileSync('src/shared/i18n/en.json', 'utf8'));
const tk = JSON.parse(fs.readFileSync('src/shared/i18n/tk.json', 'utf8'));
const ru = JSON.parse(fs.readFileSync('src/shared/i18n/ru.json', 'utf8'));

function getDeep(obj, pathStr) {
  return pathStr.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
}

const movements = ['AUTOMATIC', 'QUARTZ', 'MECHANICAL', 'SOLAR'];
const crystals = ['SAPPHIRE', 'MINERAL', 'HARDLEX', 'ACRYLIC'];
const straps = ['LEATHER', 'STEEL', 'TITANIUM', 'SILICONE', 'FABRIC'];
const categories = ['LUXURY', 'SPORTS', 'DRESS', 'DAILY'];
const orderStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

console.log('--- CHECKING DYNAMIC ENUM KEYS ---');

function checkKeys(prefix, list) {
  for (const item of list) {
    const key = `${prefix}.${item}`;
    const inEn = getDeep(en, key);
    const inTk = getDeep(tk, key);
    const inRu = getDeep(ru, key);
    if (!inEn || !inTk || !inRu) {
      console.log(`MISSING ENUM KEY: ${key} (en: ${!!inEn}, tk: ${!!inTk}, ru: ${!!inRu})`);
    } else {
      // console.log(`OK: ${key} -> TK: "${inTk}", RU: "${inRu}", EN: "${inEn}"`);
    }
  }
}

checkKeys('catalog.movements', movements);
checkKeys('catalog.crystals', crystals);
checkKeys('catalog.straps', straps);
checkKeys('catalog.categories', categories);
checkKeys('orders.statuses', orderStatuses);
console.log('Dynamic enum key verification complete.');
