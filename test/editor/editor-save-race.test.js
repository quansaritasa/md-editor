'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage, tick } = require('../helpers/dom');
const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });
// Ids: editor.save.race

const PATH = '/docs/guide.md';
const SRC = '# Title\n\nbody\n';

test('edits typed during an in-flight save keep the buffer dirty', async () => {
  const p = makePage();
  const ta = p.document.createElement('textarea');
  p.document.body.appendChild(ta);
  let releaseWrite;
  const writes = [];
  const adapter = MdEditor.createAdapter({
    writeFile: async (path, text) => {
      writes.push([path, text]);
      if (writes.length === 1) await new Promise((r) => { releaseWrite = r; });
    },
  });
  const ed = MdEditor.createEditor({ textarea: ta, adapter });
  ed.open(PATH, SRC);
  ta.value = 'v1';
  ta.dispatchEvent(new p.window.Event('input', { bubbles: true }));
  const saving = ed.save();
  // User keeps typing while writeFile('v1') is still pending.
  ta.value = 'v2';
  ta.dispatchEvent(new p.window.Event('input', { bubbles: true }));
  releaseWrite();
  assert.strictEqual(await saving, 'saved');
  assert.strictEqual(ed.isDirty(), true, 'still dirty because buffer moved past saved text');
  assert.strictEqual(await ed.close(), 'saved');
  assert.deepStrictEqual(writes, [[PATH, 'v1'], [PATH, 'v2']]);
});

test('opening a new file during an in-flight save does not clobber the new session', async () => {
  const p = makePage();
  const ta = p.document.createElement('textarea');
  p.document.body.appendChild(ta);
  let releaseWrite;
  const adapter = MdEditor.createAdapter({
    writeFile: () => new Promise((r) => { releaseWrite = r; }),
  });
  const ed = MdEditor.createEditor({ textarea: ta, adapter });
  ed.open('/a.md', 'old');
  ta.value = 'edited-a';
  ta.dispatchEvent(new p.window.Event('input', { bubbles: true }));
  const saving = ed.save();
  ed.open('/b.md', 'fresh-b');
  releaseWrite();
  assert.strictEqual(await saving, 'stale');
  assert.strictEqual(ed.source(), 'fresh-b');
  assert.strictEqual(ed.isDirty(), false);
});
