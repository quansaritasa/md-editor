'use strict';

// Ids: structure.size.cap
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { codeFiles } = require('./scan');

const CAP = 12;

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
