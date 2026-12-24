'use strict';

/* Swatches — the shared diagram colours. Readable ink on every fill, the
   author's pick by class, class boxes and sequence participants in turn, and
   ER left to degree colouring are the feature, so they are pinned here. */
// Ids: mermaid.swatch.palette

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { makePage } = require('../helpers/dom');

const { SWATCHES, ROTATION, pickOf, scaleVars, toCss } = require('../../src/features/mermaid/mermaid-swatches');
const { oklabDistance } = require('../helpers/color');
const swatch = require('../../src/features/mermaid/paint/swatch');

const fixture = (name) => fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'mermaid', 'mermaid-' + name + '.svg'), 'utf8');

function mount(svgMarkup) {
  const p = makePage();
  p.content.innerHTML = '<div class="mermaid">' + svgMarkup + '</div>';
  return p.content.querySelector('svg');
}

// WCAG relative luminance contrast of two #rrggbb colours.
function contrast(a, b) {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('every swatch ink reads on its fill at 7:1 or better', () => {
  assert.ok(SWATCHES.length >= 10);
  SWATCHES.forEach((s) => assert.ok(contrast(s.ink, s.fill) >= 7, s.name + ' ' + contrast(s.ink, s.fill).toFixed(2)));
});

test('swatches added after the first ten stay clearly apart from every other', () => {
  // The first ten predate this check; each later one must keep its border
  // 8+ and its fill 1.8+ OKLab units (x100) from every swatch.
  SWATCHES.slice(10).forEach((s) => SWATCHES.forEach((o) => {
    if (o === s) return;
    assert.ok(oklabDistance(s.stroke, o.stroke) >= 8, s.name + '/' + o.name + ' stroke');
    assert.ok(oklabDistance(s.fill, o.fill) >= 1.8, s.name + '/' + o.name + ' fill');
  }));
});

test('automatic colouring uses every swatch once, leaving mint and slate to authors', () => {
  const names = ROTATION.map((i) => SWATCHES[i].name);
  assert.strictEqual(new Set(names).size, SWATCHES.length - 2);
  assert.ok(!names.includes('mint') && !names.includes('slate'));
  assert.deepStrictEqual(names.slice(0, 8), ['amber', 'blue', 'rose', 'violet', 'lime', 'peach', 'sky', 'fuchsia']);
});

test('css/swatches.css is the palette as written by toCss()', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'css', 'swatches.css'), 'utf8');
  assert.strictEqual(css, toCss(), 'run npm run build to regenerate css/swatches.css');
  assert.match(css, /--swatch-berry-ink: #650a33;/);
  assert.match(css, /\.swatch-red \{/);
});

test('an author picks a swatch by number or by name', () => {
  assert.strictEqual(pickOf('swatch3'), 2);
  assert.strictEqual(pickOf('swatchRose'), SWATCHES.findIndex((s) => s.name === 'rose'));
  assert.strictEqual(pickOf('swatch0'), -1);
  assert.strictEqual(pickOf('swatch99'), -1);
  assert.strictEqual(pickOf('default'), -1);
});

test('the swatches are mermaid colour scale too', () => {
  const v = scaleVars();
  assert.strictEqual(v.cScale0, SWATCHES[0].fill);
  assert.strictEqual(v.cScaleLabel1, SWATCHES[1].ink);
  assert.strictEqual(v.pie3, SWATCHES[2].fill);
  assert.strictEqual(v.cScale8, SWATCHES[ROTATION[8]].fill);
});

