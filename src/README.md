# src

Owns: the public entry (`index.js`), mounting (`mount.js`), the pure build
pipeline (`build.js`), the host I/O adapter (`adapter.js`) and peer lookup
(`deps.js`).
May import: every package below it; `adapter.js` and `deps.js` import nothing.
Entry points: `index.js` (bundled to `dist/md-editor.js`), `build.js`, `mount.js`, `adapter.js`.
Layering is described in [docs/structure.md](../docs/structure.md).
