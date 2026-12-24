'use strict';

/* ================= lines in their node's colour =================
   Once swatch.js has painted the nodes, the lines that belong to one take its
   border colour, so a line reads as part of the node it leaves:
   - a flowchart arrow takes the border of the node it starts from — its base;
   - so does a state arrow. mermaid names those edge0, edge1…, so the base is
     found by geometry: the box nearest the arrow's first point (data-points),
     the smaller box when the point touches a composite state and one inside;
   - a sequence participant's lifeline takes the border of its top box (or
     stick figure).
   A node left unpainted (a flowchart's mint trunk) keeps mermaid's line
   colour, and a line with its own stroke (`linkStyle`) is the author's and
   is skipped. Arrowheads get a copy of their marker in the same colour. */

const { SWATCHES } = require('../mermaid-swatches');
const { addStyle, swatchVar, recolorMarkers } = require('./paint-style');

const hasStroke = (el) => /(^|;)\s*stroke\s*:/.test(el.getAttribute('style') || '');
const strokeOf = (n) => swatchVar(n, 'stroke', SWATCHES[n - 1].stroke);
const swatchOf = (el) => +((el && el.getAttribute('data-mmd-swatch')) || 0);

// Colour each flowchart edge from its source node. Returns how many.
function flowEdges(svg, graph) {
  let painted = 0;
  graph.edges.forEach((e) => {
    const n = swatchOf(e.from.el);
    if (!n || hasStroke(e.path)) return;
    addStyle(e.path, 'stroke: ' + strokeOf(n) + ';');
    e.path.setAttribute('data-mmd-swatch', String(n));
    recolorMarkers(svg, e.path, 'sw' + n, strokeOf(n));
    painted++;
  });
  return painted;
}

// translate() of `el` and every ancestor up to the svg, summed.
function offsetOf(el) {
  let x = 0, y = 0;
  for (let e = el; e && e.tagName && e.tagName.toLowerCase() !== 'svg'; e = e.parentNode) {
    const m = /translate\(\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?/.exec(e.getAttribute('transform') || '');
    if (m) { x += +m[1]; y += +(m[2] || 0); }
  }
  return [x, y];
}
const num = (el, a) => +(el.getAttribute(a) || 0);

// A state's box in svg coordinates: its first rect or circle, shifted.
function boxOf(g) {
  const sh = g.matches('g.cluster, g.statediagram-cluster')
    ? g.querySelector('rect.outer') || g.querySelector(':scope > rect') : g.querySelector('rect, circle');
  if (!sh) return null;
  const [ox, oy] = offsetOf(sh);
  if (sh.tagName.toLowerCase() === 'circle') {
    const r = num(sh, 'r');
    return { g, x: ox + num(sh, 'cx') - r, y: oy + num(sh, 'cy') - r, w: 2 * r, h: 2 * r };
  }
  return { g, x: ox + num(sh, 'x'), y: oy + num(sh, 'y'), w: num(sh, 'width'), h: num(sh, 'height') };
}

function firstPoint(path) {
  try {
    const p = JSON.parse(atob(path.getAttribute('data-points') || ''))[0];
    if (!p) return null;
    const [ox, oy] = offsetOf(path);
    return [ox + p.x, oy + p.y];
  } catch (e) { return null; }
}

const gap = (b, [x, y]) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));

// Colour each state arrow from the state it leaves. Returns how many.
function stateEdges(svg) {
  const boxes = Array.from(svg.querySelectorAll('g.node, g.cluster, g.statediagram-cluster')).map(boxOf).filter(Boolean);
  let painted = 0;
  svg.querySelectorAll('path[data-edge="true"][data-points]').forEach((path) => {
    const pt = firstPoint(path);
    if (!pt || hasStroke(path)) return;
    let best = null;
    boxes.forEach((b) => {
      const d = gap(b, pt);
      if (!best || d < best.d - 0.5 || (Math.abs(d - best.d) <= 0.5 && b.w * b.h < best.b.w * best.b.h)) best = { b, d };
    });
    const n = best && swatchOf(best.b.g);
    if (!n) return;
    addStyle(path, 'stroke: ' + strokeOf(n) + ';');
    path.setAttribute('data-mmd-swatch', String(n));
    recolorMarkers(svg, path, 'sw' + n, strokeOf(n));
    painted++;
  });
  return painted;
}

// The lifeline drawn with a top actor box or stick figure: mermaid puts it in
// the group that holds the box's own group, and names both after the
// participant.
function lifelineOf(svg, rect) {
  const outer = rect.parentNode && rect.parentNode.parentNode;
  const near = outer && Array.from(outer.children).find((c) => c.matches('line.actor-line'));
  if (near) return near;
  const name = rect.getAttribute('name');
  return name ? Array.from(svg.querySelectorAll('line.actor-line')).find((l) => l.getAttribute('name') === name) : null;
}

// Colour each lifeline from its participant's top box. Returns how many.
function lifelines(svg) {
  let painted = 0;
  svg.querySelectorAll('.actor-top[data-mmd-swatch]').forEach((r) => {
    const line = lifelineOf(svg, r);
    if (!line || hasStroke(line)) return;
    addStyle(line, 'stroke: ' + strokeOf(swatchOf(r)) + ';');
    painted++;
  });
  return painted;
}

module.exports = { flowEdges, stateEdges, lifelines };
