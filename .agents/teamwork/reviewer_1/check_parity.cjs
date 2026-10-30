const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../../..');
const enPath = path.join(root, 'src/shared/i18n/en.json');
const tkPath = path.join(root, 'src/shared/i18n/tk.json');
const ruPath = path.join(root, 'src/shared/i18n/ru.json');

const enRaw = fs.readFileSync(enPath, 'utf8');
const tkRaw = fs.readFileSync(tkPath, 'utf8');
const ruRaw = fs.readFileSync(ruPath, 'utf8');

const en = JSON.parse(enRaw);
const tk = JSON.parse(tkRaw);
const ru = JSON.parse(ruRaw);

function flatten(obj, prefix = '') {
  let res = {};
  for (const k of Object.keys(obj)) {
    const full = prefix ? prefix + '.' + k : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      Object.assign(res, flatten(obj[k], full));
    } else {
      res[full] = String(obj[k]);
    }
  }
  return res;
}

const flatEn = flatten(en);
const flatTk = flatten(tk);
const flatRu = flatten(ru);

const enKeys = Object.keys(flatEn).sort();
const tkKeys = Object.keys(flatTk).sort();
const ruKeys = Object.keys(flatRu).sort();

console.log('En key count:', enKeys.length);
console.log('Tk key count:', tkKeys.length);
console.log('Ru key count:', ruKeys.length);

const missingInTk = enKeys.filter(k => !(k in flatTk));
const missingInRu = enKeys.filter(k => !(k in flatRu));
const extraInTk = tkKeys.filter(k => !(k in flatEn));
const extraInRu = ruKeys.filter(k => !(k in flatEn));

console.log('Missing in TK:', missingInTk);
console.log('Missing in RU:', missingInRu);
console.log('Extra in TK:', extraInTk);
console.log('Extra in RU:', extraInRu);

// Variable interpolation check
let interpErrors = [];
for (const k of enKeys) {
  const getVars = str => (str.match(/\{[a-zA-Z0-9_-]+\}/g) || []).sort().join(',');
  const enVars = getVars(flatEn[k]);
  const tkVars = getVars(flatTk[k]);
  const ruVars = getVars(flatRu[k]);
  if (enVars !== tkVars) {
    interpErrors.push(`Key ${k}: EN(${enVars}) != TK(${tkVars})`);
  }
  if (enVars !== ruVars) {
    interpErrors.push(`Key ${k}: EN(${enVars}) != RU(${ruVars})`);
  }
}
console.log('Interpolation mismatch errors count:', interpErrors.length);
if (interpErrors.length > 0) {
  console.log('Errors:', interpErrors);
}

// Check for empty values
const emptyEn = enKeys.filter(k => !flatEn[k].trim());
const emptyTk = tkKeys.filter(k => !flatTk[k].trim());
const emptyRu = ruKeys.filter(k => !flatRu[k].trim());
console.log('Empty values - EN:', emptyEn.length, 'TK:', emptyTk.length, 'RU:', emptyRu.length);

const tkDiacritics = (tkRaw.match(/[äçžňöşüýÄÇŽŇÖŞÜÝ]/g) || []).length;
const ruCyrillic = (ruRaw.match(/[а-яА-ЯёЁ]/g) || []).length;

console.log('Turkmen diacritics count in tk.json:', tkDiacritics);
console.log('Cyrillic characters count in ru.json:', ruCyrillic);

// Compare values: how many keys in tk are identical to en?
const identicalTkEn = enKeys.filter(k => flatEn[k].toLowerCase() === flatTk[k].toLowerCase() && isNaN(Number(flatEn[k])));
console.log('Identical non-numeric values between EN and TK count:', identicalTkEn.length);
if (identicalTkEn.length > 0) {
  console.log('Sample identical keys:', identicalTkEn.slice(0, 10).map(k => `${k}: ${flatEn[k]}`));
}
