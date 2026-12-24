'use strict';

/* Frozen snapshots of this library's own output, one per corpus entry, written
   by tools/fixtures.js. Reproducing them byte for byte is what catches drift no
   one meant to introduce; a deliberate change to the pipeline is expected to
   change them, and the diff is the review.

   They began as a parity record against Qview's renderer, back when the library
   was being extracted from it. That renderer is gone, so the comparison is too
   — see the header of tools/fixtures.js. */
// Ids: render.build.fixtures

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

const ROOT = path.join(__dirname, '..', 'fixtures');
// Fixtures live in one subfolder per corpus prefix (smoke/, demo/, qview/, ...).
const cases = [];
for (const group of fs.readdirSync(ROOT)) {
  const dir = path.join(ROOT, group);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.json')) cases.push({ id: f.slice(0, -5), dir });
  }
}

assert.ok(cases.length > 0, 'no fixtures found — run tools/fixtures.js --write');

for (const { id, dir: DIR } of cases) {
  test('the ' + id + ' fixture builds to its stored title and HTML', () => {
    const spec = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8'));
    const md = fs.readFileSync(path.join(DIR, id + '.md'), 'utf8');
    const expected = fs.readFileSync(path.join(DIR, id + '.html'), 'utf8');
    const out = MdEditor.build(md, spec.options);
    assert.strictEqual(out.title, spec.title, 'title');
    assert.strictEqual(out.html, expected, 'html');
  });
}
