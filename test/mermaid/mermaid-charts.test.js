'use strict';

/* The other chart types: swatches for the charts mermaid colours its own way,
   the colour scales fed from the swatches, bars as swatch cards, labels
   centred in their boxes, and the modern chart sheet wired in. */
// Ids: mermaid.charts.swatches

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { makePage } = require('../helpers/dom');
const swatch = require('../../src/features/mermaid/paint/swatch');
const centre = require('../../src/features/mermaid/paint/text-centre');

function mount(svgMarkup) {
  const p = makePage();
  p.content.innerHTML = '<div class="mermaid">' + svgMarkup + '</div>';
  return p.content.querySelector('svg');
}

test('charts mermaid colours its own way take the swatches: kanban, packet, sankey, requirement, block', () => {
  const kan = mount('<svg aria-roledescription="kanban"><g class="cluster section-1"><rect x="0" width="100"></rect></g>'
    + '<g class="cluster section-2"><rect x="120" width="100"></rect></g><g class="items">'
    + '<g class="node" transform="translate(170, 5)"><rect class="basic label-container"></rect></g></g></svg>');
  assert.strictEqual(swatch.paint(kan), 1);
  assert.strictEqual(kan.querySelector('g.items g.node').getAttribute('data-mmd-swatch'),
    kan.querySelectorAll('g.cluster')[1].getAttribute('data-mmd-swatch'), 'a card takes its column');
  const pkt = mount('<svg aria-roledescription="packet"><rect class="packetBlock"></rect><rect class="packetBlock"></rect>'
    + '<text class="packetLabel">a</text><text class="packetLabel">b</text></svg>');
  assert.strictEqual(swatch.paint(pkt), 2);
  assert.match(pkt.querySelectorAll('text')[1].getAttribute('style'), /-ink/);
  const san = mount('<svg aria-roledescription="sankey"><g class="nodes"><g class="node"><rect fill="#4e79a7"></rect></g>'
    + '<g class="node"><rect fill="#f28e2c"></rect></g></g><g class="links"><g class="link"><linearGradient>'
    + '<stop stop-color="#4e79a7"></stop><stop stop-color="#f28e2c"></stop></linearGradient></g></g></svg>');
  assert.strictEqual(swatch.paint(san), 2);
  const stops = san.querySelectorAll('stop');
  [0, 1].forEach((k) => assert.strictEqual(stops[k].getAttribute('style'),
    'stop-color: ' + /fill: ([^;]+);/.exec(san.querySelectorAll('rect')[k].getAttribute('style'))[1] + ';'));
  ['requirement', 'block'].forEach((role) => {
    const svg = mount('<svg aria-roledescription="' + role + '"><g class="node default"><rect class="basic label-container"></rect></g>'
      + '<g class="node default"><rect class="basic label-container"></rect></g></svg>');
    assert.strictEqual(swatch.paint(svg), 2, role);
  });
});

test('mermaid colour scales come from the swatches: git branches, journey, quadrants, xychart', () => {
  const { SWATCHES, ROTATION, scaleVars } = require('../../src/features/mermaid/mermaid-swatches');
  const v = scaleVars();
  assert.strictEqual(v.git0, SWATCHES[ROTATION[0]].stroke);
  assert.strictEqual(v.fillType1, SWATCHES[ROTATION[1]].fill);
  assert.strictEqual(v.quadrant4Fill, SWATCHES[ROTATION[3]].fill);
  assert.strictEqual(v.xyChart.plotColorPalette.split(', ').length, ROTATION.length);
  assert.ok(['#ffffff', '#1f2937'].includes(v.gitBranchLabel3));
});

