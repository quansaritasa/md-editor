'use strict';

/* ================= neighbour-aware colouring =================
   With more tables than swatches, colours must repeat. Cycling in drawing
   order repeats them blindly, so two linked tables can match. This colours
   the graph instead: tables joined by a relationship never share a swatch
   while fewer than ROTATION.length tables meet at one (any real schema), and
   among the swatches still free a table takes the one used least so far, so a
   50-table schema spreads over all fifteen, about three tables each.

   Most-linked tables go first (Welsh–Powell), since they have the fewest
   choices left. An author's pick (`:::swatch3`) is fixed before anything
   else and counts as taken for its neighbours. */

const { ROTATION } = require('../mermaid-swatches');

// nodes: graph nodes; edges: {from, to}; fixed: node -> SWATCHES index.
// Returns node -> SWATCHES index for every node.
function colorGraph(nodes, edges, fixed) {
  const near = new Map(nodes.map((n) => [n, new Set()]));
  edges.forEach((e) => {
    if (e.from === e.to || !near.has(e.from) || !near.has(e.to)) return;
    near.get(e.from).add(e.to);
    near.get(e.to).add(e.from);
  });
  const out = new Map(fixed || []);
  const used = new Map(ROTATION.map((i) => [i, 0]));
  out.forEach((i) => { if (used.has(i)) used.set(i, used.get(i) + 1); });
  const order = nodes.map((n, k) => [n, k]).filter(([n]) => !out.has(n))
    .sort((a, b) => near.get(b[0]).size - near.get(a[0]).size || a[1] - b[1]);
  order.forEach(([n]) => {
    const taken = new Set([...near.get(n)].filter((m) => out.has(m)).map((m) => out.get(m)));
    const free = ROTATION.filter((i) => !taken.has(i));
    const pool = free.length ? free : ROTATION;
    // Least used wins; ties keep rotation order, so small diagrams look as before.
    const pick = pool.reduce((best, i) => (used.get(i) < used.get(best) ? i : best), pool[0]);
    out.set(n, pick);
    used.set(pick, used.get(pick) + 1);
  });
  return out;
}

module.exports = { colorGraph };
