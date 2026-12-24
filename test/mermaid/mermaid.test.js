'use strict';

/* Its own file: configure() writes to module-level state that cannot be
   cleared, so a mermaid stand-in installed here would leak into any other test
   sharing the process. node --test gives each file its own. */
// Ids: mermaid.render.error, mermaid.render.src

const test = require('node:test');
const assert = require('node:assert');
const { makePage } = require('../helpers/dom');

const MdEditor = require('../../src/index');

// Behaves the way the real mermaid does on a diagram it cannot parse: it still
// DRAWS the error, into a scratch element it appends to <body> as 'd' + the
// render id, and only then throws.
function failingMermaid(doc) {
  return {
    initialize() {},
    async render(id) {
      const scratch = doc.createElement('div');
      scratch.id = 'd' + id;
      scratch.textContent = 'Syntax error in text';
      doc.body.appendChild(scratch);
      throw new Error('Parse error on line 2');
    },
  };
}

function setup() {
  const p = makePage();
  MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough, mermaid: failingMermaid(p.document) });
  return p;
}

test('a diagram that fails to parse leaves no error graphic behind', async () => {
  const p = setup();
  await MdEditor.mount(p.content, '```mermaid\nnot a diagram\n```\n', { idSeed: 1 });
  assert.strictEqual(p.document.querySelectorAll('[id^="dmmd-"]').length, 0, 'scratch element removed');
  assert.ok(!p.document.body.textContent.includes('Syntax error in text'), 'error graphic gone from the page');
});

// The case that surfaced it: the error was stranded on <body> by one file and
// then sat on top of every file opened afterwards, including files holding no
// diagram at all — which never reached the render loop to clean anything up.
test('opening a document with no diagram clears a stranded error graphic', async () => {
  const p = setup();
  const stray = p.document.createElement('div');
  stray.id = 'dmmd-0-123';
  stray.textContent = 'Syntax error in text';
  p.document.body.appendChild(stray);

  await MdEditor.mount(p.content, '# Just text\n\nno diagrams here\n', {});
  assert.strictEqual(p.document.querySelectorAll('[id^="dmmd-"]').length, 0, 'stray swept');
});

test('an element the host owns is never swept', async () => {
  const p = setup();
  const mine = p.document.createElement('div');
  mine.id = 'dashboard';
  p.document.body.appendChild(mine);
  await MdEditor.mount(p.content, '# Text\n', {});
  assert.ok(p.document.getElementById('dashboard'), 'host element untouched');
});

