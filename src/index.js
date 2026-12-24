'use strict';

/* ================= md-editor — public surface =================
   Built to dist/md-editor.js as a classic script exposing the global
   `MdEditor`. */

const deps = require('./deps');
const text = require('./render/text');
const parse = require('./render/parse');
const transform = require('./render/transform');
const goodview = require('./render/goodview');
const { build, DEFAULTS } = require('./build');
const adapter = require('./adapter');
const mountMod = require('./mount');
const theme = require('./theme/theme');
const editor = require('./editor/editor');
const editorFind = require('./editor/editor-find');
const mermaid = require('./features/mermaid/mermaid');
const codeBlocks = require('./features/codeblocks/codeblocks');

module.exports = {
  version: require('../package.json').version,
  configure: deps.configure,

  // markdown source -> document HTML. Pure.
  build,
  buildDefaults: DEFAULTS,
  transforms: transform.OPTIONAL,

  // document HTML -> a live element.
  mount: mountMod.mount,
  mountDefaults: mountMod.MOUNT_DEFAULTS,
  resolveDocPaths: mountMod.resolveDocPaths,
  bindLinks: mountMod.bindLinks,
  jumpToAnchor: mountMod.jumpToAnchor,
  createAdapter: adapter.createAdapter,
  rootClass: mountMod.ROOT_CLASS,

  // Theme and layout state; the toolbar that drives it belongs to the host.
  createTheme: theme.createTheme,
  themes: theme.THEMES,
  themeDefaults: theme.DEFAULTS,

  // Editing the markdown source. The host owns every visible affordance.
  createEditor: editor.createEditor,
  createSourceFind: editorFind.createSourceFind,
  sourceClass: editor.SOURCE_CLASS,

  // Opt-in behaviour a host wires to its own chrome.
  features: {
    mermaid: Object.assign({}, mermaid, { highlight: codeBlocks.highlight }),
    mermaidZoom: require('./features/mermaid/viewer/zoom'),
    mermaidFullscreen: require('./features/mermaid/viewer/fullscreen'),
    mermaidGraph: require('./features/mermaid/mermaid-graph'),
    mermaidFocus: require('./features/mermaid/viewer/focus'),
    mermaidSearch: require('./features/mermaid/viewer/search'),
    swatches: require('./features/mermaid/mermaid-swatches'),
    codeBlocks,
    collapse: require('./features/outline/collapse'),
    outline: require('./features/outline/outline'),
    outlineFold: require('./features/outline/outline-fold'),
    outlineSlug: require('./features/outline/outline-slug'),
  },

  // The pieces, for hosts that compose their own pipeline.
  parse,
  goodview,
  transform,
  titleFromH1: text.titleFromH1,
  titleFromStem: text.titleFromStem,
};
