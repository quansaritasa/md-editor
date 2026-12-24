'use strict';

const test = require('node:test');
const assert = require('node:assert');
// Ids: render.api.defaults

const MdEditor = require('../../src/index');
MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough });

test('transforms are off by default', () => {
  const out = MdEditor.build('# Title\n\n---\n\n## S\n\ntext\n');
  assert.ok(!out.html.includes('class="md-header"'), 'no header card');
  assert.ok(out.html.includes('<hr>'), 'horizontal rules survive');
  assert.ok(out.html.includes('<section class="md-section">'), 'sections still wrap');
});

test('postprocess:false returns marked output untouched', () => {
  const out = MdEditor.build('## S\n\ntext\n', { postprocess: false });
  assert.ok(!out.html.includes('<section'), 'no sections');
});

test('an unknown transform is rejected rather than ignored', () => {
  assert.throws(() => MdEditor.build('x', { transforms: ['nope'] }), /unknown transform "nope"/);
});

test('empty and nullish input do not throw', () => {
  for (const v of ['', null, undefined]) {
    assert.strictEqual(typeof MdEditor.build(v).html, 'string');
  }
});

test('extractMeta falls back to the stem when no title is present', () => {
  const out = MdEditor.build('body only\n', { extractMeta: true, fallbackStem: 'my-shot-list' });
  assert.strictEqual(out.title, 'My Shot List');
});

test('frontmatter is read into meta and stripped from the body', () => {
  const out = MdEditor.build('---\nname: x\n---\n\nbody\n', { extractMeta: true, fallbackStem: 's' });
  assert.strictEqual(out.meta.name, 'x');
  assert.ok(!out.html.includes('name:'), 'frontmatter not rendered');
});

test('a missing marked fails with a named error, not a TypeError', () => {
  const fresh = require('vm').runInNewContext(
    require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'dist', 'md-editor.js'), 'utf8') + '; MdEditor',
    { console }
  );
  assert.throws(() => fresh.build('x'), /marked not found/);
});

/* ---------- data-labels ---------- */

test('a table cell holding "$&" is labelled without corrupting the row', () => {
  // A quoted $-interpolation is the everyday way this shows up: marked turns the
  // quote into &quot;, leaving a literal "$&" that a replacement STRING reads as
  // "splice the whole match back in here".
  const md = '| Rule | Title |\n|---|---|\n| BR-1 | StartsWith($"host") |\n';
  const out = MdEditor.build(md, { transforms: ['data-labels'] });
  assert.ok(out.html.includes('data-label="Title"'), 'the cell is labelled');
  assert.ok(out.html.includes('StartsWith($&quot;host&quot;)'), 'its text survives verbatim');
  assert.strictEqual((out.html.match(/<td>/g) || []).length, 0, 'no cell is left unlabelled');
  assert.strictEqual((out.html.match(/<\/tr>/g) || []).length, 2, 'the row count is unchanged');
});

// Labelling used to search the whole table for each row's own text, so a long
// table cost O(rows x table size) — a 1600-row one spent a second here. The
// budget is deliberately loose: the one-pass version runs in ~20ms, the
// quadratic one took 620ms, so only a return to quadratic can trip it.
test('a long table is labelled in one pass, not once per row', () => {
  let md = '| Rule | Status | Title |\n|---|---|---|\n';
  for (let i = 0; i < 3000; i++) {
    md += '| BR-' + i + ' | inferred | requires filePath.StartsWith($"\\{host}\") and a longer description |\n';
  }
  const t = Date.now();
  const out = MdEditor.build(md, { transforms: ['data-labels'] });
  const ms = Date.now() - t;
  assert.strictEqual((out.html.match(/<td>/g) || []).length, 0, 'every cell is labelled');
  assert.strictEqual((out.html.match(/data-label="Title"/g) || []).length, 3000, 'every row is labelled');
  assert.ok(ms < 250, 'labelling 3000 rows took ' + ms + 'ms — quadratic again?');
});

/* ---------- wide tables ---------- */

