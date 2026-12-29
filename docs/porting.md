# Porting

Language-neutral description of what a port must reproduce.

## Render pipeline

1. Read the source as text; null is the empty string.
2. Optional `txt-headings` transform on the markdown.
3. If `extractMeta`: read frontmatter or `**Key:** value` lines into title and
   meta, and strip them from the body.
4. Parse markdown to HTML. A single newline is a line break when `breaks` is on.
5. Unless `postprocess` is off: callouts, section, code block, blockquote and
   table wrapping, then the optional transforms in a fixed order.
6. Sanitize. The default sanitizer is mandatory; a missing one is an error, not
   a silent skip.

Steps 1 to 6 are pure functions of their inputs.

## Options

| Option | Default | Meaning |
|---|---|---|
| `fallbackStem` | empty | Titleized into a title when the document has none |
| `breaks` | true | Newline is a line break |
| `postprocess` | true | False returns the parser output untouched |
| `extractMeta` | false | Read frontmatter into title and meta |
| `title` | empty | Explicit title when `extractMeta` is off |
| `transforms` | none | Names from: txt-headings, strip-hr, header, data-labels, qa-cards, example-boxes, field-tables, good-view. Unknown names are rejected |
| `sanitize` | default sanitizer | A function, or false for trusted input |

Mount options: `docPath`, `links`, `mermaid`, `mermaidLazy`, `mermaidZoom`,
`highlight`, `codeBlocks`, `editableCode`, `fullButton`.

## Theme tokens

A theme is one stylesheet scoped to `.md-editor`, with a dark variant under
`html.dark .md-editor`. Every theme defines the shared tokens in both modes:

`--bg`, `--surface`, `--text`, `--text-secondary`, `--border`, `--accent`,
`--accent-soft`, `--code-bg`, `--code-text`, `--radius`, `--max-w`,
`--mermaid-bg`, `--link-ink`, `--heading-ink`, `--strong-ink`,
`--table-head-bg`, `--table-even-row`, and the note and info colour triplets.

Fonts are the host's choice: set `--md-font` (text) and `--md-mono` (code) on
`.md-editor` or above. Unset, every theme uses its own system stack. `editorial`,
`eink` and `block` keep their own text face and read only `--md-mono` for code
(`editorial` also reads `--md-font` for tables and cards); `terminal` sets all text in
`--md-mono`.

Layout (width, font, code size) must outrank the theme. A theme cannot restyle
the host app.

## DOM hooks

| Hook | Meaning |
|---|---|
| `.md-editor` | Root class |
| `.good-view` | Reading-mode transform is active |
| `.callout`, `.callout-title` | Callout and its title |
| `.md-section`, `.md-code-block`, `.md-table-scroll` | Wrapping elements |
| `.md-code-copy-btn`, `.md-code-wrap-btn`, `.md-code-beautify-btn`, `.md-code-full-btn` | Code block buttons |
| `.sec-collapsed` | A folded section |
| `.outline-active`, `.outline-parent` | Outline row states |
| `data-mermaid-src` | Original diagram source |
| `data-mmd-focus`, `data-mmd-hops`, `data-mmd-degree`, `data-mmd-branch`, `data-mmd-swatch` | Mermaid focus and tags |
| `data-path` | Resolved target of a relative link or picture |
