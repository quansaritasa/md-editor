'use strict';

/* ================= mermaid swatch painter =================
   Colours one drawn SVG from mermaid-swatches.js:
   - a node whose class names a swatch (`A:::swatch3`) gets that one;
   - otherwise flowcharts colour by branch (branch.js) — or step by step when
     they never fan out — and class boxes,
     states and sequence participants take the swatches in turn.
   Mindmaps are painted by depth in mindmap.js, sequence messages by direction
   in sequence.js; arrows and lifelines take their node's border (lines.js).
   ER tables are framed (er-card.js) and coloured so linked tables differ
   (graph-color.js); gantt
   sections too (gantt.js); requirement and block nodes take them in turn;
   kanban, packet and sankey are painted in charts.js, treemaps in treemap.js.

   Painted inline, as branch.js always did: mermaid's own <style> is keyed by
   the SVG's id, which no class rule outranks without !important. A shape that
   already has an inline fill is the author's (`style X fill:…`) and is
   skipped; a classDef still wins on its own (an id-keyed !important rule).
   Each value is a var() with the swatch as fallback, so a theme may retune
   it. The ink is set as --mmd-ink on the node; css/mermaid-modern.css colours
   HTML labels from it, and SVG <text> gets it inline. Inline styles survive
   the clones fullscreen and the minimap make; a redraw paints again. */

const { readGraph } = require('../mermaid-graph');
const { branches } = require('./branch');
const { SWATCHES, ROTATION, rotate, pickOf } = require('../mermaid-swatches');
const { addStyle, swatchVar, hasFill } = require('./paint-style');
const mindmap = require('./mindmap');
const sequence = require('./sequence');
const erCard = require('./er-card');
const lines = require('./lines');
const gantt = require('./gantt');
const treemap = require('./treemap');
const charts = require('./charts');
const centre = require('./text-centre');
const { colorGraph } = require('./graph-color');

const v = swatchVar;

// [element, paint fill?, paint stroke?] for every shape of one node. Class
// boxes are a group of paths: one filled outline, one stroked, dividers.
function shapesOf(g) {
  const out = [];
  g.querySelectorAll('.label-container').forEach((s) => {
    if (s.tagName.toLowerCase() !== 'g') { out.push([s, true, true]); return; }
    s.querySelectorAll('path').forEach((p) => {
      out.push([p, p.getAttribute('fill') !== 'none', p.getAttribute('stroke') !== 'none']);
    });
  });
  g.querySelectorAll('.divider path').forEach((p) => out.push([p, false, true]));
  return out;
}

// Paint `g` (a node group, or a sequence participant's rect) with swatch i.
// `texts` are the SVG <text> elements that carry its name.
function paintNode(g, i, shapes, texts) {
  if (!shapes.length || shapes.some(([s, fill]) => fill && hasFill(s))) return false;
  const n = i + 1;
  const sw = SWATCHES[i];
  shapes.forEach(([s, fill, stroke]) => {
    addStyle(s, (fill ? 'fill: ' + v(n, 'fill', sw.fill) + ';' : '')
      + (stroke ? ' stroke: ' + v(n, 'stroke', sw.stroke) + ';' : ''));
  });
  addStyle(g, '--mmd-ink: ' + v(n, 'ink', sw.ink) + ';');
  g.setAttribute('data-mmd-swatch', String(n));
  (texts || g.querySelectorAll('text')).forEach((t) => addStyle(t, 'fill: ' + v(n, 'ink', sw.ink) + ';'));
  return true;
}

const pickedIndex = (g) => {
  const cls = Array.from(g.classList || []);
  for (const c of cls) { const i = pickOf(c); if (i >= 0) return i; }
  return -1;
};

// A participant's box, or an `actor`'s stick figure: its head filled, every
// limb stroked.
const actorShapes = (el) => (el.tagName.toLowerCase() === 'rect' ? [[el, true, true]]
  : Array.from(el.querySelectorAll('circle, line')).map((s) => [s, s.tagName.toLowerCase() === 'circle', true]));