test('ER diagrams, and only ER diagrams, get the larger font', () => {
  const { withErFont } = require('../../src/features/mermaid/mermaid');
  assert.match(withErFont('erDiagram\n  A ||--o{ B : has'), /^%%\{init: \{"fontSize": 42, "themeVariables": \{"fontSize": "42px"\}.*\nerDiagram/);
  assert.strictEqual(withErFont('flowchart LR\n  a --> b'), 'flowchart LR\n  a --> b');
  const fm = withErFont('---\ntitle: T\n---\nerDiagram\n  A');
  assert.ok(fm.startsWith('---\ntitle: T\n---\n%%{init:'), 'directive goes after frontmatter');
  assert.ok(withErFont('%% note\nerDiagram\n  A').startsWith('%%{init:'), 'leading comment still ER');
});

test('mermaid defaults to strict securityLevel', () => {
  assert.strictEqual(MdEditor.features.mermaid.INIT.securityLevel, 'strict');
});

test('inline mermaid zoom attaches window listeners only while dragging', () => {
  const p = makePage();
  p.content.innerHTML = '<div class="mermaid-wrapper"><div class="mermaid"><svg></svg></div></div>';
  p.content.querySelectorAll('div'); // warm jsdom's internal selector engine before spying
  const active = new Map();
  const origAdd = p.window.addEventListener.bind(p.window);
  const origRem = p.window.removeEventListener.bind(p.window);
  p.window.addEventListener = (type, fn, opts) => {
    active.set(type, (active.get(type) || 0) + 1);
    return origAdd(type, fn, opts);
  };
  p.window.removeEventListener = (type, fn, opts) => {
    active.set(type, Math.max(0, (active.get(type) || 0) - 1));
    return origRem(type, fn, opts);
  };
  MdEditor.features.mermaidZoom.init(p.content, {});
  assert.strictEqual(active.get('mousemove') || 0, 0, 'no idle mousemove listener');
  assert.strictEqual(active.get('mouseup') || 0, 0, 'no idle mouseup listener');

  const wrap = p.content.querySelector('.mermaid-wrapper');
  wrap.dispatchEvent(new p.window.MouseEvent('mousedown', { clientX: 10, clientY: 10, bubbles: true }));
  assert.strictEqual(active.get('mousemove'), 1, 'mousemove attached during drag');
  assert.strictEqual(active.get('mouseup'), 1, 'mouseup attached during drag');
  p.window.dispatchEvent(new p.window.MouseEvent('mouseup', { bubbles: true }));
  assert.strictEqual(active.get('mousemove'), 0, 'mousemove removed after drag');
  assert.strictEqual(active.get('mouseup'), 0, 'mouseup removed after drag');
});

// Behaves like the real mermaid on the way through: it draws into a scratch
// element on <body>, waits, and needs that element to still be there.
test('two documents rendering at once keep each other\'s scratch element', async () => {
  const p = makePage();
  const ids = [];
  MdEditor.configure({
    marked: require('marked'),
    dompurify: require('../helpers/purify').passthrough,
    mermaid: {
      initialize() {},
      async render(id) {
        ids.push(id);
        const scratch = p.document.createElement('div');
        scratch.id = 'd' + id;
        p.document.body.appendChild(scratch);
        await new Promise((r) => setTimeout(r, 5));
        if (!scratch.isConnected) throw new Error('scratch removed mid-draw');
        return { svg: '<svg></svg>' };
      },
    },
  });
  const other = p.document.createElement('div');
  p.document.body.appendChild(other);
  const src = '```mermaid\nflowchart LR\n  a --> b\n```\n';
  const first = MdEditor.mount(p.content, src, {});
  await new Promise((r) => setTimeout(r, 1));
  await Promise.all([first, MdEditor.mount(other, src, {})]);
  assert.strictEqual(p.document.querySelectorAll('.mermaid svg').length, 2, 'both drawn');
  assert.strictEqual(new Set(ids).size, 2, 'ids are unique');
  assert.strictEqual(p.document.querySelectorAll('[id^="dmmd-"]').length, 0, 'nothing left behind');
});

// dcoder's file drawer flips to its diff view while the diagrams are still
// drawing one by one: the document is taken off the page, then comes back.
test('every diagram is drawn when the document is taken off the page mid-draw', async () => {
  const p = makePage();
  let drawn = 0;
  const slow = { initialize() {}, async render(id) { await new Promise((r) => setTimeout(r, 5)); drawn++; return { svg: '<svg id="' + id + '"></svg>' }; } };
  MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough, mermaid: slow });
  const fence = '```mermaid\ngraph TD\n  A-->B\n```\n\n';
  const done = MdEditor.mount(p.content, fence + fence + fence, { idSeed: 7, mermaidZoom: false });
  setTimeout(() => p.content.remove(), 7);
  await done;
  assert.strictEqual(drawn, 3);
  assert.strictEqual(p.content.querySelectorAll('.mermaid-wrapper').length, 3);
});

// Real mermaid fails on a last line "class a b" that has no newline after it.
test('the diagram source handed to mermaid ends with a newline', async () => {
  const p = makePage();
  const seen = [];
  const mermaid = { initialize() {}, async render(_id, src) { seen.push(src); return { svg: '<svg></svg>' }; } };
  MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough, mermaid });
  await MdEditor.mount(p.content, '```mermaid\nflowchart LR\n  a --> b\n  class a x\n```\n', { idSeed: 1 });
  assert.deepStrictEqual(seen, ['flowchart LR\n  a --> b\n  class a x\n']);
});
