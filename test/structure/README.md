# test/structure

Guards that keep the repo layout and its docs in line.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| structure.layers.imports | Import layering | `layers.test.js` | Lower layers never require features or mount, features never require mount or index, and the src require graph has no cycle |
| structure.contracts.exports | Public contracts | `contracts.test.js` | Every export is named in `docs/contracts.md`, and every name the contracts list is an export |
| structure.readmes.ids | Test READMEs | `readmes.test.js` | Every test folder has a README, and each Id in it appears in the file it names |
| structure.history.words | Timeless docs | `history.test.js` | Structure and test docs carry no history words and no dates |
| structure.size.cap | Folder size | `size.test.js` | No folder under `src` or `test` holds more than 12 code files |
