'use strict';

/* Inline-style helpers shared by the painters (swatch.js, mindmap.js).
   mermaid's own <style> is keyed by the SVG's id, so painting inline is the
   one way to outrank it without !important. */

// Append `css` to an element's inline style, keeping what is there.
function addStyle(el, css) {
  const had = (el.getAttribute('style') || '').replace(/undefined/g, '').replace(/^;+|;+$/g, '').trim();
  el.setAttribute('style', had ? had.replace(/;?$/, '; ') + css : css);
}

// var(--mermaid-swatch-N-part, fallback): a theme may retune any swatch.
const swatchVar = (n, part, val) => 'var(--mermaid-swatch-' + n + '-' + part + ', ' + val + ')';

const hasFill = (el) => /(^|;)\s*fill\s*:/.test(el.getAttribute('style') || '');

// url(#id-suffix): a copy of marker `id` drawn in `color`, made on first use.
// Arrowheads are <marker>s every line shares, so a coloured line needs its
// own copy to keep its head the same colour.
function markerCopy(svg, id, suffix, color) {
  const copyId = id + '-' + suffix;
  if (!svg.querySelector('[id="' + copyId + '"]')) {
    const m = svg.querySelector('[id="' + id + '"]');
    if (!m) return null;
    const copy = m.cloneNode(true);
    copy.setAttribute('id', copyId);
    copy.querySelectorAll('*').forEach((c) => {
      const filled = c.getAttribute('fill') !== 'none';
      addStyle(c, (filled ? 'fill: ' + color + '; ' : '') + 'stroke: ' + color + ';');
    });
    m.parentNode.insertBefore(copy, m.nextSibling);
  }
  return 'url(#' + copyId + ')';
}

// Point a line's marker-end / marker-start at copies drawn in `color`.
function recolorMarkers(svg, el, suffix, color) {
  ['marker-end', 'marker-start'].forEach((attr) => {
    const m = /^url\(#([^)]+)\)$/.exec(el.getAttribute(attr) || '');
    const url = m && markerCopy(svg, m[1], suffix, color);
    if (url) el.setAttribute(attr, url);
  });
}

module.exports = { addStyle, swatchVar, hasFill, recolorMarkers };
