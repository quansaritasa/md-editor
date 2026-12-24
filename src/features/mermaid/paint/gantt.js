'use strict';

/* ================= gantt sections in swatches =================
   mermaid gives a gantt four section colours and repeats them. This paints
   section k from the k-th automatic swatch instead (mermaid-init.js raises
   gantt.numberSectionStyles so every section keeps its own number):
   - the section's background band: the pale fill, faint;
   - its task bars: the fill with the border colour, label in the ink;
   - its title on the left: the ink.
   A done task keeps mermaid's grey and takes only the border; a critical one
   keeps mermaid's red entirely, so both still read at a glance. Painted
   inline (see paint-style.js); --mermaid-swatch-N-* retunes it. */

const { SWATCHES, rotate } = require('../mermaid-swatches');
const { addStyle, swatchVar: v } = require('./paint-style');

// The section number in a class like "section3", "task3", "done3", "taskText3".
function sectionOf(el, prefixes) {
  for (const c of Array.from(el.classList || [])) {
    const m = /^([A-Za-z]+?)(\d+)$/.exec(c);
    if (m && prefixes.includes(m[1])) return +m[2];
  }
  return -1;
}

const swatch = (sec) => { const i = rotate(sec); return { n: i + 1, s: SWATCHES[i] }; };
const has = (el, c) => el.classList.contains(c);

// Colour one gantt SVG. Returns how many task bars were painted.
function paint(svg) {
  let painted = 0;
  svg.querySelectorAll('rect.section').forEach((r) => {
    const sec = sectionOf(r, ['section']);
    if (sec < 0) return;
    const { n, s } = swatch(sec);
    addStyle(r, 'fill: ' + v(n, 'fill', s.fill) + '; opacity: 0.55;');
  });
  svg.querySelectorAll('text.sectionTitle').forEach((t) => {
    const sec = sectionOf(t, ['sectionTitle']);
    if (sec < 0) return;
    const { n, s } = swatch(sec);
    addStyle(t, 'fill: ' + v(n, 'ink', s.ink) + ';');
  });
  svg.querySelectorAll('rect.task').forEach((r) => {
    const sec = sectionOf(r, ['task', 'done', 'active', 'crit', 'activeCrit', 'doneCrit']);
    if (sec < 0 || ['crit', 'activeCrit', 'doneCrit'].some((c) => has(r, c + sec))) return;
    const { n, s } = swatch(sec);
    const stroke = 'stroke: ' + v(n, 'stroke', s.stroke) + ';';
    addStyle(r, has(r, 'done' + sec) ? stroke : 'fill: ' + v(n, 'fill', s.fill) + '; ' + stroke);
    r.setAttribute('data-mmd-swatch', String(n));
    painted++;
  });
  svg.querySelectorAll('text.taskText').forEach((t) => {
    const sec = sectionOf(t, ['taskText']);
    if (sec < 0 || /crit/i.test(t.getAttribute('class') || '')) return;
    const { n, s } = swatch(sec);
    addStyle(t, 'fill: ' + v(n, 'ink', s.ink) + ';');
  });
  return painted;
}

module.exports = { paint, sectionOf };
