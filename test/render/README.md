# test/render

Build, render and feature tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| render.api.defaults | Build options | `api.test.js` | Transforms are off by default, unknown ones are rejected, `postprocess:false` returns parser output |
| render.build.fixtures | Frozen fixtures | `build.test.js` | Each fixture builds to its stored title and HTML |
| render.sanitize.default | Sanitizing | `sanitize.test.js` | Raw HTML is sanitized by default; `false` skips it; a function replaces it |
| render.callouts.alerts | Callouts | `callouts.test.js` | Alerts and container spellings become titled callouts; plain blockquotes stay |
| render.beautify.kinds | Beautify | `beautify.test.js` | Each kind formats; invalid JSON and unknown kinds are refused; the button shows only where a formatter exists |
| render.collapse.toggle | Section folding | `features.test.js` | One toggle per foldable h2, bound once, glyph outside heading text |
| render.outline.list | Outline | `outline.test.js` | h2 and h3 listed with ids, jump lands like a click, empty documents say so |
