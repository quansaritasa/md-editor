'use strict';

/* ================= labels centred in their boxes =================
   mermaid places some labels from the top of their box, so the text rides
   high: timeline periods and events, and gitGraph branch names. This moves
   each label group down (or up) until its text's middle meets the box's.

   It measures the drawn page (getBoundingClientRect, scaled back to the
   label's own units), so it works for any font and any number of lines. A
   box not laid out yet (a diagram drawn hidden, or jsdom) measures zero and
   is left alone. The shift is written into the label's translate(), which
   the clones fullscreen and the minimap make keep. */

const TRANSLATE = /translate\(\s*(-?[\d.e]+)[\s,]*(-?[\d.e]+)?\s*\)/;

// Move `label` (a <g> with a translate) so its middle sits on `box`'s.
function centreY(label, box) {
  if (!label || !box || !label.getBoundingClientRect) return false;
  const b = box.getBoundingClientRect();
  const t = label.getBoundingClientRect();
  if (!b.height || !t.height) return false;
  const ctm = label.getScreenCTM && label.getScreenCTM();
  const scale = (ctm && ctm.d) || 1;
  const dy = ((b.top + b.height / 2) - (t.top + t.height / 2)) / scale;
  if (Math.abs(dy) < 0.5) return false;
  const m = TRANSLATE.exec(label.getAttribute('transform') || '');
  const x = m ? +m[1] : 0;
  const y = m ? +(m[2] || 0) : 0;
  const rest = (label.getAttribute('transform') || '').replace(TRANSLATE, '').trim();
  label.setAttribute('transform', ('translate(' + x + ', ' + (y + dy) + ') ' + rest).trim());
  return true;
}

// A timeline node: <g.timeline-node><g><path.node-bkg/>…</g><g transform>text</g></g>
function timeline(svg) {
  let moved = 0;
  svg.querySelectorAll('g.timeline-node').forEach((node) => {
    const box = node.querySelector(':scope > g > path.node-bkg');
    const label = Array.from(node.children).find((c) => c.tagName.toLowerCase() === 'g' && c.querySelector(':scope > text'));
    if (centreY(label, box)) moved++;
  });
  return moved;
}

// A branch: rect.branchLabelBkg.labelN, then g.branchLabel > g.label.branch-labelN.
function gitGraph(svg) {
  let moved = 0;
  svg.querySelectorAll('rect.branchLabelBkg').forEach((r) => {
    const m = /\blabel(\d+)\b/.exec(r.getAttribute('class') || '');
    const label = m && svg.querySelector('g.label.branch-label' + m[1]);
    if (centreY(label, r)) moved++;
  });
  return moved;
}

module.exports = { centreY, timeline, gitGraph };
