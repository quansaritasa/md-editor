'use strict';

const mermaidTheme = require('./mermaid-theme');
const { ROTATION } = require('./mermaid-swatches');


// Modern layout: one system UI font (mermaid measures boxes with it, so it is
// set here, not only in CSS), smooth curved edges and roomier spacing. The
// matching look — rounded boxes, soft shadows, pill labels — is drawn by
// css/mermaid-modern.css, since none of it changes a box's measured size.
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const LAYOUT = {
  flowchart: { curve: 'basis', padding: 16, nodeSpacing: 48, rankSpacing: 56, diagramPadding: 16 },
  sequence: { mirrorActors: false, actorMargin: 64, boxMargin: 12, messageMargin: 40, noteMargin: 12 },
  class: { padding: 12 },
  state: { padding: 12 },
  // paint/gantt.js colours sections from the swatches, so each keeps its own number.
  gantt: { numberSectionStyles: ROTATION.length },
};
const INIT = Object.assign({
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  fontFamily: FONT,
  themeVariables: { background: '#f6f8fa', fontFamily: FONT },
}, LAYOUT);

// A host's per-diagram block (say flowchart.curve) refines the layout above
// instead of replacing it wholesale.
function mergeLayout(o) {
  const out = {};
  Object.keys(LAYOUT).forEach((k) => { out[k] = Object.assign({}, LAYOUT[k], o[k] || {}); });
  return out;
}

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
  const size = root ? mermaidTheme.labelSize(root) : null;
  const key = JSON.stringify([vars, size, overrides || null]);
  if (key === lastKey) return false;
  const o = overrides || {};
  const themeVariables = Object.assign({}, INIT.themeVariables, vars || {}, size ? { fontSize: size } : {}, o.themeVariables || {});
  m.initialize(Object.assign({}, INIT, o, mergeLayout(o), { themeVariables }));
  lastKey = key;
  return true;
}

module.exports = { INIT, withErFont, ensureInit };
