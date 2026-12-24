# src/features/codeblocks

Owns: code block buttons (copy, wrap, full, beautify), syntax highlighting and editable code.
May import: `../../deps`, `../../adapter`, `./beautify`.
Entry points: `codeblocks.js` (`bind`, `highlight`, `syncFullButtons`); formatters are in `beautify/`.
Tests: `test/codeblocks`.
