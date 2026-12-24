'use strict';

// Each theme eats a different amount of the element before the text begins:
// some wrap content in a padded <section>, some do not, so the same 1000px
// yields a different text column per theme. Measuring the hidden part and
// adding it back means the number a host shows always IS the text width.
// Measured rather than tabulated: change a theme's padding and this follows.
// A host may keep several <section>s and show only one — an EPUB reader paging
// through chapters does exactly that. Probing a display:none section measures
// 0 and so reports the element's ENTIRE width as inset, which then inflates
// max-width past the pane and the column reads as uncapped. Take the first
// section that is actually laid out, and treat an unmeasurable probe as no
// inset rather than as a huge one.
function measureInset(root) {
  try {
    let host = root;
    for (const s of root.querySelectorAll('section')) {
      if (s.getBoundingClientRect().width > 0) { host = s; break; }
    }
    const probe = root.ownerDocument.createElement('div');
    probe.style.cssText = 'display:block;width:auto;margin:0;padding:0;border:0;height:0';
    host.appendChild(probe);
    const probeW = probe.getBoundingClientRect().width;
    const inset = root.getBoundingClientRect().width - probeW;
    probe.remove();
    if (!(probeW > 0)) return 0;
    return Number.isFinite(inset) ? Math.max(0, Math.round(inset)) : 0;
  } catch (e) { return 0; }
}

const BOUNDS = { width: [320, 4000], font: [10, 48], code: [8, 40] };

function clampLayout(key, raw, fallback) {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  const [lo, hi] = BOUNDS[key];
  return Math.min(hi, Math.max(lo, n));
}

function escapeId(id) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(id);
  return String(id).replace(/([^\w-])/g, '\\$1');
}

// Themes size h1-h4 in rem (relative to <html>), while layout overrides
// font-size on the mount element. Measure the theme's natural heading sizes
// against its natural body size so changing `font` scales headings
// proportionally without breaking any theme's hierarchy.
function measureHeadingRules(root, selector, fontPx, styleNode) {
  const win = root && root.ownerDocument && root.ownerDocument.defaultView;
  if (!win || !win.getComputedStyle) return '';
  const doc = root.ownerDocument;
  const prev = styleNode.textContent;
  styleNode.textContent = '';
  try {
    const basePx = parseFloat(win.getComputedStyle(root).fontSize);
    if (!Number.isFinite(basePx) || basePx <= 0) return '';
    const ratio = fontPx / basePx;
    if (Math.abs(ratio - 1) < 0.01) return '';
    const rules = [];
    for (const tag of ['h1', 'h2', 'h3', 'h4']) {
      const probe = doc.createElement(tag);
      probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;margin:0;padding:0';
      root.appendChild(probe);
      const px = parseFloat(win.getComputedStyle(probe).fontSize);
      probe.remove();
      if (Number.isFinite(px) && px > 0) {
        rules.push(selector + ' ' + tag + ' { font-size: ' + +(px * ratio).toFixed(2) + 'px; }');
      }
    }
    return rules.join('');
  } catch (e) {
    return '';
  } finally {
    styleNode.textContent = prev;
  }
}

module.exports = { measureInset, measureHeadingRules, clampLayout, escapeId };
