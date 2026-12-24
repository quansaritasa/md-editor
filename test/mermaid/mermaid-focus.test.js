'use strict';

/* Diagram focus — lighting a neighbourhood by click, hop reach, copies. */
// Ids: mermaid.focus.click

const test = require('node:test');
const assert = require('node:assert');
const graph = require('../../src/features/mermaid/mermaid-graph');
const focusLib = require('../../src/features/mermaid/viewer/focus');
const fs = require('fs');
const path = require('path');
const { makePage } = require('../helpers/dom');

function diagram(name) {
  const p = makePage();
  p.content.classList.add('md-editor');
  p.content.innerHTML = '<div class="mermaid-wrapper"><div class="mermaid">'
    + fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'mermaid', 'mermaid-' + name + '.svg'), 'utf8')
    + '</div></div>';
  return { p, el: p.content.querySelector('.mermaid'), svg: p.content.querySelector('svg') };
}
const pairs = (g) => g.edges.map((e) => e.from.name + '>' + e.to.name).sort();
const names = (set) => [...set].map((n) => n.name).sort();
// The tables a focus has lit, by name.
const lit = (svg) => [...svg.querySelectorAll('g.node.mmd-hit')]
  .map((el) => graph.shortName(el.id.slice(svg.id.length + 1))).sort();


test('a focus spans every copy, and a copy made mid-focus starts focused', () => {
  const { svg } = diagram('er');
  const copy = svg.cloneNode(true);
  const f = focusLib.create([svg, copy]);
  const key = f.graph.nodes.find((n) => n.name === 'PRODUCT').key;
  f.set(key);
  assert.strictEqual(copy.querySelectorAll('g.node.mmd-hit').length, 2);
  assert.strictEqual(focusLib.create([svg.cloneNode(true)]).key, key);
});

test('a click toggles focus; a drag does not', () => {
  const { p, svg } = diagram('er');
  const wrap = p.content.querySelector('.mermaid-wrapper');
  const f = focusLib.create([svg]);
  focusLib.bindClicks(wrap, f);
  const W = p.window;
  const node = f.graph.nodes.find((n) => n.name === 'CUSTOMER').el.querySelector('*') || svg;
  const press = (x2) => {
    node.dispatchEvent(new W.MouseEvent('mousedown', { bubbles: true, clientX: 10, clientY: 10 }));
    node.dispatchEvent(new W.MouseEvent('click', { bubbles: true, clientX: x2, clientY: 10 }));
  };
  press(60);
  assert.strictEqual(f.key, null, 'a 50px drag is a pan');
  press(11);
  assert.ok(f.key && f.key.includes('CUSTOMER'));
  press(11);
  assert.strictEqual(f.key, null, 'second click on the same table clears');
});

// A right click answers the same question one hop wider: this table's
// relations, and the relations of those. Left click narrows it back.
test('a right click lights two hops; a left click narrows it back', () => {
  const { p, svg } = diagram('er');
  const wrap = p.content.querySelector('.mermaid-wrapper');
  const f = focusLib.create([svg]);
  focusLib.bindClicks(wrap, f);
  const W = p.window;
  const order = f.graph.nodes.find((n) => n.name === 'ORDER');
  const target = order.el.querySelector('*') || svg;
  const at = (type, opts) => target.dispatchEvent(new W.MouseEvent(type,
    Object.assign({ bubbles: true, cancelable: true, clientX: 10, clientY: 10 }, opts)));

  at('mousedown', { button: 2 });
  assert.strictEqual(at('contextmenu', { button: 2 }), false, 'the browser menu is suppressed on a table');
  assert.ok(f.key.includes('ORDER'));
  assert.strictEqual(f.reach, 2);
  assert.deepStrictEqual(lit(svg), ['CUSTOMER', 'LINE_ITEM', 'ORDER', 'PRODUCT']);
  assert.strictEqual(svg.querySelectorAll('path[data-edge].mmd-hit').length, 3);
  assert.strictEqual(svg.getAttribute('data-mmd-hops'), '2');

  // A left click on the same table steps back to its direct relations; the
  // same table pressed that far clears.
  at('mousedown', { button: 0 });
  at('click', { button: 0 });
  assert.strictEqual(f.reach, 1);
  assert.deepStrictEqual(lit(svg), ['CUSTOMER', 'LINE_ITEM', 'ORDER']);
  at('mousedown', { button: 0 });
  at('click', { button: 0 });
  assert.strictEqual(f.key, null);

  // Off a table the event is the host's again: no focus, no suppression.
  f.set(order.key, 2);
  at('mousedown', { button: 2 });
  assert.strictEqual(svg.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })), true);
  assert.strictEqual(f.reach, 2, 'a right click on the background leaves the focus alone');

  // macOS turns Ctrl+left click into the same event; that is the peek
  // modifier, and must not widen the focus behind the click handler's back.
  at('mousedown', { button: 0, ctrlKey: true });
  assert.strictEqual(at('contextmenu', { button: 0, ctrlKey: true }), true);
  assert.strictEqual(f.reach, 2);
});

test('a copy made mid-focus keeps the reach it was made at', () => {
  const { svg } = diagram('er');
  const f = focusLib.create([svg]);
  const order = f.graph.nodes.find((n) => n.name === 'ORDER');
  f.set(order.key, 2);
  assert.strictEqual(focusLib.create([svg.cloneNode(true)]).reach, 2);
  f.set(f.graph.nodes.find((n) => n.name === 'LINE_ITEM').key);
  assert.strictEqual(focusLib.create([svg.cloneNode(true)]).reach, 1, 'a plain set goes back to one hop');
});
