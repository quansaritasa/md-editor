'use strict';

/* ================= mermaid branches — a swatch per flowchart branch =================
   mermaid fills every flowchart node from one variable, so a tree of boxes
   reads as one block of mint. This finds the first node that fans out, walking
   down from the diagram's roots, and gives each branch below it a swatch of
   its own. The nodes above it — the trunk — keep the palette's mint, so the eye
   finds where the diagram splits and what hangs off each side.

   A node two branches reach goes to the nearer one: every branch is walked
   breadth-first at the same time. A diagram that never fans out, or is not a
   flowchart, is left alone.

   This file only finds the branches; paint/swatch.js paints them from the
   shared swatches in mermaid-swatches.js. */

const isFlowchart = (graph) => graph.nodes.some((n) => n.key.startsWith('flowchart-'));

// Each node's children, in the order their edges were drawn, and the nodes
// nothing points at.
function childrenOf(graph) {
  const kids = new Map(graph.nodes.map((n) => [n, []]));
  const hasParent = new Set();
  graph.edges.forEach((e) => {
    if (e.from === e.to || !kids.has(e.from)) return;
    const list = kids.get(e.from);
    if (!list.includes(e.to)) list.push(e.to);
    hasParent.add(e.to);
  });
  return { kids, roots: graph.nodes.filter((n) => !hasParent.has(n)) };
}

// The first node with two or more children, breadth-first from the roots,
// and every node visited on the way there — the trunk.
function fanOut(kids, roots) {
  const trunk = new Set();
  const queue = roots.slice();
  while (queue.length) {
    const n = queue.shift();
    if (trunk.has(n)) continue;
    trunk.add(n);
    if (kids.get(n).length >= 2) return { hub: n, trunk };
    queue.push(...kids.get(n));
  }
  return null;
}

// node -> branch number from 0, for every node below the fan-out.
function branches(graph) {
  const { kids, roots } = childrenOf(graph);
  const found = fanOut(kids, roots);
  const hue = new Map();
  if (!found) return hue;
  const heads = kids.get(found.hub).filter((n) => !found.trunk.has(n));
  heads.forEach((h, i) => hue.set(h, i));
  const queue = heads.slice();
  while (queue.length) {
    const n = queue.shift();
    kids.get(n).forEach((k) => {
      if (hue.has(k) || found.trunk.has(k)) return;
      hue.set(k, hue.get(n));
      queue.push(k);
    });
  }
  return hue;
}

module.exports = { branches, isFlowchart };
