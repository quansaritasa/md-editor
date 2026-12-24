'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage } = require('../helpers/dom');
// Ids: theme.inset.measure, theme.files.tokens

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

function setup(page, extra) {
  const link = page.document.createElement('link');
  link.rel = 'stylesheet';
  link.id = 'doc-theme';
  page.document.head.appendChild(link);
  const t = MdEditor.createTheme(Object.assign({
    root: page.content, link, basePath: 'themes/', storagePrefix: 'test-',
  }, extra));
  return { t, link };
}

const layoutCss = (page) => {
  const el = page.document.getElementById('md-editor-layout');
  return el ? el.textContent : '';
};

/* ---- measureInset: hosts that show one <section> at a time ----
   jsdom lays nothing out, so these stub getBoundingClientRect: an element
   under a display:none ancestor reports 0, anything inside a section reports
   the padded column, and the root reports the pane. That is exactly the shape
   an EPUB reader has, where every chapter but the current one is hidden. */
function stubRects(page, rootEl, { root = 1197, column = 1125 } = {}) {
  page.window.Element.prototype.getBoundingClientRect = function () {
    const rect = (w) => ({ width: w, height: 0, top: 0, left: 0, right: w, bottom: 0, x: 0, y: 0 });
    for (let n = this; n && n.nodeType === 1; n = n.parentElement) {
      if (n.style && n.style.display === 'none') return rect(0);
    }
    if (this === rootEl) return rect(root);
    return rect(this.closest('section') ? column : 0);
  };
}

const twoChapters = (page, currentIndex) => {
  page.content.innerHTML = '';
  [0, 1].forEach((i) => {
    const sec = page.document.createElement('section');
    if (i !== currentIndex) sec.style.display = 'none';
    page.content.appendChild(sec);
  });
};

test('the inset is measured on a laid-out section, not on the first hidden one', () => {
  const p = makePage();
  twoChapters(p, 1);              // chapter 0 hidden, chapter 1 on screen
  stubRects(p, p.content);
  const t = MdEditor.createTheme({ root: p.content, storagePrefix: 'test-inset-' });
  t.setLayout({ width: 800 });
  assert.match(layoutCss(p), /max-width: 872px/,
    'inset is the 72px the section eats, not the whole 1197px pane');
});

test('an unmeasurable probe yields no inset rather than the element width', () => {
  const p = makePage();
  twoChapters(p, -1);             // nothing is on screen yet
  stubRects(p, p.content);
  const t = MdEditor.createTheme({ root: p.content, storagePrefix: 'test-inset-none-' });
  t.setLayout({ width: 800 });
  assert.match(layoutCss(p), /max-width: 800px/,
    'a zero-width probe must not report the pane width as padding');
});

// Every name the library advertises has a file, and every file speaks the same
// token vocabulary in both modes — a theme that forgets --code-bg in its dark
// block would fall through to the light value and nobody would notice until a
// user flipped the switch.
test('every advertised theme ships a file that defines the shared tokens in light and dark', () => {
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, '..', '..', 'themes');
  const onDisk = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4)).sort();
  assert.deepStrictEqual([...MdEditor.themes].sort(), onDisk, 'THEMES and themes/*.css must agree');

  const TOKENS = ['book-bg', 'bg', 'surface', 'text', 'text-secondary', 'border', 'accent',
    'accent-soft', 'code-bg', 'code-text', 'note-amber', 'note-amber-lt', 'note-amber-border',
    'info-blue', 'info-blue-lt', 'info-blue-border', 'fields-key'];
  // The four originals predate this vocabulary and name a few tokens their own
  // way (card/claude/glass use --muted etc.); only the generated set is held to it.
  const legacy = new Set(['card', 'modern', 'glass', 'claude']);
  const declared = (css, sel) => {
    const m = css.match(new RegExp(sel.replace(/[.]/g, '\\.') + '\\s*\\{([^}]*)\\}'));
    return m ? new Set([...m[1].matchAll(/--([a-z-]+)\s*:/g)].map((x) => x[1])) : new Set();
  };
  for (const name of MdEditor.themes) {
    const css = fs.readFileSync(path.join(dir, name + '.css'), 'utf8');
    assert.ok(!/^html\.dark\s+\.hljs-/m.test(css), `${name}: unscoped dark .hljs-* rule`);
    const light = declared(css, '.md-editor');
    const dark = declared(css, 'html.dark .md-editor');
    // Every theme — including the four hand-maintained ones — must supply the
    // tokens css/base.css reads for syntax highlighting.
    assert.ok(light.has('heading-ink'), `${name}: light block lacks --heading-ink`);
    assert.ok(light.has('text-secondary'), `${name}: light block lacks --text-secondary`);
    if (legacy.has(name)) continue;
    for (const t of TOKENS) {
      assert.ok(light.has(t), `${name}: light block lacks --${t}`);
      assert.ok(dark.has(t), `${name}: dark block lacks --${t}`);
    }
  }
});

test('apply() applies layout immediately when the link already points at the persisted theme', () => {
  const p = makePage();
  const { t, link } = setup(p);
  link.setAttribute('href', 'themes/card.css');
  t.apply();
  assert.match(layoutCss(p), /font-size: 16px/);
});

test('setLayout clamps out-of-range values and escapes special characters in root.id', () => {
  const p = makePage();
  p.content.id = 'doc.pane:1';
  const t = MdEditor.createTheme({ root: p.content, storagePrefix: 'clamp-' });
  const r = t.setLayout({ width: -50, font: 999, code: 1 });
  assert.deepStrictEqual([r.width, r.font, r.code], [320, 48, 8]);
  assert.match(layoutCss(p), /#doc\\.pane\\:1 \{/);
});

test('applyLayout scales h1-h4 proportionally when font differs from the theme base size', () => {
  const p = makePage();
  const orig = p.window.getComputedStyle;
  p.window.getComputedStyle = (el) => {
    const sizes = { ARTICLE: '16px', H1: '32px', H2: '26px', H3: '16.8px', H4: '15.2px' };
    return Object.assign({}, orig.call(p.window, el), { fontSize: sizes[el.tagName] || '' });
  };
  const t = MdEditor.createTheme({ root: p.content, storagePrefix: 'scale-' });
  t.setLayout({ font: 24 });
  const css = layoutCss(p);
  assert.match(css, /#content h1 \{ font-size: 48px; \}/);
  assert.match(css, /#content h3 \{ font-size: 25\.2px; \}/);
});
