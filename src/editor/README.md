# src/editor

Owns: the host adapter, the source editor controller and in-editor find.
May import: files in this folder only.
Entry points: `adapter.js` (`createAdapter`), `editor.js` (`createEditor`),
`editor-find.js` (`createSourceFind`).
Tests: `test/editor`.
