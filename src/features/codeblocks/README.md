# src/features/codeblocks

Owns: code block buttons (copy, wrap, full, beautify) and editable code.
May import: `../../deps`, `../../editor/adapter`, `./beautify`.
Entry points: `codeblocks.js` (`bind`, `syncFullButtons`); formatters are in `beautify/`.
Tests: `test/mount/mount-code.test.js`, `test/render/beautify.test.js`.
