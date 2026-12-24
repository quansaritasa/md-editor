'use strict';

// Ids: structure.layers.imports
const test = require('node:test');
const assert = require('node:assert');
const { codeFiles, requiresOf, bareRequiresOf, layerOf, featureOf } = require('./scan');

const files = codeFiles('src');
const edges = [];
for (const f of files) for (const t of requiresOf(f)) edges.push([f, t]);

// Allow-list matching docs/structure.md: every src import must stay within its
// permitted downward dependencies, and features never import each other.
function allowed(from, to) {
  if (from === 'src/index.js') return true;
  if (from === 'src/deps.js' || from === 'src/adapter.js') return false;
  if (from === 'src/build.js') return to === 'src/deps.js' || layerOf(to) === 'render';
  if (from === 'src/mount.js') {
    return to === 'src/build.js' || to === 'src/adapter.js' || to === 'src/deps.js'
      || layerOf(to) === 'features';
  }
  const layer = layerOf(from);
  if (layer === 'render') return to === 'src/deps.js' || layerOf(to) === 'render';
  if (layer === 'editor') return to === 'src/adapter.js' || layerOf(to) === 'editor';
  if (layer === 'theme') return layerOf(to) === 'theme';
  if (layer === 'features') {
    return to === 'src/deps.js' || to === 'src/adapter.js'
      || (layerOf(to) === 'features' && featureOf(from) === featureOf(to));
  }
  return false;
}

test('every src require follows the layer allow-list in docs/structure.md', () => {
  assert.ok(files.length > 0 && edges.length > 0);
  const bad = edges.filter(([f, t]) => !allowed(f, t)).map(([f, t]) => `${f} -> ${t}`);
  assert.deepStrictEqual(bad, []);
});

test('src never requires peer or third-party packages directly', () => {
  const bad = [];
  for (const f of files) {
    for (const pkg of bareRequiresOf(f)) bad.push(`${f} -> ${pkg}`);
  }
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
