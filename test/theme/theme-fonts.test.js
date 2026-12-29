'use strict';

// Every theme lets the host name its fonts: code reads --md-mono, text reads --md-font,
// apart from the themes whose own text face is their point.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
// Ids: theme.fonts.host

const DIR = path.join(__dirname, '../../themes');
const OWN_TEXT = ['block', 'editorial', 'eink'];

for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.css'))) {
  const name = path.basename(file, '.css');
  const css = fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // The last rule of a selector wins, as in the cascade.
  const font = (sel) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].split(',').some((s) => s.trim() === sel))
    .map((m) => (m[2].match(/(?:^|[\s;])font-family:\s*([^;]+)/) || [])[1]).filter(Boolean).pop();

  test(`the ${name} theme takes its fonts from the host when they are set`, () => {
    assert.match(font('.md-editor code'), /^var\(--md-mono,/);
    assert.match(font('.md-editor table.md-fields td:first-child'), /^var\(--md-mono,/);
    const text = font('.md-editor');
    if (OWN_TEXT.includes(name)) assert.doesNotMatch(text, /--md-/);
    else assert.match(text, name === 'terminal' ? /^var\(--md-mono,/ : /^var\(--md-font,/);
  });
}
