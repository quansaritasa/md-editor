'use strict';

/* ================= mermaid swatches — the diagram colour collection =================
   One palette every diagram draws from, so charts are not all one mint. Each
   swatch pairs a pale fill with a mid-tone border and a dark ink of the same
   hue; the ink keeps at least 7:1 contrast on its fill (test/mermaid pins
   it), so text stays readable on every swatch, in every theme.

   Where they are used:
   - paint/swatch.js paints flowchart branches, class boxes, states and
     sequence participants from the ROTATION swatches, in turn;
   - an author picks one for a node with a class: `A:::swatch3`,
     `class A swatch3`, `cssClass "A" swatch3`, or by name (`swatchRose`);
   - mermaid-theme.js hands them to mermaid as its colour scale, which
     mindmaps, timelines, journeys and pie charts draw from.
   A theme may retune any swatch with --mermaid-swatch-N-fill / -stroke / -ink
   (N from 1). Numbers are stable: a new swatch is appended, never inserted.
   Mint is the diagram's base colour and slate a neutral, so automatic
   colouring (ROTATION) leaves both to authors.

   The palette is plain data with no dependency, so other apps reuse it:
   require('md-editor/swatches'), MdEditor.features.swatches in the browser
   bundle, or css/swatches.css (--swatch-<name>-fill / -stroke / -ink and
   .swatch-<name> classes, written from toCss() by the build). */

const SWATCHES = [
  { name: 'amber', fill: '#fdf1cc', stroke: '#b7791f', ink: '#713f12' },
  { name: 'blue', fill: '#e0edfd', stroke: '#2f6fb8', ink: '#1e3a8a' },
  { name: 'rose', fill: '#fde7ec', stroke: '#be3455', ink: '#881337' },
  { name: 'violet', fill: '#efe8fb', stroke: '#6d4bc3', ink: '#4c1d95' },
  { name: 'lime', fill: '#eaf5d8', stroke: '#4d7c0f', ink: '#365314' },
  { name: 'peach', fill: '#fdeadb', stroke: '#c2622d', ink: '#7c2d12' },
  { name: 'sky', fill: '#dff4fa', stroke: '#0e7f9c', ink: '#164e63' },
  { name: 'fuchsia', fill: '#fae8f7', stroke: '#a8379a', ink: '#701a75' },
  { name: 'mint', fill: '#e6f4f1', stroke: '#0f766e', ink: '#134e4a' },
  { name: 'slate', fill: '#eceff3', stroke: '#64748b', ink: '#1e293b' },
  { name: 'red', fill: '#fde3dc', stroke: '#e5322d', ink: '#7a1d0c' },
  { name: 'green', fill: '#d5f3de', stroke: '#1f9d55', ink: '#14532d' },
  { name: 'indigo', fill: '#e3e5fc', stroke: '#3a50e0', ink: '#2a2780' },
  { name: 'gold', fill: '#fbf6c0', stroke: '#c9a400', ink: '#574600' },
  { name: 'cocoa', fill: '#efe3d8', stroke: '#7c4a2d', ink: '#45230f' },
  { name: 'navy', fill: '#dee3ee', stroke: '#1f3a68', ink: '#13264a' },
  { name: 'berry', fill: '#f7dde9', stroke: '#9b1050', ink: '#650a33' },
];

// Automatic colouring order, as SWATCHES indexes: every swatch but mint and
// slate, warm and cool alternating so neighbours never look alike.
const ROTATION = ['amber', 'blue', 'rose', 'violet', 'lime', 'peach', 'sky', 'fuchsia',
  'green', 'indigo', 'gold', 'berry', 'navy', 'red', 'cocoa']
  .map((n) => SWATCHES.findIndex((s) => s.name === n));
// The k-th automatic swatch (0-based index into SWATCHES).
const rotate = (k) => ROTATION[k % ROTATION.length];

// "swatch3" | "swatchRose" -> 0-based index, else -1. No hyphen: class
// diagrams reject one in a class name.
function pickOf(cls) {
  const m = /^swatch([A-Za-z]+|\d+)$/.exec(cls || '');
  if (!m) return -1;
  if (/^\d+$/.test(m[1])) {
    const n = +m[1];
    return n >= 1 && n <= SWATCHES.length ? n - 1 : -1;
  }
  return SWATCHES.findIndex((s) => s.name === m[1].toLowerCase());
}

const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
// White text on a border colour when it reads at 4.5:1, else dark ink.
const labelOn = (hex) => (1.05 / (lum(hex) + 0.05) >= 4.5 ? '#ffffff' : '#1f2937');

// mermaid's colour scales, from the swatches in rotation order: cScale
// (mindmap, timeline, kanban, radar, treemap, packet), pie, journey
// (fillType), gitGraph branches, quadrants, venn sets and xychart series.
function scaleVars() {
  const out = {};
  const sw = (i) => SWATCHES[rotate(i)];
  for (let i = 0; i < 12; i++) {
    const s = sw(i);
    out['cScale' + i] = s.fill;
    out['cScalePeer' + i] = s.stroke;
    out['cScaleLabel' + i] = s.ink;
    out['pie' + (i + 1)] = s.fill;
  }
  for (let i = 0; i < 8; i++) {
    out['fillType' + i] = sw(i).fill;
    out['git' + i] = sw(i).stroke;
    out['gitBranchLabel' + i] = labelOn(sw(i).stroke);
    out['venn' + (i + 1)] = sw(i).stroke;
  }
  for (let q = 1; q <= 4; q++) {
    out['quadrant' + q + 'Fill'] = sw(q - 1).fill;
    out['quadrant' + q + 'TextFill'] = sw(q - 1).ink;
  }
  out.quadrantPointFill = '#334155';
  out.quadrantPointTextFill = '#1f2937';
  out.quadrantInternalBorderStrokeFill = '#ffffff';
  out.quadrantExternalBorderStrokeFill = '#cbd5e1';
  out.pieStrokeColor = '#ffffff';
  out.xyChart = { plotColorPalette: ROTATION.map((i) => SWATCHES[i].stroke).join(', ') };
  return out;
}

// The palette as a stylesheet any app can link: custom properties on :root
// and a .swatch-<name> class that paints fill, border and text.
function toCss() {
  const vars = SWATCHES.map((s) => ['fill', 'stroke', 'ink']
    .map((k) => '  --swatch-' + s.name + '-' + k + ': ' + s[k] + ';').join('\n')).join('\n');
  const classes = SWATCHES.map((s) => '.swatch-' + s.name + ' { background: var(--swatch-' + s.name
    + '-fill); border-color: var(--swatch-' + s.name + '-stroke); color: var(--swatch-' + s.name + '-ink); }');
  return '/* Generated from src/features/mermaid/mermaid-swatches.js by npm run build. Do not edit. */\n'
    + ':root {\n' + vars + '\n}\n\n' + classes.join('\n') + '\n';
}

module.exports = { SWATCHES, ROTATION, rotate, pickOf, scaleVars, toCss };
