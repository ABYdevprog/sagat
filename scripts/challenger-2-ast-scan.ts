import * as fs from 'node:fs';
import * as path from 'node:path';
import ts from 'typescript';

const storefrontFiles = [
  'src/client/components/Header.tsx',
  'src/client/components/Footer.tsx',
  'src/client/components/LanguageSwitcher.tsx',
  'src/client/components/CartDrawer.tsx',
  'src/client/components/FilterSidebar.tsx',
  'src/client/components/WatchCard.tsx',
  'src/client/components/SpecsTable.tsx',
  'src/client/components/ReviewList.tsx',
  'src/client/components/ReviewForm.tsx',
  'src/client/components/ImageGallery.tsx',
  'src/client/pages/HomePage.tsx',
  'src/client/pages/CatalogPage.tsx',
  'src/client/pages/ProductDetailPage.tsx',
  'src/client/pages/CartPage.tsx',
  'src/client/pages/CheckoutPage.tsx',
  'src/client/pages/OrderConfirmationPage.tsx',
  'src/client/pages/WishlistPage.tsx',
  'src/client/pages/ProfilePage.tsx',
  'src/client/pages/LoginPage.tsx',
  'src/client/pages/RegisterPage.tsx',
];

// Allowed literals (brands, units, symbols, proper nouns, emails, technical attributes)
const allowedSet = new Set([
  'SAGAT', 'Rolex', 'Omega', 'Cartier', 'Seiko', 'Grand Seiko', 'Tissot', 'Casio', 'Patek Philippe', 'Audemars Piguet',
  'TMT', 'USD', 'Ref.', 'mm', 'm', 'g', 'kg', '•', '©', '+', '-', '—', '/', ':', '%', '★', '☆',
  'Oystersteel', 'Sapphire', 'Automatic', 'Quartz',
  '&rarr;', '&larr;', 'concierge@sagat.tm', 'Sagat Watch Boutique.',
  'TK', 'RU', 'EN', 'TMT (m)',
]);

interface Finding {
  file: string;
  line: number;
  type: 'jsx-text' | 'jsx-attribute';
  content: string;
}

const findings: Finding[] = [];

for (const relPath of storefrontFiles) {
  const fullPath = path.resolve(process.cwd(), relPath);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, 'utf-8');

  const sourceFile = ts.createSourceFile(
    fullPath,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  function visit(node: ts.Node) {
    if (ts.isJsxText(node)) {
      const text = node.getText(sourceFile).trim();
      if (text.length > 2 && !allowedSet.has(text) && !/^[0-9\s.,+/%$€£\(\)\-_:•©–—&;*#|<>=\[\]]+$/.test(text)) {
        // If it contains English alphabetic words with 3+ letters
        if (/[a-zA-Z]{3,}/.test(text)) {
          const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
          findings.push({
            file: relPath,
            line: line + 1,
            type: 'jsx-text',
            content: text,
          });
        }
      }
    }

    if (ts.isJsxAttribute(node)) {
      const attrName = node.name.getText(sourceFile);
      // Check user-facing attributes like placeholder, title, aria-label, alt
      if (['placeholder', 'title', 'aria-label', 'alt'].includes(attrName)) {
        const init = node.initializer;
        if (init && ts.isStringLiteral(init)) {
          const val = init.text.trim();
          if (val.length > 2 && !allowedSet.has(val) && !/^[0-9\s.,+/%$€£\(\)\-_:•©–—&;*#|<>=\[\]]+$/.test(val)) {
            const { line } = sourceFile.getLineAndCharacterOfPosition(init.getStart());
            findings.push({
              file: relPath,
              line: line + 1,
              type: 'jsx-attribute',
              content: `${attrName}="${val}"`,
            });
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
}

console.log('--- AST SCAN FINDINGS ---');
console.log('Total potential untranslated items:', findings.length);
for (const f of findings) {
  console.log(`[${f.file}:${f.line}] (${f.type}) -> ${f.content}`);
}
