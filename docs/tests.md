# Tests

Run with `npm test` (`node --test`). Each feature area has one test folder; each
test folder has a `README.md` feature table (Id, Feature, File, What it
guarantees).

| Feature area | Source | Test folder |
|---|---|---|
| Public API, build options, sanitizing, callouts | `src/build.js`, `src/render` | [test/render](../test/render/README.md) |
| Mount, path resolution, link binding | `src/mount.js`, `src/adapter.js` | [test/mount](../test/mount/README.md) |
| Code block buttons, highlighting, beautify | `src/features/codeblocks` | [test/codeblocks](../test/codeblocks/README.md) |
| Outline panel, folding, section collapse | `src/features/outline` | [test/outline](../test/outline/README.md) |
| Mermaid rendering, zoom, focus, search, relations | `src/features/mermaid` | [test/mermaid](../test/mermaid/README.md) |
| Source editor, save, find | `src/editor` | [test/editor](../test/editor/README.md) |
| Theme state, layout, theme files, theme editor | `src/theme`, `themes/` | [test/theme](../test/theme/README.md) |
| Frozen markdown inputs | none | [test/corpus](../test/corpus/README.md) |
| Frozen input and output pairs | none | [test/fixtures](../test/fixtures/README.md) |
| DOM and DOMPurify setup | none | [test/helpers](../test/helpers/README.md) |
| Layering, contracts, test READMEs, doc wording, folder size | `src`, `docs`, `test` | [test/structure](../test/structure/README.md) |
