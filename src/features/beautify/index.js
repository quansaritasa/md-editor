'use strict';

/* ================= code block Beautify ================= */

const { json } = require('./json');
const { xml } = require('./xml');
const { yaml } = require('./yaml');
const { ini } = require('./ini');
const { css, conf } = require('./braces');

const FORMATTERS = {
  json,
  xml: (t) => xml(t, false),
  html: (t) => xml(t, true),
  yaml,
  ini: (t) => ini(t, true),
  env: (t) => ini(t, false),
  conf: (t) => (t.includes('{') ? conf(t) : ini(t, true)),
  css,
};

const ALIASES = {
  json: 'json', xml: 'xml', svg: 'xml', xsl: 'xml', xslt: 'xml', plist: 'xml', xhtml: 'html',
  html: 'html', htm: 'html', yaml: 'yaml', yml: 'yaml',
  ini: 'ini', toml: 'ini', cfg: 'ini', properties: 'env', env: 'env', dotenv: 'env',
  conf: 'conf', config: 'conf', nginx: 'conf', css: 'css',
};

// The fence's language decides; a fence with none is sniffed only when the
// content actually validates as JSON or markup, so INI `[section]` blocks,
// brace code, or shell `<` redirects never get mislabelled. null means "no
// formatter for this block".
function kindOf(code) {
  const m = /(?:^|\s)language-([\w+-]+)/.exec(code.className || '');
  if (m) return ALIASES[m[1].toLowerCase()] || null;
  const text = (code.textContent || '').trim();
  if (!text) return null;
  const c = text[0];
  if (c === '{' || c === '[') return json(text) !== null ? 'json' : null;
  if (c === '<' && /^<(?:[!?]|[A-Za-z][\w:.-]*(?:[\s/>]|$))/.test(text) && text.includes('>')) return 'xml';
  return null;
}

// Tidied text, or null when the text does not parse as its kind.
function beautify(text, kind, options) {
  const fn = FORMATTERS[kind];
  if (!fn || !text.trim()) return null;
  return fn(text.trim(), options);
}

module.exports = { beautify, kindOf };
