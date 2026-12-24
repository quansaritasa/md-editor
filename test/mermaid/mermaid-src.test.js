'use strict';

/* Its own file: configure() installs a mermaid stand-in for the whole process. */
// Ids: mermaid.render.src

const test = require('node:test');
const assert = require('node:assert');
const { makePage } = require('../helpers/dom');

const MdEditor = require('../../src/index');

// Real mermaid fails on a last line "class a b" that has no newline after it.
test('the diagram source handed to mermaid ends with a newline', async () => {
  const p = makePage();
  const seen = [];
  const mermaid = { initialize() {}, async render(_id, src) { seen.push(src); return { svg: '<svg></svg>' }; } };
  MdEditor.configure({ marked: require('marked'), dompurify: require('../helpers/purify').passthrough, mermaid });
  await MdEditor.mount(p.content, '```mermaid\nflowchart LR\n  a --> b\n  class a x\n```\n', { idSeed: 1 });
  assert.deepStrictEqual(seen, ['flowchart LR\n  a --> b\n  class a x\n']);
});