test('every table is wrapped in a scroll box', () => {
  const md = '| A | B |\n|---|---|\n| 1 | 2 |\n\ntext\n\n| C | D |\n|---|---|\n| 3 | 4 |\n';
  const out = MdEditor.build(md);
  assert.ok(out.html.includes('<div class="md-table-scroll"><table>'), 'the wrapper opens around the table');
  assert.ok(out.html.includes('</table></div>'), 'and closes around it');
  assert.strictEqual((out.html.match(/table-scroll/g) || []).length, 2, 'one wrapper per table, not one for the pair');
});

test('a document with no table gains no wrapper', () => {
  const out = MdEditor.build('# Title\n\njust a paragraph\n');
  assert.ok(!out.html.includes('table-scroll'));
});

// field-tables invents its own <table class="md-fields">, after the point a
// wrapper placed earlier in the pipeline would have run.
test('a table the transforms invent is wrapped as well', () => {
  const out = MdEditor.build('| Field | Type |\n|---|---|\n| id | int |\n', { transforms: ['field-tables'] });
  const m = out.html.match(/<div class="md-table-scroll"><table[^>]*>/);
  assert.ok(m, 'wrapped: ' + out.html.slice(0, 200));
});

/* ---------- aligned tables, balanced transforms, sanitize, frontmatter ---------- */

test('addDataLabels handles GFM aligned tables and preserves align attributes', () => {
  const md = '| Left | Right | Center |\n|:---|---:|:---:|\n| a | b | c |\n';
  const out = MdEditor.build(md, { transforms: ['data-labels'] });
  assert.ok(out.html.includes('<td align="left" data-label="Left">a</td>'));
  assert.ok(out.html.includes('<td align="right" data-label="Right">b</td>'));
  assert.ok(out.html.includes('<td align="center" data-label="Center">c</td>'));
});

test('wrapBlockquotes keeps nested blockquotes balanced', () => {
  const out = MdEditor.build('> outer\n>\n> > inner\n>\n> after\n');
  assert.strictEqual((out.html.match(/<div class="md-blockquotes">/g) || []).length, 1);
  assert.strictEqual((out.html.match(/<blockquote>/g) || []).length, 1);
  assert.strictEqual((out.html.match(/<\/blockquote>/g) || []).length, 1);
  assert.ok(out.html.indexOf('<blockquote>') < out.html.indexOf('</blockquote>'));
  assert.ok(out.html.indexOf('</blockquote>') < out.html.lastIndexOf('</div>'));
});

test('wrapSections does not split h2 nested inside a callout', () => {
  const out = MdEditor.build(':::note\n## Inside\nbody\n:::\n');
  assert.strictEqual((out.html.match(/<section class="md-section">/g) || []).length, 1);
  assert.ok(out.html.includes('<div class="callout callout-note">'));
  assert.ok(out.html.includes('<h2>Inside</h2>'));
});

test('boldTxtHeadings escapes HTML inside bracketed headings', () => {
  const out = MdEditor.build('[<script>alert(1)</script>]\n', { postprocess: false, transforms: ['txt-headings'] });
  assert.ok(!out.html.includes('<script>'));
  assert.ok(out.html.includes('&lt;script&gt;'));
});

test('build sanitize hook cleans raw markdown HTML while keeping library chrome', () => {
  const out = MdEditor.build('<img src=x onerror=alert(1)>\n\n```js\nconst a = 1;\n```\n', {
    sanitize: (html) => html.replace(/<img[^>]*>/g, ''),
  });
  assert.ok(!out.html.includes('onerror'));
  assert.ok(out.html.includes('class="md-code-copy-btn"'));
});

test('frontmatter document keeps leading H1 matching fallbackStem untouched', () => {
  const out = MdEditor.build('---\nauthor: q\n---\n\n# My Guide\n\nbody\n', {
    extractMeta: true,
    fallbackStem: 'my-guide',
  });
  assert.strictEqual(out.title, 'My Guide');
  assert.ok(out.html.includes('<h1>My Guide</h1>'));
});

test('package main exports the full Node API', () => {
  const pkg = require('../../package.json');
  const entry = require('../../' + pkg.main);
  assert.strictEqual(typeof entry.build, 'function');
  assert.strictEqual(typeof entry.mount, 'function');
});
