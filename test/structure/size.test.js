'use strict';

// Ids: structure.size.cap
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, codeFiles } = require('./scan');

const CAP = 12;
const MAX_LINES = 200;

function overCap(root) {
  const count = new Map();
  for (const f of codeFiles(root)) {
    const d = path.dirname(f);
    count.set(d, (count.get(d) || 0) + 1);
  }
  assert.ok(count.size > 0);
  return [...count].filter(([, n]) => n > CAP).map(([d, n]) => `${d}: ${n}`);
}

test('no folder under src holds more than 12 code files', () => {
  assert.deepStrictEqual(overCap('src'), []);
});

test('no folder under test holds more than 12 code files', () => {
  assert.deepStrictEqual(overCap('test'), []);
});

test('no code file under src exceeds 200 lines', () => {
  const bad = [];
  for (const f of codeFiles('src')) {
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').length;
    if (lines > MAX_LINES) bad.push(`${f}: ${lines}`);
  }
  assert.deepStrictEqual(bad, []);
});
