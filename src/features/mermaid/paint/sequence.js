'use strict';

/* ================= sequence messages coloured by direction =================
   mermaid draws every message in one line colour, so a call, its reply and a
   participant's call to itself look alike. This colours each by direction:
   - forward (left to right): blue — usually a request;
   - back (right to left): peach — usually a reply;
   - self (a loop back to the same lifeline): violet.
   Line, arrowhead and the message text above it all take the colour; the
   text uses the swatch's darker ink so it stays readable.

   Arrowheads are <marker>s every message shares, so each direction gets its
   own copy of the marker it uses, id suffixed -fwd / -back / -self. A theme may
   retune --mermaid-seq-forward / -back / -self and their -ink. Painted inline
   (see paint-style.js), so it beats mermaid's id-keyed line colour. */

const { SWATCHES } = require('../mermaid-swatches');
const { addStyle, recolorMarkers } = require('./paint-style');

const sw = (name) => SWATCHES.find((s) => s.name === name);
const DIRS = {
  forward: { suffix: 'fwd', s: sw('blue') },
  back: { suffix: 'back', s: sw('peach') },
  self: { suffix: 'self', s: sw('violet') },
};
const line = (dir) => 'var(--mermaid-seq-' + dir + ', ' + DIRS[dir].s.stroke + ')';
const ink = (dir) => 'var(--mermaid-seq-' + dir + '-ink, ' + DIRS[dir].s.ink + ')';

function directionOf(el) {
  if (el.tagName.toLowerCase() !== 'line') return 'self';
  return +el.getAttribute('x2') >= +el.getAttribute('x1') ? 'forward' : 'back';
}

// Colour one sequence SVG's messages. Returns how many were painted.
function paint(svg) {
  if (!svg || !svg.querySelectorAll) return 0;
  const msgs = Array.from(svg.querySelectorAll('.messageLine0, .messageLine1'));
  const texts = Array.from(svg.querySelectorAll('text.messageText'));
  const paired = texts.length === msgs.length;
  msgs.forEach((el, k) => {
    const dir = directionOf(el);
    addStyle(el, 'stroke: ' + line(dir) + ';');
    el.setAttribute('data-mmd-dir', dir);
    recolorMarkers(svg, el, DIRS[dir].suffix, line(dir));
    if (paired) addStyle(texts[k], 'fill: ' + ink(dir) + ';');
  });
  return msgs.length;
}

module.exports = { paint, directionOf };
