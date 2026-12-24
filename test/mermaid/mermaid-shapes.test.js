'use strict';

/* ER table frames, sequence message directions and line colours. A rounded
   frame per table (clip, backing card, outline), a colour per message
   direction — with its own arrowhead copy — and arrows and lifelines in their
   node's border colour are the features, so they are pinned here. */
// Ids: mermaid.shapes.frames, mermaid.lines.base

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { makePage } = require('../helpers/dom');

const erCard = require('../../src/features/mermaid/paint/er-card');
const sequence = require('../../src/features/mermaid/paint/sequence');
const swatch = require('../../src/features/mermaid/paint/swatch');

const fixture = (name) => fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'mermaid', 'mermaid-' + name + '.svg'), 'utf8');

function mount(svgMarkup) {
  const p = makePage();
  p.content.innerHTML = '<div class="mermaid">' + svgMarkup + '</div>';
  return p.content.querySelector('svg');
}

test('every ER table gets a rounded clip, backing card and frame, once', () => {
  const svg = mount(fixture('er'));
  const tables = svg.querySelectorAll('g.node > g.outer-path').length;
  assert.ok(tables > 0);
  assert.strictEqual(erCard.frame(svg), tables);
  const g = svg.querySelector('g.outer-path').parentNode;
  const clip = g.querySelector('clipPath');
  assert.ok(clip && clip.id.includes('-erclip-'));
  assert.strictEqual(g.querySelector('.outer-path').getAttribute('clip-path'), 'url(#' + clip.id + ')');
  assert.strictEqual(g.querySelector('rect.mmd-er-frame').getAttribute('rx'), '14');
  assert.match(g.querySelector('rect.mmd-er-frame').getAttribute('style'), /fill: none/);
  assert.strictEqual(erCard.frame(svg), 0, 'a second pass adds nothing');
  assert.strictEqual(erCard.frame(mount('<svg class="flowchart"></svg>')), 0);
});

test('a table box is read from its path', () => {
  const p = makePage();
  p.content.innerHTML = '<svg><path d="M-10 -20 L10 -20 L10 20 L-10 20"></path></svg>';
  assert.deepStrictEqual(erCard.boxOf(p.content.querySelector('path')), { x: -10, y: -20, w: 20, h: 40 });
});

test('sequence messages are coloured forward, back and self, each with its own arrowhead', () => {
  const svg = mount('<svg aria-roledescription="sequence"><defs><marker id="s-arrowhead"><path d="M0 0"></path></marker></defs>'
    + '<text class="messageText">go</text><line class="messageLine0" x1="10" x2="90" marker-end="url(#s-arrowhead)"></line>'
    + '<text class="messageText">ok</text><line class="messageLine1" x1="90" x2="10" marker-end="url(#s-arrowhead)"></line>'
    + '<text class="messageText">me</text><path class="messageLine0" marker-end="url(#s-arrowhead)"></path></svg>');
  assert.strictEqual(sequence.paint(svg), 3);
  const msgs = [...svg.querySelectorAll('.messageLine0, .messageLine1')];
  assert.deepStrictEqual(msgs.map((m) => m.getAttribute('data-mmd-dir')), ['forward', 'back', 'self']);
  assert.deepStrictEqual(msgs.map((m) => m.getAttribute('marker-end')),
    ['url(#s-arrowhead-fwd)', 'url(#s-arrowhead-back)', 'url(#s-arrowhead-self)']);
  assert.ok(svg.querySelector('#s-arrowhead-back path').getAttribute('style').includes('--mermaid-seq-back'));
  assert.match(svg.querySelectorAll('text.messageText')[1].getAttribute('style'), /--mermaid-seq-back-ink/);
});

test('a flowchart arrow takes its base node border, arrowhead too; trunk arrows keep mermaid colour', () => {
  const svg = mount(fixture('flow'));
  swatch.paint(svg);
  const edges = [...svg.querySelectorAll('path[data-edge="true"]')];
  const coloured = edges.filter((e) => e.hasAttribute('data-mmd-swatch'));
  assert.ok(coloured.length > 0);
  coloured.forEach((e) => {
    const n = e.getAttribute('data-mmd-swatch');
    const from = [...svg.querySelectorAll('g.node')].find((g) => e.getAttribute('data-id').startsWith('L_' + g.id.split('-flowchart-')[1].replace(/-\d+$/, '') + '_'));
    assert.strictEqual(from.getAttribute('data-mmd-swatch'), n);
    assert.match(e.getAttribute('style'), new RegExp('stroke: var\\(--mermaid-swatch-' + n + '-stroke'));
    const marker = /url\(#([^)]+)\)/.exec(e.getAttribute('marker-end'))[1];
    assert.ok(marker.endsWith('-sw' + n));
    assert.match(svg.querySelector('[id="' + marker + '"] path').getAttribute('style'), /--mermaid-swatch-/);
  });
  const trunk = edges.find((e) => e.getAttribute('data-id') === 'L_A_B_0');
  assert.ok(!trunk.hasAttribute('data-mmd-swatch'), 'the root is unpainted, so its arrow is too');
});

test('an arrow with its own linkStyle stroke is left alone', () => {
  const svg = mount('<svg id="s" aria-roledescription="flowchart-v2">'
    + '<g class="node default swatch3" id="s-flowchart-A-0"><rect class="basic label-container"></rect></g>'
    + '<g class="node default" id="s-flowchart-B-1"><rect class="basic label-container"></rect></g>'
    + '<path data-edge="true" data-id="L_A_B_0" style="stroke: red;"></path></svg>');
  swatch.paint(svg);
  assert.strictEqual(svg.querySelector('path').getAttribute('style'), 'stroke: red;');
});

test('a lifeline takes the border of its participant top box', () => {
  const actor = (n, k) => '<g><line id="actor' + k + '" class="actor-line 200" name="' + n + '"></line>'
    + '<g id="root-' + k + '"><rect class="actor actor-top" name="' + n + '"></rect><text class="actor">' + n + '</text></g></g>';
  const svg = mount('<svg aria-roledescription="sequence">' + actor('A', 1) + actor('B', 2) + '</svg>');
  swatch.paint(svg);
  assert.match(svg.querySelector('#actor1').getAttribute('style'), /stroke: var\(--mermaid-swatch-1-stroke/);
  assert.match(svg.querySelector('#actor2').getAttribute('style'), /stroke: var\(--mermaid-swatch-2-stroke/);
});

test('an actor stick figure takes its swatch, and its lifeline the border', () => {
  const svg = mount('<svg aria-roledescription="sequence"><g><line class="actor-line" name="U"></line></g>'
    + '<g class="actor-man actor-top" name="U"><line></line><circle></circle><text class="actor actor-man">U</text></g></svg>');
  assert.strictEqual(swatch.paint(svg), 1);
  assert.match(svg.querySelector('circle').getAttribute('style'), /fill: var\(--mermaid-swatch-1-fill/);
  assert.match(svg.querySelector('g.actor-man line').getAttribute('style'), /stroke: var\(--mermaid-swatch-1-stroke/);
  assert.match(svg.querySelector('line.actor-line').getAttribute('style'), /stroke: var\(--mermaid-swatch-1-stroke/);
});
