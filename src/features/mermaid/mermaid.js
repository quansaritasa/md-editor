'use strict';

/* ================= mermaid diagrams + syntax highlighting =================
   Both peers are optional. A missing one means the step is skipped, not that
   rendering fails: a host may deliberately ship neither. */

const deps = require('../../deps');
const zoom = require('./viewer/zoom');
const mermaidTheme = require('./mermaid-theme');
const degree = require('./viewer/degree');
const branch = require('./viewer/branch');
const lazy = require('./mermaid-lazy');

const INIT = {
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  themeVariables: { background: '#f6f8fa' },
};

// ER tables are wide, so the SVG gets shrunk to fit the column and their text
// ends up smaller than any other diagram's. mermaid 11 ignores er.fontSize;
// a per-diagram init directive is the one knob that reaches ER alone, and it
// sits after any frontmatter so the frontmatter still parses. Column widths
// come from the top-level fontSize, box heights from themeVariables.fontSize,
// so both are set — to the table-name size, the largest; base.css then draws
// rows a little smaller inside those boxes. mermaid pins relationship labels
// to 14px and a nowrap 200px box, so themeCSS widens and wraps them before it
// measures; base.css repeats the same rules for the drawn page.
const ER_EDGE_CSS = '.edgeLabel .label, .edgeLabel p { font-size: 40px; } '
  + '.edgeLabel div { max-width: 480px !important; white-space: normal !important; }';
const ER_FONT = '%%{init: {"fontSize": 42, "themeVariables": {"fontSize": "42px"}, '
  + '"themeCSS": "' + ER_EDGE_CSS + '", '
  + '"er": {"nodeSpacing": 160, "rankSpacing": 120}}}%%\n';
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;

function withErFont(src) {
  const fm = FRONTMATTER.exec(src);
  const head = fm ? fm[0] : '';
  const body = src.slice(head.length);
  return /^(\s*%%.*\n)*\s*erDiagram\b/.test(body) ? head + ER_FONT + body : src;
}

let lastKey = null;

// (Re)initialised whenever the page theme's colours change, not once: mermaid
// bakes its palette into every SVG it draws, so a diagram drawn before a theme
// switch keeps the old theme's colours. Initialised lazily, so a host that
// pulls mermaid in late still gets a configured instance. Returns whether it
// (re)initialised. The host's mermaidConfig wins over the theme's colours.
function ensureInit(m, overrides, root) {
  const vars = root ? mermaidTheme.themeVars(root) : null;
  const key = JSON.stringify([vars, overrides || null]);
  if (key === lastKey) return false;
  const o = overrides || {};
  const themeVariables = Object.assign({}, INIT.themeVariables, vars || {}, o.themeVariables || {});
  m.initialize(Object.assign({}, INIT, o, { themeVariables }));
  lastKey = key;
  return true;
}

// Every scratch element this module can strand is id'd 'd' + a render id, and
// every render id this module hands out starts 'mmd-'. Matching that prefix
// means the sweep only ever removes mermaid scratch we asked for, never an
// element the host put on the page itself.
// Mermaid appends its scratch straight to <body>, so only <body>'s children are
// looked at: a selector over the whole document cost a scan of every element
// per render, which a host mounting a big page in slices paid once per slice.
// A scratch element still being drawn into is not a stray: another root's
// render() would otherwise pull it out from under mermaid, which then fails
// with "Cannot read properties of null".
const drawing = new Set(); // render ids handed to mermaid and not settled yet

// Two roots rendering in the same millisecond must not share an id: the first
// one's cleanup would remove the second one's scratch.
let renderSeq = 0;
const nextSeed = () => Date.now() + '-' + (++renderSeq);

function sweepScratch(doc) {
  const body = doc && doc.body;
  if (!body || !body.children) return;
  const strays = Array.prototype.filter.call(body.children, (e) => (e.id || '').startsWith('dmmd-') && !drawing.has(e.id.slice(1)));
  for (const e of strays) if (e.remove) e.remove();
}

// One diagram to SVG markup, or null when it will not parse.
async function drawOne(m, id, src, doc) {
  drawing.add(id);
  try {
    return (await m.render(id, withErFont(src) + '\n')).svg; // mermaid rejects a final "class a b" with no newline after it
  } catch (err) {
    console.warn('md-editor: mermaid failed:', err);
    return null;
  } finally {
    drawing.delete(id);
    // A diagram that will not parse still gets drawn: mermaid renders its
    // "Syntax error in text" graphic into a scratch element it appends to
    // <body> — id 'd' + the render id — and then throws, leaving it there.
    // That element sits OUTSIDE the mounted document, so neither the next
    // render nor the host replacing the document's innerHTML can reach it,
    // and the error then shows on top of every file opened afterwards,
    // including files that contain no diagram at all.
    const scratch = doc && typeof doc.getElementById === 'function' ? doc.getElementById('d' + id) : null;
    if (scratch && scratch.remove) scratch.remove();
  }
}

