# test/render

Build and render pipeline tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| render.api.defaults | Build options | `api.test.js` | Transforms are off by default, unknown ones are rejected, `postprocess:false` returns parser output |
| render.build.fixtures | Frozen fixtures | `build.test.js` | Each fixture builds to its stored title and HTML |
| render.sanitize.default | Sanitizing | `sanitize.test.js` | Raw HTML is sanitized by default; `false` skips it; a function replaces it |
| render.callouts.alerts | Callouts | `callouts.test.js` | Alerts and container spellings become titled callouts; plain blockquotes stay |
