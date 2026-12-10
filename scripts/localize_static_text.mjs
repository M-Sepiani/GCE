import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['src/App.tsx', 'src/TipsLearningPanel.tsx'];
const messages = {};

for (const relative of files) {
  const filename = path.join(root, relative);
  let source = fs.readFileSync(filename, 'utf8');
  const sf = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];
  function visit(node) {
    if (ts.isJsxText(node)) {
      const raw = node.text;
      const text = raw.replace(/\s+/g, ' ').trim();
      if (/[A-Za-z]{2}/.test(text) && !/[{}]/.test(text)) {
        messages[text] = text;
        const leading = raw.match(/^\s*/)?.[0] ?? '';
        const trailing = raw.match(/\s*$/)?.[0] ?? '';
        edits.push({start: node.getStart(sf), end: node.end, value: `${leading}{t(${JSON.stringify(text)}, ${relative.includes('TipsLearningPanel') ? 'language' : 'appLanguage'})}${trailing}`});
      }
    } else if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer) && ['aria-label', 'placeholder', 'title'].includes(node.name.getText(sf))) {
      const text = node.initializer.text;
      if (/[A-Za-z]{2}/.test(text)) {
        messages[text] = text;
        edits.push({start: node.initializer.getStart(sf), end: node.initializer.end, value: `{t(${JSON.stringify(text)}, ${relative.includes('TipsLearningPanel') ? 'language' : 'appLanguage'})}`});
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  edits.sort((a,b)=>b.start-a.start);
  for (const edit of edits) source = source.slice(0, edit.start) + edit.value + source.slice(edit.end);
  if (edits.length) {
    const importLine = "import { t } from './i18n';\n";
    source = importLine + source;
    fs.writeFileSync(filename, source, 'utf8');
  }
  console.log(`${relative}: ${edits.length} static text nodes`);
}

const keys = Object.fromEntries(Object.entries(messages).map(([text]) => [`m_${crypto.createHash('sha256').update(text).digest('hex').slice(0,12)}`, text]));
fs.writeFileSync(path.join(root, 'data/i18n/messages.en.json'), JSON.stringify({metadata:{language:'en',direction:'ltr'},messages:keys}, null, 2)+'\n', 'utf8');
