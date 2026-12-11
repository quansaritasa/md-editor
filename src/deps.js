'use strict';

/* ================= third-party deps =================
   marked, highlight.js and mermaid are PEER dependencies: the bundle never
   imports them, so a host that only needs plain rendering pays nothing for
   mermaid's 3.4 MB. Each is looked up lazily at call time, so load order stops
   mattering — a host may pull mermaid in after md-editor.

   DOMPurify is a peer too: build() runs every document through it unless the
   host passes its own `sanitize` or turns it off with `sanitize: false`.

   Resolution order per dep: an explicit configure() override, then the global
   the classic <script> builds install (window.marked / window.hljs /
   window.mermaid / window.DOMPurify). */

const overrides = {};

function configure(deps) {
  for (const k of ['marked', 'hljs', 'mermaid', 'dompurify']) {
    if (deps && deps[k]) overrides[k] = deps[k];
  }
}

function dep(name, global) {
  return overrides[name] || (typeof globalThis !== 'undefined' ? globalThis[global || name] : undefined);
}

// marked is the one hard requirement — every entry point parses markdown.
function marked() {
  const m = dep('marked');
  if (!m) throw new Error('md-editor: marked not found. Load marked before md-editor, or call MdEditor.configure({ marked }).');
  return m;
}

// hljs and mermaid are optional: missing means "skip that step", not an error,
// so a host can ship syntax-highlight-free or diagram-free without branching.
function hljs() { return dep('hljs'); }
function mermaid() { return dep('mermaid'); }

// The default sanitizer. Needs a DOM: in Node, pass an instance bound to a
// window (createDOMPurify(new JSDOM('').window)) through configure().
function dompurify() { return dep('dompurify', 'DOMPurify'); }

module.exports = { configure, marked, hljs, mermaid, dompurify };
