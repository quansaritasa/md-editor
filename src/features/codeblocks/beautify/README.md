# src/features/codeblocks/beautify

Owns: formatters for JSON, XML, HTML, YAML, INI, conf and CSS.
May import: files in this folder only.
Entry points: `index.js` picks a formatter by kind; refuses invalid input.
Tests: `test/render/beautify.test.js`.
