'use strict';

/* ================= treemap: one swatch per leaf =================
   mermaid fills each leaf with its parent's colour at 30% opacity, and the
   root's colour is transparent, so siblings look identical and top-level
   leaves come out grey. Here every leaf takes the next swatch at full
   strength (pale fill, border, dark ink), and each section is a neutral
   slate frame with a slate header, so the colour stays on the data.
   Painted inline (see paint-style.js); --mermaid-swatch-N-* retunes it. */

const { SWATCHES, rotate } = require('../mermaid-swatches');
const { addStyle, swatchVar: v } = require('./paint-style');

const SLATE = SWATCHES.findIndex((s) => s.name === 'slate');
const hidden = (el) => /display:\s*none/.test(el.getAttribute('style') || '');

function paint(svg) {
  const sl = SWATCHES[SLATE];
  const n0 = SLATE + 1;
  svg.querySelectorAll('g.treemapSection').forEach((g) => {
    const r = g.querySelector(':scope > rect.treemapSection');
    if (!r || hidden(r)) return;
    addStyle(r, 'fill: ' + v(n0, 'fill', sl.fill) + '; fill-opacity: 1; stroke: '
      + v(n0, 'stroke', sl.stroke) + '; stroke-opacity: 0.5; stroke-width: 1px;');
    g.querySelectorAll(':scope > text:is(.treemapSectionLabel, .treemapSectionValue)')
      .forEach((t) => addStyle(t, 'fill: ' + v(n0, 'ink', sl.ink) + ';'));
  });
  const leaves = Array.from(svg.querySelectorAll('g.treemapLeafGroup'));
  leaves.forEach((g, k) => {
    const r = g.querySelector(':scope > rect.treemapLeaf');
    if (!r) return;
    const i = rotate(k);
    const n = i + 1;
    const s = SWATCHES[i];
    addStyle(r, 'fill: ' + v(n, 'fill', s.fill) + '; fill-opacity: 1; stroke: '
      + v(n, 'stroke', s.stroke) + '; stroke-width: 1.5px;');
    g.querySelectorAll(':scope > text:is(.treemapLabel, .treemapValue)')
      .forEach((t) => addStyle(t, 'fill: ' + v(n, 'ink', s.ink) + ';'));
    g.setAttribute('data-mmd-swatch', String(n));
  });
  return leaves.length;
}

module.exports = { paint };
