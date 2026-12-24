'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage } = require('../helpers/dom');
// Ids: outline.collapse.toggle

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });
const { collapse } = MdEditor.features;

const SECTIONED = '## One\n\ntext one\n\n## Two\n\ntext two\n\n### Two A\n\nnested\n';

async function withDoc(md, opts) {
  const p = makePage();
  await MdEditor.mount(p.content, md, Object.assign({ transforms: [] }, opts));
  return p;
}

/* ---------- section collapse ---------- */

test('a toggle is added per foldable h2, and none for an empty section', async () => {
  const p = await withDoc('## Full\n\nbody\n\n## Empty\n');
  assert.strictEqual(collapse.bind(p.content), 1);
  const hs = [...p.content.querySelectorAll('h2')];
  assert.ok(hs[0].querySelector('.sec-toggle'), 'section with a body gets one');
  assert.strictEqual(hs[1].querySelector('.sec-toggle'), null, 'trailing empty section does not');
});

test('binding twice does not add a second toggle', async () => {
  const p = await withDoc(SECTIONED);
  const first = collapse.bind(p.content);
  assert.strictEqual(collapse.bind(p.content), 0, 'second pass adds nothing');
  assert.strictEqual(p.content.querySelectorAll('.sec-toggle').length, first);
});

test('the toggle glyph stays out of h2.textContent', async () => {
  const p = await withDoc(SECTIONED);
  collapse.bind(p.content);
  assert.strictEqual(p.content.querySelector('h2').textContent.trim(), 'One');
});

test('clicking a toggle hides that section only', async () => {
  const p = await withDoc(SECTIONED);
  collapse.bind(p.content);
  const [h1, h2] = [...p.content.querySelectorAll('h2')];
  h1.querySelector('.sec-toggle').click();
  assert.strictEqual(h1.nextElementSibling.hidden, true);
  assert.strictEqual(h1.classList.contains('sec-collapsed'), true);
  assert.strictEqual(h2.nextElementSibling.hidden, false, 'the other section is untouched');
  h1.querySelector('.sec-toggle').click();
  assert.strictEqual(h1.nextElementSibling.hidden, false, 'and it folds back open');
});

test('an unwrapped run folds only up to the next heading', async () => {
  const p = await withDoc('## A\n\na1\n\n## B\n\nb1\n', { postprocess: false });
  assert.strictEqual(p.content.querySelector('section'), null, 'precondition: no wrappers');
  collapse.bind(p.content);
  const [a, b] = [...p.content.querySelectorAll('h2')];
  a.querySelector('.sec-toggle').click();
  assert.strictEqual(a.nextElementSibling.hidden, true);
  assert.strictEqual(b.hidden, false, 'the next heading is not swallowed');
});

test('revealCollapsedTarget unfolds the section holding a hidden element', async () => {
  const p = await withDoc(SECTIONED);
  collapse.bind(p.content);
  const h = [...p.content.querySelectorAll('h2')][1];
  h.querySelector('.sec-toggle').click();
  const nested = p.content.querySelector('h3');
  assert.strictEqual(nested.hidden, true);
  collapse.revealCollapsedTarget(nested);
  assert.strictEqual(nested.hidden, false);
});
