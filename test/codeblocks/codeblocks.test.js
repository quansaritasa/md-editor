'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage, stubClipboard, tick } = require('../helpers/dom');
// Ids: codeblocks.copy.buttons, codeblocks.copy.full, codeblocks.highlight.skip

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

const DOC = '/docs/guide.md';

test('Copy puts the block text on the clipboard, minus its trailing newline', async () => {
  const p = makePage();
  const clip = stubClipboard(p.window);
  await MdEditor.mount(p.content, '```js\nconst x = 1;\n```\n', {});
  const btn = p.content.querySelector('.md-code-copy-btn');
  btn.click();
  await tick();
  assert.deepStrictEqual(clip, ['const x = 1;']);
  assert.strictEqual(btn.textContent, 'Copied');
});

test('a rejected clipboard write reports failure rather than throwing', async () => {
  const p = makePage();
  stubClipboard(p.window, { fail: true });
  await MdEditor.mount(p.content, '```\nx\n```\n', {});
  const btn = p.content.querySelector('.md-code-copy-btn');
  btn.click();
  await tick();
  assert.strictEqual(btn.textContent, 'Copy failed');
});

test('Copy Full splices the sidecar prompt around the code', async () => {
  const p = makePage();
  const clip = stubClipboard(p.window);
  const adapter = MdEditor.createAdapter({ readInject: () => ({ pre: 'BEFORE\n', post: '\nAFTER' }) });
  await MdEditor.mount(p.content, '```\nbody\n```\n', { docPath: DOC, adapter });
  await tick();
  const full = p.content.querySelector('.md-code-full-btn');
  assert.strictEqual(full.style.display, '', 'button revealed when a sidecar exists');
  full.click();
  await tick();
  assert.deepStrictEqual(clip, ['BEFORE\n\nbody\n\nAFTER']);
});

test('Copy Full stays hidden when no sidecar is on disk', async () => {
  const p = makePage();
  stubClipboard(p.window);
  await MdEditor.mount(p.content, '```\nbody\n```\n', { docPath: DOC });
  await tick();
  assert.strictEqual(p.content.querySelector('.md-code-full-btn').style.display, 'none');
});

test('Wrap starts on and toggles', async () => {
  const p = makePage();
  await MdEditor.mount(p.content, '```\nx\n```\n', {});
  const btn = p.content.querySelector('.md-code-wrap-btn');
  const code = p.content.querySelector('pre code');
  assert.strictEqual(btn.textContent, 'Unwrap');
  assert.strictEqual(code.style.whiteSpace, 'pre-wrap');
  btn.click();
  assert.strictEqual(btn.textContent, 'Wrap');
  assert.strictEqual(code.style.whiteSpace, '');
});

test('code is only contenteditable when the host asks for it, from first focus', async () => {
  const focus = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.FocusEvent('focusin', { bubbles: true }));
  const ro = makePage();
  await MdEditor.mount(ro.content, '```\nx\n```\n', {});
  const roCode = ro.content.querySelector('pre code');
  focus(roCode);
  assert.strictEqual(roCode.getAttribute('contenteditable'), null);
  const rw = makePage();
  await MdEditor.mount(rw.content, '```\nx\n```\n', { editableCode: true });
  const rwCode = rw.content.querySelector('pre code');
  assert.strictEqual(rwCode.getAttribute('tabindex'), '0');
  assert.strictEqual(rwCode.getAttribute('contenteditable'), null);
  focus(rwCode);
  assert.strictEqual(rwCode.getAttribute('contenteditable'), 'true');
});

test('codeBlocks.highlight highlights non-mermaid blocks, skips mermaid, and keeps the mermaid alias', async () => {
  const p = makePage();
  const seen = [];
  const prev = globalThis.hljs;
  globalThis.hljs = { highlightElement: (el) => { seen.push(el.className); } };
  try {
    await MdEditor.mount(p.content, '```js\nconst a = 1;\n```\n\n```mermaid\ngraph TD\n  A-->B\n```\n', {
      mermaid: false, highlight: false,
    });
    assert.strictEqual(MdEditor.features.codeBlocks.highlight(p.content), 1);
    assert.deepStrictEqual(seen, ['language-js']);
    assert.strictEqual(MdEditor.features.mermaid.highlight, MdEditor.features.codeBlocks.highlight);
  } finally {
    if (prev === undefined) delete globalThis.hljs;
    else globalThis.hljs = prev;
  }
});
