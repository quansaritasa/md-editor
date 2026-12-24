'use strict';

// Ids: structure.layers.imports
const test = require('node:test');
const assert = require('node:assert');
const { codeFiles, requiresOf, layerOf } = require('./scan');

const files = codeFiles('src');
const edges = [];
for (const f of files) for (const t of requiresOf(f)) edges.push([f, t]);

const LOW = ['render', 'editor', 'theme'];

test('lower layers never require features or mount', () => {
  assert.ok(files.length > 0 && edges.length > 0);
  const bad = edges.filter(([f, t]) =>
    LOW.includes(layerOf(f)) && (layerOf(t) === 'features' || t === 'src/mount.js'));
  assert.deepStrictEqual(bad, []);
});

test('features never require mount or index', () => {
  const bad = edges.filter(([f, t]) =>
    layerOf(f) === 'features' && (t === 'src/mount.js' || t === 'src/index.js'));
  assert.deepStrictEqual(bad, []);
});

test('the src require graph has no cycle', () => {
  const adj = new Map(files.map((f) => [f, []]));
  for (const [f, t] of edges) adj.get(f).push(t);
  const state = new Map();
  const stack = [];
  let cycle = null;
  const visit = (n) => {
    if (cycle) return;
    state.set(n, 1);
    stack.push(n);
    for (const t of adj.get(n) || []) {
      if (state.get(t) === 1) { cycle = [...stack.slice(stack.indexOf(t)), t]; return; }
      if (!state.get(t)) visit(t);
    }
    stack.pop();
    state.set(n, 2);
  };
  for (const f of files) if (!state.get(f)) visit(f);
  assert.strictEqual(cycle, null, cycle && cycle.join(' -> '));
});
