'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage, tick } = require('../helpers/dom');
// Ids: editor.close.save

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

test('close saves pending edits and hands the host the text to render', async () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText('kept\n');
  assert.strictEqual(await s.ed.close(), 'saved');
  assert.deepStrictEqual(s.writes, [[PATH, 'kept\n']]);
  assert.strictEqual(s.log[s.log.length - 1], 'exit:"kept\\n"');
});

test('close after a failed write hands back the last saved text, not the buffer', async () => {
  const s = setup({ failWrite: 'disk full' });
  s.ed.open(PATH, SRC);
  s.typeText('never landed\n');
  assert.strictEqual(await s.ed.close(), 'error');
  assert.strictEqual(s.log[s.log.length - 1], 'exit:' + JSON.stringify(SRC),
    'the host must not re-render content that was never saved');
});

test('close({discard:true}) throws the edits away', async () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText('gone\n');
  assert.strictEqual(await s.ed.close({ discard: true }), 'closed');
  assert.deepStrictEqual(s.writes, []);
});

test('toggle opens, then closes; a clean close reports closed, a dirty one reports the save', async () => {
  const s = setup();
  assert.strictEqual(await s.ed.toggle(PATH, SRC), 'opened');
  assert.strictEqual(s.ed.isEditing(), true);
  assert.strictEqual(await s.ed.toggle(), 'closed', 'nothing pending, so no save was attempted');
  assert.strictEqual(s.ed.isEditing(), false);
  assert.deepStrictEqual(s.writes, []);

  await s.ed.toggle(PATH, SRC);
  s.typeText('edited\n');
  assert.strictEqual(await s.ed.toggle(), 'saved');
  assert.deepStrictEqual(s.writes, [[PATH, 'edited\n']]);
});

test('save and close are inert when not editing', async () => {
  const s = setup();
  assert.strictEqual(await s.ed.save(), 'idle');
  assert.strictEqual(await s.ed.close(), 'idle');
  s.ed.cancel();
  assert.deepStrictEqual(s.log, []);
});

test('setSource adopts an outside write and clears the dirty flag', () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.typeText('local\n');
  s.ed.setSource('from elsewhere\n');
  assert.strictEqual(s.ta.value, 'from elsewhere\n');
  assert.strictEqual(s.ed.isDirty(), false);
});

test('destroy unhooks the listeners', () => {
  const s = setup();
  s.ed.open(PATH, SRC);
  s.ed.destroy();
  s.typeText('after destroy');
  assert.strictEqual(s.ed.isDirty(), false, 'input no longer tracked');
  assert.ok(!s.ta.classList.contains('md-editor-source'));
});

test('autofocus:false leaves focus where it was', () => {
  const s = setup({ config: { autofocus: false } });
  s.ed.open(PATH, SRC);
  assert.notStrictEqual(s.p.document.activeElement, s.ta);
});
