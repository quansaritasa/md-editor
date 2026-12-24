'use strict';

/* ================= mermaid mindmap painter =================
   mermaid draws a mindmap from its colour scale: each section's nodes AND the
   links to them in the same pale fill, links up to 14px thick, and every node
   a flat box. It reads as pastel slabs joined by pastel ribbons.

   This repaints by depth, from the shared swatches:
   - the root: the mint swatch, solid, with white text;
   - a section's head (a child of the root): its swatch's fill and border,
     with bold ink;
   - every node below: white with its section's border and ink;
   - the links: the section's border colour, thin, thinner deeper down.
   Sections take swatches 1–8 in turn, mint being the root's.

   Depth comes from the link ids mermaid writes, edge_<from>_<to>, with the
   root as node_0. Painted inline (see paint-style.js); a theme may retune any
   swatch through --mermaid-swatch-N-*. */

const { SWATCHES, rotate } = require('../mermaid-swatches');
const { addStyle, swatchVar: v } = require('./paint-style');

const MINT = SWATCHES.findIndex((s) => s.name === 'mint');
const nodeNum = (id) => { const m = /node_(\d+)$/.exec(id || ''); return m ? +m[1] : -1; };
const sectionOf = (g) => {
  const m = /(?:^|\s)section-(\d+)(?:\s|$)/.exec(g.getAttribute('class') || '');
  return m ? +m[1] : -1;
};

// node number -> depth (root 0), from the links.
function depths(svg) {
  const kids = new Map();
  svg.querySelectorAll('path[data-id^="edge_"]').forEach((p) => {
    const m = /^edge_(\d+)_(\d+)$/.exec(p.getAttribute('data-id'));
    if (!m) return;
    if (!kids.has(+m[1])) kids.set(+m[1], []);
    kids.get(+m[1]).push(+m[2]);
  });
  const depth = new Map([[0, 0]]);
  const queue = [0];
  while (queue.length) {
    const n = queue.shift();
    (kids.get(n) || []).forEach((k) => {
      if (depth.has(k)) return;
      depth.set(k, depth.get(n) + 1);
      queue.push(k);
    });
  }
  return depth;
}

function paintShape(g, fill, stroke, width) {
  g.querySelectorAll('.label-container, :scope > rect, :scope > path, :scope > circle').forEach((s) => {
    addStyle(s, 'fill: ' + fill + '; stroke: ' + stroke + '; stroke-width: ' + width + 'px;');
  });
}

// Colour one mindmap SVG. Returns how many nodes were painted.
function paint(svg) {
  const depth = depths(svg);
  const section = new Map();
  let painted = 0;
  svg.querySelectorAll('g.mindmap-node').forEach((g) => {
    const num = nodeNum(g.id);
    const d = depth.has(num) ? depth.get(num) : 2;
    const sec = sectionOf(g);
    const i = d === 0 || sec < 0 ? MINT : rotate(sec);
    const sw = SWATCHES[i];
    const n = i + 1;
    section.set(num, i);
    if (d === 0) {
      paintShape(g, v(n, 'stroke', sw.stroke), v(n, 'ink', sw.ink), 2);
      addStyle(g, '--mmd-ink: #ffffff;');
    } else if (d === 1) {
      paintShape(g, v(n, 'fill', sw.fill), v(n, 'stroke', sw.stroke), 1.5);
      addStyle(g, '--mmd-ink: ' + v(n, 'ink', sw.ink) + ';');
    } else {
      paintShape(g, '#ffffff', v(n, 'stroke', sw.stroke), 1.25);
      addStyle(g, '--mmd-ink: ' + v(n, 'ink', sw.ink) + ';');
    }
    g.setAttribute('data-mmd-swatch', String(n));
    g.setAttribute('data-mmd-depth', String(Math.min(d, 2)));
    painted++;
  });
  svg.querySelectorAll('path[data-id^="edge_"]').forEach((p) => {
    const m = /^edge_(\d+)_(\d+)$/.exec(p.getAttribute('data-id'));
    if (!m || !section.has(+m[2])) return;
    const i = section.get(+m[2]);
    const deep = (depth.get(+m[2]) || 1) > 1;
    addStyle(p, 'stroke: ' + v(i + 1, 'stroke', SWATCHES[i].stroke) + '; stroke-width: ' + (deep ? 1.5 : 2.5)
      + 'px; stroke-opacity: ' + (deep ? 0.55 : 0.8) + '; stroke-linecap: round;');
  });
  return painted;
}

module.exports = { paint, depths };
