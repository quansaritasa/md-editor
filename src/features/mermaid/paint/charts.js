'use strict';

/* ================= swatches for the charts mermaid colours its own way =================
   Diagrams that read mermaid's colour scales (journey, timeline, gitGraph,
   quadrant, xychart, radar, pie, mindmap) take the swatches from
   mermaid-swatches.js scaleVars(). These do not, so they are painted here:
   - kanban: each column in a swatch, its cards white with the column's border;
   - packet: each field in turn, label in the ink;
   - sankey: each node in turn, every link's gradient re-pointed to match;
   - radar: each curve outlined in its swatch's border, filled faintly;
   - architecture: each service icon's tile in turn;
   - C4: people and systems in turn, external ones in slate;
   - xychart: bars as swatch cards, one swatch per series.
   Timeline and gitGraph labels are centred by text-centre.js once on the page.
   Kanban cards also get their label centred; the rounding and shadows are
   css/mermaid-charts.css.
   Painted inline (see paint-style.js); --mermaid-swatch-N-* retunes it. */

const { SWATCHES, rotate } = require('../mermaid-swatches');
const { addStyle, swatchVar: v } = require('./paint-style');

const of = (k) => { const i = rotate(k); return { n: i + 1, s: SWATCHES[i] }; };
const num = (el, a) => +(el.getAttribute(a) || 0);
const shiftX = (g) => { const m = /translate\(\s*(-?[\d.]+)/.exec(g.getAttribute('transform') || ''); return m ? +m[1] : NaN; };

// mermaid pins a card's label to the card's left padding; move it to the
// middle, keeping the vertical offset it measured.
function centreLabel(g, r) {
  const label = g.querySelector(':scope > g.label');
  const fo = label && label.querySelector('foreignObject');
  if (!fo) return;
  const m = /translate\(\s*-?[\d.]+[\s,]+(-?[\d.]+)/.exec(label.getAttribute('transform') || '');
  label.setAttribute('transform', 'translate(' + (num(r, 'x') + (num(r, 'width') - num(fo, 'width')) / 2) + ', ' + (m ? m[1] : 0) + ')');
}

function kanban(svg) {
  const cols = Array.from(svg.querySelectorAll('g.cluster')).map((g, k) => {
    const r = g.querySelector(':scope > rect');
    if (!r) return null;
    const { n, s } = of(k);
    addStyle(r, 'fill: ' + v(n, 'fill', s.fill) + '; stroke: ' + v(n, 'stroke', s.stroke) + ';');
    addStyle(g, '--mmd-ink: ' + v(n, 'ink', s.ink) + ';');
    g.setAttribute('data-mmd-swatch', String(n));
    return { x: num(r, 'x'), w: num(r, 'width'), n, s };
  }).filter(Boolean);
  let painted = 0;
  svg.querySelectorAll('g.items g.node').forEach((g) => {
    const x = shiftX(g);
    const col = cols.find((c) => x >= c.x && x <= c.x + c.w);
    const r = g.querySelector('.label-container');
    if (!col || !r) return;
    addStyle(r, 'fill: #ffffff; stroke: ' + v(col.n, 'stroke', col.s.stroke) + ';');
    centreLabel(g, r);
    addStyle(g, '--mmd-ink: ' + v(col.n, 'ink', col.s.ink) + ';');
    g.setAttribute('data-mmd-swatch', String(col.n));
    painted++;
  });
  return painted;
}

function packet(svg) {
  const labels = Array.from(svg.querySelectorAll('text.packetLabel'));
  const blocks = Array.from(svg.querySelectorAll('rect.packetBlock'));
  blocks.forEach((r, k) => {
    const { n, s } = of(k);
    addStyle(r, 'fill: ' + v(n, 'fill', s.fill) + '; stroke: ' + v(n, 'stroke', s.stroke) + ';');
    if (labels.length === blocks.length) addStyle(labels[k], 'fill: ' + v(n, 'ink', s.ink) + ';');
  });
  return blocks.length;
}

// Nodes take the border colours; mermaid's gradients name the old node
// colours, so each stop is re-pointed through an old -> new map.
function sankey(svg) {
  const map = new Map();
  const rects = Array.from(svg.querySelectorAll('g.nodes g.node > rect'));
  rects.forEach((r, k) => {
    const { n, s } = of(k);
    const old = (r.getAttribute('fill') || '').toLowerCase();
    const color = v(n, 'stroke', s.stroke);
    if (old && !map.has(old)) map.set(old, color);
    addStyle(r, 'fill: ' + color + ';');
  });
  svg.querySelectorAll('g.links stop').forEach((st) => {
    const c = map.get((st.getAttribute('stop-color') || '').toLowerCase());
    if (c) addStyle(st, 'stop-color: ' + c + ';');
  });
  svg.querySelectorAll('g.links path').forEach((p) => {
    const c = map.get((p.getAttribute('stroke') || '').toLowerCase());
    if (c) addStyle(p, 'stroke: ' + c + ';');
  });
  return rects.length;
}

function radar(svg) {
  const curves = Array.from(svg.querySelectorAll('[class^="radarCurve-"]'));
  curves.forEach((p) => {
    const k = +/radarCurve-(\d+)/.exec(p.getAttribute('class'))[1];
    const { n, s } = of(k);
    const c = v(n, 'stroke', s.stroke);
    addStyle(p, 'stroke: ' + c + '; stroke-width: 2.5px; fill: ' + c + '; fill-opacity: 0.16;');
    const box = svg.querySelector('.radarLegendBox-' + k);
    if (box) addStyle(box, 'fill: ' + c + ';');
  });
  return curves.length;
}

function architecture(svg) {
  const tiles = Array.from(svg.querySelectorAll('g.architecture-service svg > g > rect:first-child'));
  tiles.forEach((r, k) => {
    const { n, s } = of(k);
    addStyle(r, 'fill: ' + v(n, 'stroke', s.stroke) + ';');
  });
  return tiles.length;
}

// mermaid writes C4 colours inline with !important, so these carry it too.
const SLATE = SWATCHES.findIndex((s) => s.name === 'slate');
function c4(svg) {
  let k = 0;
  const shapes = Array.from(svg.querySelectorAll('g.c4-shape'));
  shapes.forEach((g) => {
    const i = g.classList.contains('c4-external') ? SLATE : rotate(k++);
    const n = i + 1;
    const s = SWATCHES[i];
    const paint = 'fill: ' + v(n, 'fill', s.fill) + ' !important; stroke: ' + v(n, 'stroke', s.stroke) + ' !important;';
    g.querySelectorAll(':scope > .label-container, :scope > .label-container > :is(rect, circle, path)')
      .forEach((el) => { if (el.tagName.toLowerCase() !== 'g') addStyle(el, paint); });
    g.querySelectorAll('text').forEach((t) => addStyle(t, 'fill: ' + v(n, 'ink', s.ink) + ' !important;'));
    const label = g.querySelector(':scope > g.label');
    if (label) addStyle(label, 'color: ' + v(n, 'ink', s.ink) + ' !important;');
    g.setAttribute('data-mmd-swatch', String(n));
  });
  return shapes.length;
}

// Bars as swatch cards: pale fill, border. Plots take mermaid's palette in
// order (bar or line alike), so bar plot k keeps the colour of series k.
function xychart(svg) {
  let painted = 0;
  svg.querySelectorAll('g[class^="bar-plot-"]').forEach((g) => {
    const { n, s } = of(+/bar-plot-(\d+)/.exec(g.getAttribute('class'))[1]);
    g.querySelectorAll('rect').forEach((r) => {
      addStyle(r, 'fill: ' + v(n, 'fill', s.fill) + '; stroke: ' + v(n, 'stroke', s.stroke) + '; stroke-width: 1.5px;');
      painted++;
    });
  });
  return painted;
}

const PAINTERS = { kanban, packet, sankey, radar, architecture, c4, xychart };

// Paint `svg` if its chart type is one of these; null when it is not.
function paint(svg, role) {
  const fn = PAINTERS[role];
  return fn ? fn(svg) : null;
}

module.exports = { paint, kanban, packet, sankey, radar, architecture, c4, xychart };
