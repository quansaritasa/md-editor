# md-editor

[![Version](https://img.shields.io/badge/version-0.10.57-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)

A framework-free markdown viewer and editor core. It turns markdown into
themed HTML, mounts it into any element, and offers an optional source editor
on top. Extracted from the [Qview](https://github.com/quansaritasa/qview)
desktop app, which now runs entirely on it.

The library owns no application chrome — no sidebar, tab bar or toolbar. A host
app supplies those and calls in.

## Demo

**[Open the demo](https://quansaritasa.github.io/md-editor/demo/)** — a complete working host with a theme
picker, light/dark switch, good-view reading mode, width and font sliders, and
an in-place source editor.
**[Theme editor](https://quansaritasa.github.io/md-editor/demo/theme-editor/theme-editor.html)** — tune any theme's colours, spacing
and type against a live preview document.

To run them locally, build once, then open the file in a browser:

```
npm install     # installs dependencies and builds dist/
open demo/index.html
```

## Documentation

- [Structure](docs/structure.md): layers, folders, what each owns and may import
- [Tests](docs/tests.md): each feature area and its test folder
- [Contracts](docs/contracts.md): the public API in `src/index.js` and `index.d.ts`
- [Porting](docs/porting.md): render pipeline, options, theme tokens, DOM hooks

## Features

| Area | What you get |
|---|---|
| Rendering | Markdown to themed HTML via `marked`; relative links and images resolved against the document path |
| Themes | 14 scoped document themes with light and dark variants; a theme cannot restyle the host app |
| Code blocks | Syntax highlighting, editable code, and a Beautify button for JSON, XML, HTML, YAML, INI, conf and CSS |
| Mermaid | Lazy rendering, zoom and pan, click-to-focus, fullscreen minimap and search for large diagrams |
| Reading aids | Good-view transforms, collapsible sections, outline, callouts, header cards |
| Source editor | Optional editor with in-editor find |
| Integration | No globals required: inject `marked`, `hljs` and `mermaid`; several documents per page; TypeScript types in `index.d.ts` |

## Installation

The package is deliberately **not published to npm**. Add it as a git
dependency instead:

```json
{
  "dependencies": {
    "md-editor": "github:quansaritasa/md-editor#v0.10.53"
  }
}
```

`dist/` is not committed. npm runs the `prepare` script after installing a git
dependency, so the bundle is built on the consumer's machine at install time.

## Usage

The bundle is a classic script that installs a single global, `MdEditor`. Load
`marked` before it; `highlight.js` and `mermaid` are optional and may be loaded
in any order.

```html
<link rel="stylesheet" href="md-editor.css">
<link id="doc-theme" rel="stylesheet" href="themes/card.css">

<script src="marked.min.js"></script>
<script src="purify.min.js"></script>
<script src="md-editor.js"></script>
```

Hosts that resolve dependencies themselves can inject them instead of relying
on globals:

```js
MdEditor.configure({ marked, dompurify, hljs, mermaid });
```

## Peer dependencies

| Package | Required | Purpose |
|---------|----------|---------|
| `marked` | Yes | Markdown parsing |
| `dompurify` | Yes, unless `sanitize` is set | Sanitizes the HTML of every document, see [Security](#security) |
| `@highlightjs/cdn-assets` | No | Syntax highlighting in fenced code blocks |
| `mermaid` | No | Diagram rendering. Roughly 3.4 MB, so it stays opt-in |

A missing optional peer skips that step rather than raising an error.

## Mount element

Name it whatever you like. Every theme rule is scoped to the class
`md-editor`, which `mount()` applies to the element it is given, so nothing in
the library depends on a particular id — and several documents can be mounted
on the same page at once.

`mount()` also toggles a `good-view` class on that element when the good-view
transform ran, which is what `css/base.css` keys its reading-mode rules to.

## Usage in a host

```js
const outline = MdEditor.features.outline.createOutline({
  content, scroller, list, section, actions: { box, expand, collapse },
  kvLabels: () => goodViewIsOn(),   // a function, so host state stays live
});

const doc = await MdEditor.mount(content, markdown, {
  docPath: '/docs/guide.md',        // resolves relative links and pictures
  transforms: ['strip-hr', 'data-labels'],
  editableCode: true,
  // Draw each diagram as it nears the view instead of all before mount
  // returns. The scrolling ancestor is found itself; mermaidLazyMargin
  // ('800px 0px') sets how far ahead. No IntersectionObserver: drawn eagerly.
  mermaidLazy: true,
  // `other.md#section`: path is the file, hash the fragment. Open the file,
  // then MdEditor.jumpToAnchor(document, hash, onHash) lands on the anchor.
  onNavigate: (path, a, hash) => openInHost(path, hash),
  // `[text](#id)` inside the document: the target element, revealed if it
  // sat in a folded section. Omit it for the browser's plain jump.
  onHash: (target) => outline.jumpTo(target),
});

outline.build();                    // after mount: it reads the headings
MdEditor.features.collapse.bind(content);   // after the outline: the toggle
outline.updateActions();            // ...and after both sets of toggles exist
```

## Diagram navigation

Rendered mermaid diagrams come with zoom and pan built in, plus three aids
for diagrams too large to read at one zoom level — a many-table ER diagram,
typically. They work on ER, flowchart and class diagrams; other kinds render
and zoom as before, without them.

| Aid | Where | How |
|---|---|---|
| Focus | Inline and fullscreen | Click a node: it, its direct neighbours and the edges between them stay lit while the rest fades. Right-click: the same, one hop wider — the neighbours of those neighbours. Click it again, or empty space, to clear |
| Minimap | Fullscreen | A thumbnail in the corner frames the part on screen. Click or drag on it to move there |
| Search | Fullscreen | `/` opens the search box. Type part of a name, pick with ↑/↓ and Enter: the node is focused, centred and zoomed to at least 100% |

In fullscreen, Esc clears a focus first and closes the overlay on the next
press. The aids' own colours come from the theme's `--accent`, `--border`
and `--surface`.

Diagrams share one palette in every theme, over the theme's `--mermaid-bg`
paper: mint nodes with teal borders, gold edge labels, blue subgraphs, slate
lines and dark text. Nodes draw from seventeen swatches (`src/features/mermaid/mermaid-swatches.js`),
each a pale fill with a border and a dark ink of its hue: flowchart branches below the first node
that fans out, class boxes, states, ER tables, gantt sections and sequence participants take them in turn, mindmaps and pies
use them as mermaid's colour scale (so do timelines, journeys, git graphs, quadrants, xycharts, radar
and treemaps; kanban, packet, sankey, requirement and block diagrams are painted after drawing), and an author picks one with a class (`A:::swatch3`,
`A:::swatchRose`). A theme may retune them with `--mermaid-swatch-1-fill` / `-stroke` / `-ink` … `-17-`.
The palette is reusable outside the editor: `require('md-editor/swatches')`, `MdEditor.features.swatches`,
or link `css/swatches.css` for `--swatch-<name>-fill` / `-stroke` / `-ink` and `.swatch-<name>` classes.
A node's own `style` or `classDef` always wins. mermaid bakes colours into each
SVG, so after a theme or light/dark switch has applied call
`MdEditor.features.mermaid.refreshTheme(content)`; it redraws only when the
colours changed. A host's own `mermaidConfig.themeVariables` still win.

The pieces are exposed for hosts that want them elsewhere:
`features.mermaidGraph.readGraph(svg)` reads nodes and edges back out of a
rendered SVG, `features.mermaidFocus.create([svg, …])` drives a focus across
several copies of one diagram, and `features.mermaidFullscreen.openFullscreen(el, parent)`
returns `{ close, view, focus }`, where `view` offers `fit()`, `panTo(x, y)`,
`centerOn(element, minScale)` and `onChange(fn)`.

## Theme and layout

`createTheme` holds the state and applies it. The toolbar that drives it —
buttons, menus, sliders — stays with the host.

```js
const theme = MdEditor.createTheme({
  root: content,
  link: document.getElementById('doc-theme'),  // the <link> whose href it swaps
  basePath: 'themes/',
  storagePrefix: 'my-app-',        // so two hosts on one origin do not collide
  onTheme: (name) => {},           // reflect state back into your own controls
  onDark:  (on) => {},
  onLayout: (state) => {},
});

theme.apply();                     // restore what was persisted
theme.setTheme('claude');
theme.toggleDark();                // toggles a `dark` class on <html>
theme.setLayout({ font: 19 });     // width | font | code, any subset
theme.refresh();                   // re-measure after a re-render
```

The width you set is the **text** column, not the element width: each theme
eats a different amount of padding before the text starts, so the difference is
measured and added back. That is also why `refresh()` exists — a re-rendered
document may have a different wrapper.

Layout is written as a `<style>` rule targeting the element's id, or the
doubled scope class when it has none, so it outranks the theme it must
override.

`demo/index.html` is a complete working host — open it in a browser after
`npm run build`. It owns its own toolbar, panel and layout, which is the point:
the library asks for a mount element and a scroller, and nothing else.

## Themes

Fourteen document themes ship with the library. Every rule is scoped to the
mount element, so a theme cannot reach out and restyle the host application.

| Theme | Look |
|---|---|
| `card` | Sections in bordered cards |
| `modern` | Flat, clean, no cards |
| `glass` | Glassmorphism |
| `claude` | Warm paper, book-like |
| `catppuccin` | Catppuccin Latte (light) and Mocha (dark) |
| `nord` | Nord — arctic blues |
| `gruvbox` | Gruvbox — warm retro palette on a light sepia page |
| `solarized` | Solarized light and dark |
| `terminal` | Monospace throughout, Markdown hashes kept on headings, phosphor accents |
| `editorial` | Newspaper — display serif, hairline rules, drop cap on the opening paragraph |
| `eink` | Grayscale serif with no shadows; syntax is carried by weight and slant |
| `blossom` | Soft pink paper with raspberry accents, rounded edges and a ❀ rule |
| `block` | Cool paper, teal accent, hairline structure; IBM Plex serif headings over sans prose |
| `book` | Warm cream paper, soft sepia ink, sienna accent |

Every theme carries a light and a dark block; `setDark` flips between them.

Every theme also paints headings (h1–h3) and `<strong>` with two derived inks,
`--heading-ink` and `--strong-ink` — its `--accent` pulled back toward `--text`
(60% and 42%). A heading the same colour as the prose under it left size and
weight to carry the hierarchy alone, and several palettes' own heading colours
fell under 4.5:1 at h3's 16.8px. h4 and every smaller label stay on `--text`.
A theme overrides either token, or any single heading level, when it wants a
different ink; `eink` mixes to plain text by the same formula and stays
grayscale.

Every text role is held to AA against the surface it actually sits on —
`--text` on `--bg`, meta and secondary ink, inline code on `--code-bg`, note and
info bodies on their tinted fills, table heads, and the two inverted eyebrow
chips. Links read `--link-ink`, which defaults to `var(--accent)`; a palette
whose accent is too light for body-size text overrides that one token instead of
darkening the accent everywhere. 665 role × theme × mode cells are measured in
Chromium; none fall under 4.5:1 (3.0:1 for large or bold).

Syntax highlighting is painted by the themes, not left to whichever
highlight.js stylesheet the host loads (`css/base.css` owns the mapping, so the
hand-maintained themes get it too): keywords and titles take `--heading-ink`,
numbers `--note-amber`, comments `--text-secondary`, regexps and symbols
`--code-text`, identifiers `--text`, and each theme keeps its own string and
attr colours. 884 token cells measured; none under 4.5:1. `eink` stays
grayscale. A `<pre>` block is a step off the page, not a panel on it: dark mode
fills it with 78% `--bg` / 22% `--surface` (1.01-1.05:1) so it does not glow.

Themes are copied into `dist/themes/` rather than bundled, because a host
switches them at runtime by rewriting a `<link href>`.

`tools/scope_theme.py` is the script that scopes upstream md-to-html theme CSS
to the mount element. Run it when importing a new theme. `tools/gen_themes.py` regenerates the ten
palette and reading-mode themes from their token tables; edit the table, rerun,
commit the output.

## Theme editor

`demo/theme-editor/theme-editor.html` is a working page for tuning a theme without editing
its CSS by hand. Fourteen themes on the left; the document on the stage — Qview's
README, cloned to `demo/readme/`; and on the right every attribute a theme
actually has: page and surface colours, column width and padding, each heading's
size, colour, padding and margins, the prose size and line height, inline and
block code, the table bands, link ink. Lengths get a slider and a number, colours
a hex field; click a colour and the full picker, a popup under the chip
(`demo/vendor/`), edits it. Light and dark are edited separately.

What you change becomes one override sheet, scoped to the preview by id so it
outranks whichever theme is loaded. Untouched fields are absent from it — switch
theme and the numbers follow that theme, not the last one. **Copy CSS** or
**Download CSS** hands you the sheet to load after the theme; it carries the
tokens and rules you moved and nothing else.

```bash
npm run build        # JS only: the page loads dist/md-editor.js; CSS is read straight from css/ and themes/
node demo/build-docs.js   # only after re-cloning demo/readme/qview-readme.md
```

The cloned README is inlined into `demo/theme-editor/theme-editor-doc.js` because a `file://`
page cannot `fetch()` a neighbour, and its screenshots were copied to
`demo/docs/screenshots/` so the relative `src`s resolve. **Open…** loads any
other markdown file — it never leaves the browser.

`Ctrl/Cmd + \` turns on [ui-inspector](https://github.com/quansaritasa/ui-inspector)
over the page: hover a control to outline it, click to pin it, and the panel
says what it is, which rule paints it and which variable it reads. Every field
of the **Style** cards and every **Declared** row carries a **↺**: that one puts
back just that value. The **DOM tree** opens with the panel and lists every
element with a **↺** in front of each row, which puts back the edits made to
*that* element — leaving the other elements and the page variables untouched. Those inspector edits are inline styles for the
session; the override the right-hand panel builds is the separate, exportable
one.

## Optional transforms

Beyond standard markdown, the library can apply a set of document transforms:
a title and metadata header card, question-and-answer cards, example boxes,
field tables and responsive table labels. The bundled themes style all of them.

Every transform is **off by default**. A host opts in per document, so the base
output stays predictable:

```js
MdEditor.build(md, { transforms: ['header', 'qa-cards', 'example-boxes'] });
```

## Security

`marked` passes raw HTML in markdown through verbatim, and `mount()` writes the
resulting markup via `innerHTML`. So `build()` and `mount()` sanitize every
document with [DOMPurify](https://github.com/cure53/DOMPurify) by default, before
the library adds its own markup (copy buttons, cards, outline anchors).

| `sanitize` | Behavior |
|---|---|
| omitted / `null` | DOMPurify. Load it before md-editor, or `configure({ dompurify })`. Missing DOMPurify **throws**, it never renders raw |
| `(html) => html` | Your own sanitizer replaces DOMPurify |
| `false` | No sanitizing. Trusted markdown only, e.g. files the user owns |

```js
await MdEditor.mount(content, untrustedMd);                    // DOMPurify
await MdEditor.mount(content, ownFile, { sanitize: false });   // opt out
```

In Node, DOMPurify needs a window: `configure({ dompurify: createDOMPurify(new JSDOM('').window) })`.

DOMPurify drops URL schemes outside its allow-list (`file:`, custom app schemes).
A host that links to those passes its own `sanitize` with `ALLOWED_URI_REGEXP`.

Mermaid initializes with `securityLevel: 'strict'` by default; hosts that
explicitly need interactive HTML labels can override it via `mermaidConfig`.

**Content-Security-Policy.** The library needs no `unsafe-eval` and emits no
inline scripts or event handlers, so `default-src 'self'; script-src 'self';
object-src 'none'; base-uri 'none'` works. Keep the host's own bootstrap in a
file (`<script type="module" src="app.js">`), not inline. Mermaid's SVG carries inline styles, so
`style-src` may need `'unsafe-inline'` when diagrams are on.

## Editing the source

`createEditor` wraps a textarea the host supplies. It owns the buffer, what is
believed to be on disk, and the dirty flag; the host owns every visible
affordance — which element is showing, what the Save button says, and whether
the file is editable at all.

```js
const editor = MdEditor.createEditor({
  textarea: document.getElementById('source'),
  adapter,                          // needs writeFile; the default refuses
  onDirty: (dirty) => {},
  onSaved: () => {},
  onError: (message) => {},
  onStateChange: (editing) => {},   // show/hide your own elements here
  onExit: (source) => render(source),
});

editor.open(path, source);   // loads, marks clean, focuses
editor.save();               // 'saved' | 'unchanged' | 'error' | 'idle'
editor.close();              // saves pending edits, then hands back onExit
editor.cancel();             // discards them
```

Two details worth knowing. A buffer equal to what is on disk is not written, so
no-op saves do not bump the file's mtime. And a **failed** write does not
advance the believed disk state, so `onExit` can never hand the host content
that was never saved.

`createSourceFind` is the textarea counterpart to searching rendered HTML —
matches are index ranges, and a hit is shown by selecting it. It offers the
same `search` / `focus` / `clear` / `count` calls, so one find bar can drive
both and swap engines depending on whether the host is editing. `capped()`
reports when a search stopped at the match limit, so a host can show `5000+`
rather than presenting a truncated total as complete.

## Development

```
npm install     # installs esbuild, then builds dist/ via `prepare`
npm run build   # rebuild dist/
npm test        # run the unit tests
```

## License

MIT