test('radar curves, architecture tiles and C4 shapes take swatches; external C4 systems take slate', () => {
  const rad = mount('<svg aria-roledescription="radar"><path class="radarCurve-0"></path><path class="radarCurve-1"></path>'
    + '<rect class="radarLegendBox-1"></rect></svg>');
  assert.strictEqual(swatch.paint(rad), 2);
  assert.match(rad.querySelector('.radarCurve-1').getAttribute('style'), /fill-opacity: 0.16/);
  assert.match(rad.querySelector('rect').getAttribute('style'), /--mermaid-swatch-2-stroke/);
  const arch = mount('<svg aria-roledescription="architecture"><g class="architecture-service"><g><svg><g>'
    + '<rect style="fill: #087ebf;"></rect></g></svg></g></g></svg>');
  assert.strictEqual(swatch.paint(arch), 1);
  assert.match(arch.querySelector('rect').getAttribute('style'), /fill: var\(--mermaid-swatch-1-stroke/);
  const c4 = mount('<svg aria-roledescription="c4"><g class="node c4-shape c4-system"><rect class="basic label-container"'
    + ' style="fill:#1168BD !important"></rect><text>a</text></g><g class="node c4-shape c4-external">'
    + '<rect class="basic label-container"></rect></g></svg>');
  assert.strictEqual(swatch.paint(c4), 2);
  const [sys, ext] = c4.querySelectorAll('g.c4-shape');
  assert.match(sys.querySelector('rect').getAttribute('style'), /fill: var\(--mermaid-swatch-1-fill, #fdf1cc\) !important/);
  assert.strictEqual(ext.getAttribute('data-mmd-swatch'), '10');
});

test('a kanban card label is moved to the middle of its card', () => {
  const svg = mount('<svg aria-roledescription="kanban"><g class="cluster"><rect x="0" width="200"></rect></g><g class="items">'
    + '<g class="node" transform="translate(100, 5)"><rect class="basic label-container" x="-90" width="180"></rect>'
    + '<g class="label" transform="translate(-80, -12)"><foreignObject width="60"></foreignObject></g></g></g></svg>');
  swatch.paint(svg);
  assert.strictEqual(svg.querySelector('g.label').getAttribute('transform'), 'translate(-30, -12)');
});

test('the modern chart sheet is part of mermaid.css', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'css', 'mermaid.css'), 'utf8');
  assert.match(css, /@import "\.\/mermaid-charts\.css";/);
});