function paintActors(svg) {
  let painted = 0;
  const tops = Array.from(svg.querySelectorAll('rect.actor.actor-top, g.actor-man.actor-top'));
  const bottoms = Array.from(svg.querySelectorAll('rect.actor.actor-bottom, g.actor-man.actor-bottom'));
  [tops, bottoms].forEach((els) => els.forEach((el, k) => {
    const host = el.tagName.toLowerCase() === 'rect' ? el.parentNode : el;
    const text = host ? Array.from(host.querySelectorAll('text.actor')) : [];
    if (paintNode(el, rotate(k), actorShapes(el), text)) painted++;
  }));
  return painted;
}

// Colour one SVG. Returns how many nodes were painted.
function paint(svg) {
  if (!svg || !svg.querySelectorAll) return 0;
  const role = svg.getAttribute('aria-roledescription') || '';
  if (role === 'er' || svg.classList.contains('erDiagram')) {
    erCard.frame(svg);
    const graph = readGraph(svg);
    const fixed = graph.nodes.filter((n) => pickedIndex(n.el) >= 0).map((n) => [n, pickedIndex(n.el)]);
    const colors = colorGraph(graph.nodes, graph.edges, fixed);
    const byEl = new Map(graph.nodes.map((n) => [n.el, colors.get(n)]));
    return erCard.color(svg, (g, k) => (byEl.has(g) ? byEl.get(g) : rotate(k)));
  }
  if (role === 'gantt') return gantt.paint(svg);
  if (role === 'treemap') return treemap.paint(svg);
  const chart = charts.paint(svg, role);
  if (chart !== null) return chart;
  if (role === 'sequence') {
    sequence.paint(svg);
    const n = paintActors(svg);
    lines.lifelines(svg);
    return n;
  }
  if (role === 'mindmap') return mindmap.paint(svg);
  let painted = 0;
  const done = new Set();
  svg.querySelectorAll('g.node').forEach((g) => {
    const i = pickedIndex(g);
    if (i < 0) return;
    done.add(g);
    if (paintNode(g, i, shapesOf(g))) painted++;
  });
  const auto = (g, i) => {
    if (done.has(g)) return;
    if (paintNode(g, i, shapesOf(g))) painted++;
  };
  const nodes = Array.from(svg.querySelectorAll('g.node'));
  if (nodes.some((g) => /-flowchart-/.test(g.id))) {
    const graph = readGraph(svg);
    const found = branches(graph);
    found.forEach((i, node) => {
      auto(node.el, rotate(i));
      if (node.el.hasAttribute('data-mmd-swatch')) node.el.setAttribute('data-mmd-branch', String(i % ROTATION.length + 1));
    });
    // A chain that never fans out (a layer stack, a pipeline) has no
    // branches to tell apart, so each step takes the next swatch instead.
    if (!found.size) nodes.forEach((g, k) => auto(g, rotate(k)));
    lines.flowEdges(svg, graph);
  } else if (nodes.some((g) => /-classId-/.test(g.id))) {
    nodes.forEach((g, k) => auto(g, rotate(k)));
  } else if (role === 'requirement' || role === 'block') {
    nodes.forEach((g, k) => auto(g, rotate(k)));
  } else if (role.startsWith('state')) {
    nodes.filter((g) => g.classList.contains('statediagram-state')).forEach((g, k) => auto(g, rotate(k)));
    lines.stateEdges(svg);
  }
  return painted;
}

// Once the SVG is on the page: steps that need the drawn layout to measure.
// Returns how many labels moved.
function settle(svg) {
  const role = (svg && svg.getAttribute && svg.getAttribute('aria-roledescription')) || '';
  if (role === 'timeline') return centre.timeline(svg);
  if (role === 'gitGraph') return centre.gitGraph(svg);
  return 0;
}

module.exports = { paint, settle, paintNode, pickOf };
