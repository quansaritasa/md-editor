'use strict';

const mermaidTheme = require('./mermaid-theme');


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

module.exports = { INIT, withErFont, ensureInit };
