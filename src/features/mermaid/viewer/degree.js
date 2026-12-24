'use strict';

/* ================= mermaid ER degree — how connected a table is =================
   Tags every ER table with how many OTHER tables it links to: data-mmd-degree
   and a bucket class — none, one to four, five or more — a host or theme can
   style. The title band itself is painted in a swatch by paint/swatch.js.

   The count is PARTNER TABLES, not relationship lines. Two relationships
   between the same pair still read as one link — they say the same thing about
   how connected those tables are — and a self-relationship counts as one.

   What this module writes is a class on the table's <g class="node">, never a
   fill. Classes survive the DOM clones the fullscreen view
   and the minimap make, so every copy of a diagram agrees for free. What they
   do NOT survive is a redraw: mermaid.refreshTheme replaces the whole SVG, so
   it calls decorate() again.

   Non-ER diagrams are left alone — a flowchart's arrow count says nothing
   about its boxes. */

const { readGraph } = require('../mermaid-graph');

const HIGH = 5; // five partner tables or more is a hub
const BUCKETS = ['zero', 'low', 'high'];
const CLASSES = ['mmd-deg-0', 'mmd-deg-low', 'mmd-deg-high'];

const isEr = (svg) => !!(svg && svg.classList && svg.classList.contains('erDiagram'));

// How many distinct tables each node links to.
function degrees(graph) {
  const partners = new Map();
  graph.nodes.forEach((n) => partners.set(n, new Set()));
  graph.edges.forEach((e) => {
    // A self-relationship adds the table itself: one link, not none.
    if (partners.has(e.from)) partners.get(e.from).add(e.to);
    if (partners.has(e.to)) partners.get(e.to).add(e.from);
  });
  return partners;
}

// Tag every table in one SVG. Returns how many landed in each bucket; all zero
// when the SVG is not an ER diagram.
function paint(svg) {
  const counts = { zero: 0, low: 0, high: 0 };
  if (!isEr(svg)) return counts;
  const graph = readGraph(svg);
  const partners = degrees(graph);
  graph.nodes.forEach((n) => {
    const degree = partners.get(n).size;
    const b = degree === 0 ? 0 : (degree < HIGH ? 1 : 2);
    CLASSES.forEach((c) => n.el.classList.remove(c));
    n.el.classList.add(CLASSES[b]);
    n.el.setAttribute('data-mmd-degree', String(degree));
    counts[BUCKETS[b]]++;
  });
  return counts;
}

// Tag the SVG inside `host`.
function decorate(wrap, host) {
  return paint(host && host.querySelector && host.querySelector('svg'));
}

module.exports = { decorate, paint, HIGH, CLASSES };