async function render(root, options) {
  const o = options || {};
  const m = deps.mermaid();
  if (!m) return 0;
  const doc = root.ownerDocument;
  // Before the early return on purpose: a leftover outlives the document that
  // produced it, so the file that has to clear it is usually one with no
  // diagrams at all. See drawOne's finally for how it gets there.
  sweepScratch(doc);
  lazy.stop(root);
  const blocks = root.querySelectorAll('code.language-mermaid');
  if (!blocks.length) return 0;
  // The id must be unique per render or mermaid reuses a stale definition;
  // the counter is passed in so the caller stays deterministic under test.
  const seed = o.idSeed != null ? o.idSeed : nextSeed();
  const idOf = new Map();
  for (let i = 0; i < blocks.length; i++) {
    const pre = blocks[i].closest('pre');
    if (pre && (blocks[i].textContent || '').trim()) idOf.set(pre, 'mmd-' + i + '-' + seed);
  }
  const draw = (pre) => drawBlock(m, pre, idOf.get(pre), doc);

  // Lazy: nothing is drawn yet, so 0. Each diagram re-reads the theme as it is
  // drawn — the colours may have changed since this call — so reading it here
  // too would only cost a style pass over the page per mount.
  if (o.mermaidLazy && lazy.watch(root, [...idOf.keys()], async (pre) => {
    ensureInit(m, o.mermaidConfig, root);
    if (await draw(pre) && o.mermaidZoom !== false) zoom.init(root, o);
  }, o)) return 0;

  ensureInit(m, o.mermaidConfig, root);
  let n = 0;
  for (const pre of idOf.keys()) {
    if (!root.contains(pre)) return n; // the mount was redrawn; a root merely taken off the page (a view flipped away) still draws
    if (await draw(pre)) n++;
  }
  if (o.mermaidZoom !== false) zoom.init(root, o);
  return n;
}

// One fence's <pre> to a drawn diagram in its place. False when it will not
// parse — the fence then stays a readable code block.
async function drawBlock(m, pre, id, doc) {
  const src = (pre.querySelector('code.language-mermaid').textContent || '').trim();
  const svg = await drawOne(m, id, src, doc);
  if (svg == null) return false;
  const wrap = doc.createElement('div');
  wrap.className = 'mermaid-wrapper';
  const dia = doc.createElement('div');
  dia.className = 'mermaid';
  dia.setAttribute('data-mermaid-src', src); // kept so refreshTheme can redraw it
  dia.innerHTML = svg;
  wrap.appendChild(dia);
  degree.decorate(wrap, dia);
  branch.paint(dia.querySelector('svg'));
  pre.replaceWith(wrap);
  return true;
}

// Redraw the diagrams already on the page when the theme's colours changed —
// call it after a theme or light/dark switch has applied. A no-op, and cheap,
// when the colours are the same. Zoom and pan are kept; a focus is dropped.
async function refreshTheme(root, options) {
  const o = options || {};
  const m = deps.mermaid();
  if (!m || !root.querySelector('.mermaid[data-mermaid-src]')) return 0;
  if (!ensureInit(m, o.mermaidConfig, root)) return 0;
  const doc = root.ownerDocument;
  const dias = root.querySelectorAll('.mermaid-wrapper > .mermaid[data-mermaid-src]');
  const seed = nextSeed();
  let n = 0;
  for (let i = 0; i < dias.length; i++) {
    const svg = await drawOne(m, 'mmd-r' + i + '-' + seed, dias[i].getAttribute('data-mermaid-src'), doc);
    if (svg == null) continue;
    dias[i].innerHTML = svg;
    // The redraw threw the old SVG away, and every degree class and branch
    // colour with it.
    degree.decorate(dias[i].parentNode, dias[i]);
    branch.paint(dias[i].querySelector('svg'));
    n++;
  }
  return n;
}

function highlight(root) {
  const h = deps.hljs();
  if (!h) return 0;
  let n = 0;
  root.querySelectorAll('pre code').forEach((el) => {
    if (el.classList.contains('language-mermaid')) return;
    try { h.highlightElement(el); n++; } catch (e) {}
  });
  return n;
}

module.exports = { render, refreshTheme, highlight, INIT, sweepScratch, withErFont };
