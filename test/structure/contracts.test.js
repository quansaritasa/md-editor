'use strict';

// Ids: structure.contracts.exports
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./scan');

const api = require('../../src/index');
const doc = fs.readFileSync(path.join(ROOT, 'docs/contracts.md'), 'utf8');
const dts = fs.readFileSync(path.join(ROOT, 'index.d.ts'), 'utf8');

const keys = [...Object.keys(api), ...Object.keys(api.features)];
const spans = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1].split('(')[0].trim());

function blockOf(src, name) {
  const m = new RegExp(`export const ${name}: \\{([\\s\\S]*?)\\n\\};`).exec(src);
  return m ? m[1] : '';
}

test('every export is a backticked identifier in docs/contracts.md', () => {
  const named = new Set(spans(doc));
  assert.deepStrictEqual(keys.filter((k) => !named.has(k)), []);
});

test('every identifier the contracts name is an export', () => {
  const firstCols = doc.split('\n')
    .filter((l) => l.startsWith('| `'))
    .map((l) => l.split('|')[1]);
  const para = doc.split(/^## /m).find((s) => s.startsWith('Features and pieces')) || '';
  const named = [...spans(firstCols.join(' ')), ...spans(para)].filter((n) => /^[A-Za-z]\w*$/.test(n));
  assert.ok(named.length > 0);
  assert.deepStrictEqual(named.filter((n) => !keys.includes(n)), []);
});

test('every runtime export and feature member is declared in index.d.ts', () => {
  const missing = [];
  for (const k of Object.keys(api)) {
    if (!new RegExp(`^export (?:const|function) ${k}\\b`, 'm').test(dts)) missing.push(k);
  }
  const featuresBlock = blockOf(dts, 'features');
  assert.ok(featuresBlock.length > 0, 'features block missing from index.d.ts');
  for (const [fk, mod] of Object.entries(api.features)) {
    const sub = new RegExp(`\\b${fk}: \\{([\\s\\S]*?)\\n  \\};`).exec(featuresBlock);
    if (!sub) { missing.push('features.' + fk); continue; }
    for (const member of Object.keys(mod)) {
      if (!new RegExp(`\\b${member}\\s*[:(<]`).test(sub[1])) missing.push(`features.${fk}.${member}`);
    }
  }
  for (const ns of ['parse', 'goodview', 'transform']) {
    const body = blockOf(dts, ns);
    for (const member of Object.keys(api[ns])) {
      if (!new RegExp(`\\b${member}\\s*[:(<]`).test(body)) missing.push(`${ns}.${member}`);
    }
  }
  assert.deepStrictEqual(missing, []);
});
