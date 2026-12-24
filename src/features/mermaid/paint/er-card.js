'use strict';

/* ================= ER tables with rounded corners =================
   mermaid draws an ER table as square rough.js paths, and a path has no
   corner radius to set. So each table gets three rects of its own size, in
   the table's own coordinates:
   - a backing card (first child): the white of the rows, carrying the shadow;
   - a clipPath with the same rounded rect, applied to the box and row groups,
     which trims their square corners;
   - a frame (after the rows): the rounded outline, replacing mermaid's.
   css/base.css adds the backing card's shadow.

   The size is read from the box path's own `d` — rough.js writes plain
   M/L coordinates — so it works before layout and in jsdom; getBBox is the
   fallback. The clip ids carry the SVG's id, so two diagrams never share one;
   the clones fullscreen and the minimap make resolve to the same geometry.
   color() then gives each table a swatch: title band in its fill, frame in
   its border, table name and column names in its ink. */

const { SWATCHES } = require('../mermaid-swatches');
const { addStyle, swatchVar: v, hasFill } = require('./paint-style');

const NS = 'http://www.w3.org/2000/svg';
const RADIUS = 14;

// {x, y, w, h} of a path's points, or null.
function boxOf(path) {
  const nums = (path.getAttribute('d') || '').match(/-?\d*\.?\d+(?:e-?\d+)?/gi);
  if (nums && nums.length >= 4) {
    const xs = []; const ys = [];
    for (let i = 0; i + 1 < nums.length; i += 2) { xs.push(+nums[i]); ys.push(+nums[i + 1]); }
    const x = Math.min(...xs); const y = Math.min(...ys);
    const w = Math.max(...xs) - x; const h = Math.max(...ys) - y;
    if (w > 0 && h > 0) return { x, y, w, h };
  }
  if (typeof path.getBBox === 'function') {
    const b = path.getBBox();
    if (b.width > 0 && b.height > 0) return { x: b.x, y: b.y, w: b.width, h: b.height };
  }
  return null;
}

// Paint is inline: mermaid's id-keyed `.node rect` rule would otherwise
// fill and stroke these in the base palette, over the rows.
const PAINT = {
  'mmd-er-back': 'fill: var(--mermaid-er-row, #ffffff); stroke: none;',
  'mmd-er-frame': 'fill: none; stroke: var(--mermaid-er-outline, #94a3b8); stroke-width: 3px;',
};

function rect(doc, cls, b) {
  const r = doc.createElementNS(NS, 'rect');
  if (cls) { r.setAttribute('class', cls); r.setAttribute('style', PAINT[cls]); }
  [['x', b.x], ['y', b.y], ['width', b.w], ['height', b.h], ['rx', RADIUS], ['ry', RADIUS]]
    .forEach(([k, val]) => r.setAttribute(k, String(val)));
  return r;
}

// Round every table of one ER SVG. Returns how many were framed.
function frame(svg) {
  if (!svg || !svg.classList || !svg.classList.contains('erDiagram')) return 0;
  const doc = svg.ownerDocument;
  let framed = 0;
  Array.from(svg.querySelectorAll('g.node')).forEach((g, k) => {
    const outer = g.querySelector(':scope > g.outer-path');
    const path = outer && outer.querySelector('path');
    if (!path || g.querySelector(':scope > .mmd-er-frame')) return;
    const b = boxOf(path);
    if (!b) return;
    const id = (svg.id || 'mmd') + '-erclip-' + k;
    const clip = doc.createElementNS(NS, 'clipPath');
    clip.setAttribute('id', id);
    clip.appendChild(rect(doc, null, b));
    g.insertBefore(clip, g.firstChild);
    g.insertBefore(rect(doc, 'mmd-er-back', b), clip.nextSibling);
    const rows = Array.from(g.querySelectorAll(':scope > g.outer-path, :scope > .row-rect-odd, :scope > .row-rect-even'));
    rows.forEach((r) => r.setAttribute('clip-path', 'url(#' + id + ')'));
    const last = rows[rows.length - 1];
    g.insertBefore(rect(doc, 'mmd-er-frame', b), last.nextSibling);
    framed++;
  });
  return framed;
}

// Paint every table's title band and frame in a swatch: `pick(g, k)` gives
// the 0-based swatch for table k. A table without columns is one plain box,
// painted whole. A shape with the author's own fill is kept. Returns how many
// were painted.
function color(svg, pick) {
  let painted = 0;
  Array.from(svg.querySelectorAll('g.node')).forEach((g, k) => {
    const band = g.querySelector(':scope > g.outer-path path[stroke="none"]');
    const box = band ? null : g.querySelector(':scope > .label-container');
    const shape = band || box;
    if (!shape || hasFill(shape)) return;
    const i = pick(g, k);
    const n = i + 1;
    const sw = SWATCHES[i];
    const stroke = 'stroke: ' + v(n, 'stroke', sw.stroke) + ';';
    addStyle(shape, 'fill: ' + v(n, 'fill', sw.fill) + ';' + (box ? ' ' + stroke : ''));
    const fr = g.querySelector(':scope > .mmd-er-frame');
    if (fr) addStyle(fr, stroke);
    addStyle(g, '--mmd-ink: ' + v(n, 'ink', sw.ink) + ';');
    g.setAttribute('data-mmd-swatch', String(n));
    painted++;
  });
  return painted;
}

module.exports = { frame, color, boxOf };
