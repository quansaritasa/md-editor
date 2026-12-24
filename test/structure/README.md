# test/structure

Guards that keep the repo layout and its docs in line.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| structure.layers.imports | Import layering | `layers.test.js` | Every `src` require follows the `docs/structure.md` allow-list, no bare peer requires exist, and the graph has no cycle |
| structure.contracts.exports | Public contracts | `contracts.test.js` | Every export matches `docs/contracts.md`, and every runtime export and feature member is declared in `index.d.ts` |
| structure.readmes.ids | Folder READMEs | `readmes.test.js` | Every `src` and `test` folder has a README, named files exist, and each test Id appears in its file |
| structure.history.words | Timeless docs | `history.test.js` | Docs and `src`/`test` READMEs carry no history words and no dates |
| structure.size.cap | Size limits | `size.test.js` | No folder under `src` or `test` holds more than 12 code files, and no code file under `src` exceeds 200 lines |
