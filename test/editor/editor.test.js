'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage, tick } = require('../helpers/dom');
// Ids: editor.open.dirty

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

const PATH = '/docs/guide.md';
const SRC = '# Title\n\nbody\n';

// A textarea plus a recording adapter and callback log, which is all the host
// surface the editor actually touches.
function setup(opts) {
  const p = makePage();
  const ta = p.document.createElement('textarea');
  p.document.body.appendChild(ta);
  const log = [];
  const writes = [];
  const adapter = MdEditor.createAdapter({
    writeFile: async (path, text) => {
      if (opts && opts.failWrite) throw new Error(opts.failWrite);
      writes.push([path, text]);
    },
  });
  const ed = MdEditor.createEditor(Object.assign({
    textarea: ta, adapter,
    onDirty: (d) => log.push('dirty:' + d),
    onSaved: () => log.push('saved'),
    onError: (m) => log.push('error:' + m),
    onStateChange: (on) => log.push('editing:' + on),
    onExit: (s) => log.push('exit:' + JSON.stringify(s)),
  }, opts && opts.config));
  const key = (k, mods) => {
    const e = new p.window.KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, mods));
    ta.dispatchEvent(e);
    return e;
  };
  const typeText = (v) => {
    ta.value = v;
    ta.dispatchEvent(new p.window.Event('input', { bubbles: true }));
  };
  return { p, ta, ed, log, writes, key, typeText };
}

test('createEditor requires a textarea', () => {
  assert.throws(() => MdEditor.createEditor({}), /needs a \{ textarea \}/);
});

test('open loads the source, marks it clean, focuses, and adds the style class', () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  assert.strictEqual(s.ta.value, SRC);
  assert.strictEqual(s.ed.isEditing(), true);
  assert.strictEqual(s.ed.isDirty(), false);
  assert.strictEqual(s.p.document.activeElement, s.ta, 'focused so Esc and Cmd+S are live at once');
  assert.ok(s.ta.classList.contains('md-editor-source'));
  assert.deepStrictEqual(s.log, ['editing:true']);
});

test('editing marks dirty, and reverting to the saved text clears it again', () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText(SRC + 'more');
  assert.strictEqual(s.ed.isDirty(), true);
  s.typeText(SRC);
  assert.strictEqual(s.ed.isDirty(), false, 'undoing back to disk is not a pending change');
  assert.deepStrictEqual(s.log, ['editing:true', 'dirty:true', 'dirty:false']);
});

test('save writes through the adapter and reports saved', async () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText('changed\n');
  assert.strictEqual(await s.ed.save(), 'saved');
  assert.deepStrictEqual(s.writes, [[PATH, 'changed\n']]);
  assert.strictEqual(s.ed.source(), 'changed\n', 'disk state advanced');
  assert.strictEqual(s.ed.isDirty(), false);
});

test('saving an unchanged buffer writes nothing', async () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  assert.strictEqual(await s.ed.save(), 'unchanged');
  assert.deepStrictEqual(s.writes, [], 'no write, so no pointless mtime bump');
});

test('a failed write does NOT advance the believed disk state', async () => {
  const s = setup({ failWrite: 'EACCES: permission denied' });
  s.ed.open(PATH, SRC);
  s.typeText('unsaved edit\n');
  assert.strictEqual(await s.ed.save(), 'error');
  assert.strictEqual(s.ed.source(), SRC, 'still the last text actually on disk');
  assert.strictEqual(s.ed.isDirty(), true, 'and still pending');
  assert.ok(s.log.some((l) => l.startsWith('error:EACCES')));
});

test('a long error message is truncated before it reaches the host', async () => {
  const s = setup({ failWrite: 'x'.repeat(400) });
  s.ed.open(PATH, SRC);
  s.typeText('y');
  await s.ed.save();
  const err = s.log.find((l) => l.startsWith('error:'));
  assert.ok(err.length < 140, 'got ' + err.length + ' chars');
  assert.ok(err.endsWith('…'));
});

test('the default adapter refuses to save rather than pretending to', async () => {
  const p = makePage();
  const ta = p.document.createElement('textarea');
  p.document.body.appendChild(ta);
  const errs = [];
  const ed = MdEditor.createEditor({ textarea: ta, onError: (m) => errs.push(m) });
  ed.open(PATH, SRC);
  ta.value = 'x';
  assert.strictEqual(await ed.save(), 'error');
  assert.match(errs[0], /read-only/);
});

test('Cmd+S and Ctrl+S both save; Escape discards', async () => {
  for (const mods of [{ metaKey: true }, { ctrlKey: true }]) {
    const s = setup();
    s.ed.open(PATH, SRC);
    s.typeText('edited\n');
    const e = s.key('s', mods);
    assert.strictEqual(e.defaultPrevented, true, 'the browser Save dialog is suppressed');
    await tick();
    assert.deepStrictEqual(s.writes, [[PATH, 'edited\n']]);
  }
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText('edited\n');
  s.key('Escape');
  assert.strictEqual(s.ed.isEditing(), false);
  assert.deepStrictEqual(s.writes, [], 'Escape does not write');
  assert.strictEqual(s.ta.value, SRC, 'buffer restored to the saved text');
});
