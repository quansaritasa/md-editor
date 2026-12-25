'use strict';

/* Icons for the diagram zoom buttons. Drawn on a 16-unit box around its own
   centre, so the glyph sits in the middle of the round button whatever font
   the host page uses — text glyphs (−, +, ⊕, ⛶) each sat at a different
   height. Strokes take currentColor, so themes colour them as they did text. */

const OPEN = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" '
  + 'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';

const ICONS = {
  minus: '<path d="M3.5 8h9"/>',
  plus: '<path d="M3.5 8h9M8 3.5v9"/>',
  reset: '<path d="M2.25 8a5.75 5.75 0 1 0 5.75-5.75 6.2 6.2 0 0 0-4.3 1.75L2.25 5.4"/><path d="M2.25 2.25v3.15h3.15"/>',
  fullscreen: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
};

function iconSvg(name) {
  return ICONS[name] ? OPEN + ICONS[name] + '</svg>' : '';
}

module.exports = { iconSvg };
