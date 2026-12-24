# Structure

md-editor is layered. A layer imports only from layers below it. Peer
dependencies (`marked`, `highlight.js`, `mermaid`, DOMPurify) are reached only
through `src/deps.js`.

| Layer | Folders and files | Owns | May import |
|---|---|---|---|
| Entry | `src/index.js`, `index.d.ts` | The public surface, the `MdEditor` global | Everything below |
| Mount | `src/mount.js` | Turning HTML into a live element: link binding, path resolution, feature wiring | build, features, render, editor/adapter, deps |
| Build | `src/build.js` | Markdown source to document HTML, pure | render, deps |
| Features | `src/features/outline`, `src/features/mermaid`, `src/features/codeblocks` | Opt-in behaviour on a mounted document | deps, editor/adapter, other files inside the same feature |
| Render | `src/render` | Parsing, transforms, callouts, good-view | deps, files inside render |
| Editor | `src/editor` | Source editing, host adapter, in-editor find | files inside editor |
| Theme | `src/theme` | Theme and layout state, persistence, measuring | files inside theme |
| Deps | `src/deps.js` | Lazy lookup of peer dependencies | nothing |
| Assets | `css/`, `themes/` | Base stylesheet and the 14 scoped themes | nothing |

Build output: `scripts/build.js` bundles `src/index.js` into `dist/md-editor.js`
as a classic script exposing `MdEditor`.

Each `src` folder carries a `README.md` with its owned files, its allowed
imports and its entry points. Tests are mapped to features in
[tests.md](tests.md).
