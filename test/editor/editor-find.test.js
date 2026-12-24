'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { makePage } = require('../helpers/dom');
// Ids: editor.find.literal

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

function findSetup(value, opts) {
  const p = makePage();
  const ta = p.document.createElement('textarea');
  ta.value = value;
  p.document.body.appendChild(ta);
  const after = [];
  const f = MdEditor.createSourceFind(Object.assign({ textarea: ta, onAfterFocus: () => after.push(1) }, opts));
  return { p, ta, f, after };
}

test('createSourceFind requires a textarea', () => {
  assert.throws(() => MdEditor.createSourceFind({}), /needs a \{ textarea \}/);
});

test('search counts case-insensitive matches and focus selects one', () => {
  const s = findSetup('Alpha beta ALPHA gamma alpha');
  assert.strictEqual(s.f.search('alpha'), 3);
  assert.strictEqual(s.f.focus(1), true);
  assert.deepStrictEqual([s.ta.selectionStart, s.ta.selectionEnd], [11, 16]);
  assert.strictEqual(s.ta.value.slice(11, 16), 'ALPHA');
});

test('a query is matched literally, not as a pattern', () => {
  const s = findSetup('a.b and axb');
  assert.strictEqual(s.f.search('a.b'), 1, '"." must not match "x"');
});

test('overlapping runs advance past each match', () => {
  const s = findSetup('aaaa');
  assert.strictEqual(s.f.search('aa'), 2);
});

test('an empty query and a miss both clear the results', () => {
  const s = findSetup('hello');
  s.f.search('hello');
  assert.strictEqual(s.f.search(''), 0);
  assert.strictEqual(s.f.search('zzz'), 0);
  assert.strictEqual(s.f.count(), 0);
});

test('focus outside the range list is refused', () => {
  const s = findSetup('one');
  s.f.search('one');
  assert.strictEqual(s.f.focus(-1), false);
  assert.strictEqual(s.f.focus(5), false);
});

test('focus hands the caret back to the host on the next frame', async () => {
  const s = findSetup('one two one');
  s.f.search('one');
  s.f.focus(0);
  assert.strictEqual(s.after.length, 0, 'not synchronously — the selection must scroll first');
  await new Promise((r) => setTimeout(r, 30));
  assert.strictEqual(s.after.length, 1);
});

test('hitting the cap is reported rather than passed off as a total', () => {
  const s = findSetup('x'.repeat(50), { cap: 10 });
  assert.strictEqual(s.f.search('x'), 10);
  assert.strictEqual(s.f.capped(), true, 'a host can show "10+" instead of a wrong 10');
  s.f.search('zzz');
  assert.strictEqual(s.f.capped(), false, 'reset on the next search');
});

test('clear drops the ranges', () => {
  const s = findSetup('one one');
  s.f.search('one');
  s.f.clear();
  assert.strictEqual(s.f.count(), 0);
  assert.deepStrictEqual(s.f.ranges(), []);
});
