'use strict';

/* Its own file: configure() writes to module-level state, see mermaid.test.js. */
// Ids: render.sanitize.default

const test = require('node:test');
const assert = require('node:assert');
const purify = require('../helpers/purify');

const MdEditor = require('../../src/index');
const EVIL = '<img src=x onerror=alert(1)>\n\n<script>alert(2)</script>\n\n[x](javascript:alert(3))\n\n```js\nconst a = 1;\n```\n';

test('build sanitizes raw markdown HTML by default', () => {
  MdEditor.configure({ marked: require('marked'), dompurify: purify.real() });
  const out = MdEditor.build(EVIL);
  assert.ok(!/onerror|<script|javascript:/i.test(out.html), out.html);
  assert.ok(out.html.includes('class="md-code-copy-btn"'), 'library chrome survives');
});

test('sanitize: false skips the default for trusted markdown', () => {
  const out = MdEditor.build(EVIL, { sanitize: false });
  assert.ok(out.html.includes('onerror'));
});

test('a sanitize function replaces the default', () => {
  const out = MdEditor.build('hi', { sanitize: () => '<p>mine</p>' });
  assert.ok(out.html.includes('mine'));
});

test('missing DOMPurify throws instead of rendering raw', () => {
  MdEditor.configure({ dompurify: { isSupported: false, sanitize: (h) => h } });
  assert.throws(() => MdEditor.build(EVIL), /DOMPurify not found/);
});
