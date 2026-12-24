'use strict';

// Ids: structure.contracts.exports
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./scan');

const api = require('../../src/index');
const doc = fs.readFileSync(path.join(ROOT, 'docs/contracts.md'), 'utf8');

const keys = [...Object.keys(api), ...Object.keys(api.features)];
const spans = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1].split('(')[0].trim());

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
