# src

Owns: the public entry (`index.js`), mounting (`mount.js`), the pure build
pipeline (`build.js`) and peer lookup (`deps.js`).
May import: every package below it; `deps.js` imports nothing.
Entry points: `index.js` (bundled to `dist/md-editor.js`), `build.js`, `mount.js`.
Layering is described in [docs/structure.md](../docs/structure.md).
