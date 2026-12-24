# test/codeblocks

Code block buttons, syntax highlighting and beautify tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| codeblocks.copy.buttons | Copy button | `codeblocks.test.js` | Copy puts the block text on the clipboard; a rejected write reports failure |
| codeblocks.copy.full | Copy Full | `codeblocks.test.js` | The sidecar prompt is spliced around the code |
| codeblocks.highlight.skip | Highlighting | `codeblocks.test.js` | Non-mermaid code blocks highlight and mermaid fences are skipped |
| codeblocks.beautify.kinds | Beautify | `beautify.test.js` | Each kind formats; invalid JSON and unknown kinds are refused; the button shows only where a formatter exists |