test('xychart bars are swatch cards, one swatch per series', () => {
  const svg = mount('<svg aria-roledescription="xychart"><g class="bar-plot-0"><rect></rect><rect></rect></g>'
    + '<g class="bar-plot-2"><rect></rect></g></svg>');
  assert.strictEqual(swatch.paint(svg), 3);
  const r = svg.querySelectorAll('rect');
  assert.match(r[1].getAttribute('style'), /fill: var\(--mermaid-swatch-1-fill.*stroke: var\(--mermaid-swatch-1-stroke/);
  assert.match(r[2].getAttribute('style'), /--mermaid-swatch-3-fill/);
});

test('a label is moved until its middle meets its box middle; an unmeasured one stays', () => {
  const svg = mount('<svg><rect id="b"></rect><g id="l" transform="translate(5, 10)"><text>x</text></g></svg>');
  const box = svg.querySelector('#b');
  const label = svg.querySelector('#l');
  assert.strictEqual(centre.centreY(label, box), false, 'jsdom lays nothing out');
  box.getBoundingClientRect = () => ({ top: 0, height: 40 });
  label.getBoundingClientRect = () => ({ top: 2, height: 10 });
  assert.strictEqual(centre.centreY(label, box), true);
  assert.strictEqual(label.getAttribute('transform'), 'translate(5, 23)');
});

test('settle centres timeline and gitGraph labels only', () => {
  const tl = mount('<svg aria-roledescription="timeline"><g class="timeline-node"><g><path class="node-bkg"></path></g>'
    + '<g transform="translate(95, 10)"><text>2024</text></g></g></svg>');
  tl.querySelector('path').getBoundingClientRect = () => ({ top: 0, height: 60 });
  tl.querySelector('g[transform]').getBoundingClientRect = () => ({ top: 10, height: 20 });
  assert.strictEqual(swatch.settle(tl), 1);
  assert.strictEqual(tl.querySelector('g[transform]').getAttribute('transform'), 'translate(95, 20)');
  const git = mount('<svg aria-roledescription="gitGraph"><rect class="branchLabelBkg label0"></rect>'
    + '<g class="branchLabel"><g class="label branch-label0" transform="translate(-70, -13)"><text>main</text></g></g></svg>');
  git.querySelector('rect').getBoundingClientRect = () => ({ top: 0, height: 22 });
  git.querySelector('g.label').getBoundingClientRect = () => ({ top: 0, height: 16 });
  assert.strictEqual(swatch.settle(git), 1);
  assert.strictEqual(git.querySelector('g.label').getAttribute('transform'), 'translate(-70, -10)');
  assert.strictEqual(swatch.settle(mount('<svg aria-roledescription="pie"></svg>')), 0);
});

test('treemap leaves take one swatch each at full strength; sections are slate frames', () => {
  const svg = mount('<svg aria-roledescription="treemap">'
    + '<g class="treemapSection"><rect class="treemapSection section0" style="display: none;"></rect></g>'
    + '<g class="treemapSection"><rect class="treemapSection section1" fill-opacity="0.6"></rect>'
    + '<text class="treemapSectionLabel">src</text></g>'
    + '<g class="treemapNode treemapLeafGroup leaf0"><rect class="treemapLeaf" fill-opacity="0.3"></rect><text class="treemapLabel">a</text></g>'
    + '<g class="treemapNode treemapLeafGroup leaf1"><rect class="treemapLeaf" fill-opacity="0.3"></rect><text class="treemapValue">1</text></g></svg>');
  assert.strictEqual(swatch.paint(svg), 2);
  const leaves = svg.querySelectorAll('g.treemapLeafGroup');
  assert.notStrictEqual(leaves[0].getAttribute('data-mmd-swatch'), leaves[1].getAttribute('data-mmd-swatch'));
  assert.match(leaves[0].querySelector('rect').getAttribute('style'), /fill-opacity: 1/);
  assert.match(leaves[1].querySelector('text').getAttribute('style'), /-ink/);
  assert.strictEqual(svg.querySelector('.section0').getAttribute('style'), 'display: none;', 'the root stays hidden');
  assert.match(svg.querySelector('.section1').getAttribute('style'), /swatch-10-fill/);
});

test('state arrows take the border of the state they leave, found by their first point', () => {
  const pts = (p) => Buffer.from(JSON.stringify(p)).toString('base64');
  const svg = mount('<svg aria-roledescription="stateDiagram"><g class="root">'
    + '<g class="clusters"><g class="statediagram-state statediagram-cluster"><g><rect class="outer" x="200" y="0" width="200" height="200"></rect></g></g></g>'
    + '<g class="edgePaths"><path data-edge="true" data-id="edge3" data-points="' + pts([{ x: 50, y: 20 }, { x: 200, y: 20 }]) + '"></path>'
    + '<path data-edge="true" data-id="edge5" data-points="' + pts([{ x: 400, y: 100 }, { x: 500, y: 100 }]) + '"></path>'
    + '<path data-edge="true" data-id="edge7" data-points="' + pts([{ x: 300, y: 70 }, { x: 300, y: 120 }]) + '"></path></g>'
    + '<g class="nodes"><g class="node statediagram-state" transform="translate(30, 20)"><rect class="basic label-container" x="-20" y="-10" width="40" height="20"></rect></g>'
    + '<g class="node statediagram-state" transform="translate(300, 60)"><rect class="basic label-container" x="-20" y="-10" width="40" height="20"></rect></g>'
    + '</g></g></svg>');
  swatch.paint(svg);
  const [a, inner] = svg.querySelectorAll('g.node');
  const [p0, p1, p2] = svg.querySelectorAll('path');
  assert.strictEqual(p0.getAttribute('data-mmd-swatch'), a.getAttribute('data-mmd-swatch'));
  assert.match(p0.getAttribute('style'), /stroke: var\(--mermaid-swatch-/);
  assert.strictEqual(p1.getAttribute('data-mmd-swatch'), null, 'an unpainted composite keeps mermaid\'s colour');
  assert.strictEqual(p2.getAttribute('data-mmd-swatch'), inner.getAttribute('data-mmd-swatch'), 'the inner state, not its composite');
});