test('a picked node takes its swatch and the ink for its label', () => {
  const svg = mount('<svg id="s" aria-roledescription="flowchart-v2"><g class="node default swatch4" id="s-flowchart-A-0">'
    + '<rect class="basic label-container"></rect><text>A</text></g></svg>');
  assert.strictEqual(swatch.paint(svg), 1);
  const g = svg.querySelector('g.node');
  assert.strictEqual(g.getAttribute('data-mmd-swatch'), '4');
  assert.match(g.getAttribute('style'), /--mmd-ink: var\(--mermaid-swatch-4-ink, #4c1d95\)/);
  assert.match(g.querySelector('rect').getAttribute('style'), /fill: var\(--mermaid-swatch-4-fill, #efe8fb\)/);
  assert.match(g.querySelector('text').getAttribute('style'), /fill: var\(--mermaid-swatch-4-ink/);
});

test('class boxes take the swatches in turn', () => {
  const svg = mount(fixture('cls'));
  const nodes = [...svg.querySelectorAll('g.node')];
  assert.ok(swatch.paint(svg) > 0);
  nodes.forEach((g, k) => assert.strictEqual(g.getAttribute('data-mmd-swatch'), String(ROTATION[k] + 1)));
});

test('ER tables take swatches, linked tables never alike: band in the fill, frame in the border', () => {
  const svg = mount(fixture('er'));
  const nodes = [...svg.querySelectorAll('g.node')];
  assert.strictEqual(swatch.paint(svg), nodes.length);
  const of = (key) => nodes.find((g) => g.id.includes('-' + key + '-')).getAttribute('data-mmd-swatch');
  svg.querySelectorAll('path[data-edge="true"]').forEach((p) => {
    const m = /entity-(\w+?)-\d+_entity-(\w+?)-\d+/.exec(p.getAttribute('data-id'));
    if (m && m[1] !== m[2]) assert.notStrictEqual(of(m[1]), of(m[2]), m[1] + '/' + m[2]);
  });
  nodes.forEach((g) => {
    const n = +g.getAttribute('data-mmd-swatch');
    assert.ok(n > 0);
    const band = g.querySelector(':scope > g.outer-path path[stroke="none"]');
    const fill = new RegExp('fill: var\\(--mermaid-swatch-' + n + '-fill');
    const stroke = new RegExp('stroke: var\\(--mermaid-swatch-' + n + '-stroke');
    if (!band) { // a table with no columns is one plain box
      const box = g.querySelector('.label-container');
      assert.match(box.getAttribute('style'), fill);
      assert.match(box.getAttribute('style'), stroke);
      return;
    }
    assert.match(band.getAttribute('style'), fill);
    assert.match(g.querySelector(':scope > .mmd-er-frame').getAttribute('style'), stroke);
  });
});

test('50 tables: linked ones always differ, and all fifteen colours share the load', () => {
  const { colorGraph } = require('../../src/features/mermaid/paint/graph-color');
  const nodes = Array.from({ length: 50 }, (_, i) => ({ i }));
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed % 50; };
  const edges = nodes.slice(1).map((n, k) => ({ from: n, to: nodes[rnd() % (k + 1)] }));
  for (let k = 0; k < 30; k++) edges.push({ from: nodes[rnd()], to: nodes[rnd()] });
  const colors = colorGraph(nodes, edges, [[nodes[0], 2]]);
  assert.strictEqual(colors.get(nodes[0]), 2, 'an author pick is kept');
  edges.forEach((e) => { if (e.from !== e.to) assert.notStrictEqual(colors.get(e.from), colors.get(e.to)); });
  const counts = ROTATION.map((i) => [...colors.values()].filter((c) => c === i).length);
  assert.ok(Math.min(...counts) >= 2 && Math.max(...counts) <= 5, counts.join(','));
});

test('gantt sections take the swatches; done keeps grey, critical keeps red', () => {
  const svg = mount('<svg aria-roledescription="gantt"><rect class="section section1"></rect>'
    + '<rect class="task task0"></rect><rect class="task done1"></rect><rect class="task crit0"></rect>'
    + '<text class="taskText taskText0">a</text><text class="taskText taskText0 critText0">c</text>'
    + '<text class="sectionTitle sectionTitle1">S</text></svg>');
  assert.strictEqual(swatch.paint(svg), 2);
  const [band, task, done, crit] = svg.querySelectorAll('rect');
  const n = (sec) => ROTATION[sec] + 1;
  assert.match(band.getAttribute('style'), new RegExp('--mermaid-swatch-' + n(1) + '-fill'));
  assert.match(task.getAttribute('style'), new RegExp('fill: var\\(--mermaid-swatch-' + n(0) + '-fill.*stroke: var\\(--mermaid-swatch-' + n(0) + '-stroke'));
  assert.doesNotMatch(done.getAttribute('style'), /fill:/);
  assert.strictEqual(crit.getAttribute('style'), null);
  const [txt, critTxt, title] = svg.querySelectorAll('text');
  assert.match(txt.getAttribute('style'), new RegExp('--mermaid-swatch-' + n(0) + '-ink'));
  assert.strictEqual(critTxt.getAttribute('style'), null);
  assert.match(title.getAttribute('style'), new RegExp('--mermaid-swatch-' + n(1) + '-ink'));
});

test('sequence participants take the swatches in turn, with their names in ink', () => {
  const actor = (n) => '<g><rect class="actor actor-top"></rect><text class="actor">' + n + '</text></g>';
  const svg = mount('<svg aria-roledescription="sequence">' + actor('A') + actor('B') + '</svg>');
  assert.strictEqual(swatch.paint(svg), 2);
  const rects = svg.querySelectorAll('rect.actor');
  assert.match(rects[1].getAttribute('style'), /--mermaid-swatch-2-fill/);
  assert.match(svg.querySelectorAll('text.actor')[1].getAttribute('style'), /--mermaid-swatch-2-ink/);
});

test('a mindmap is painted by depth: solid root, tinted heads, white leaves, links in the section colour', () => {
  const node = (n, sec) => '<g class="node mindmap-node ' + sec + '" id="m-node_' + n + '"><rect class="basic label-container"></rect></g>';
  const edge = (a, b) => '<path class="edge" data-edge="true" data-id="edge_' + a + '_' + b + '"></path>';
  const svg = mount('<svg aria-roledescription="mindmap">' + node(0, 'section-root section--1') + node(1, 'section-0')
    + node(2, 'section-0') + edge(0, 1) + edge(1, 2) + '</svg>');
  assert.strictEqual(swatch.paint(svg), 3);
  const g = (n) => svg.querySelector('#m-node_' + n);
  assert.deepStrictEqual([0, 1, 2].map((n) => g(n).getAttribute('data-mmd-depth')), ['0', '1', '2']);
  assert.match(g(0).querySelector('rect').getAttribute('style'), /fill: var\(--mermaid-swatch-9-stroke/);
  assert.match(g(1).querySelector('rect').getAttribute('style'), /fill: var\(--mermaid-swatch-1-fill/);
  assert.match(g(2).querySelector('rect').getAttribute('style'), /fill: #ffffff/);
  assert.match(svg.querySelector('[data-id="edge_1_2"]').getAttribute('style'), /stroke: var\(--mermaid-swatch-1-stroke/);
});
