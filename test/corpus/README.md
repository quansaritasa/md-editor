# test/corpus

Frozen markdown and text inputs that `tools/fixtures.js` turns into the
outputs in `test/fixtures`. Not run directly.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| corpus.edge.empty | Empty input | `edge-empty.md` | The empty document builds |
| corpus.edge.rules | Rules | `edge-rules.md` | Horizontal rules stay or strip as asked |
| corpus.kv.lines | Key-value lines | `kv-lines.txt` | Label lines get label markup in good-view |
| corpus.skill.frontmatter | Frontmatter | `skill-frontmatter.md` | Frontmatter becomes title and meta |
| corpus.skill.metablock | Meta block | `skill-metablock.md` | A `**Key:** value` block becomes meta |
| corpus.transforms.all | Transforms | `transforms-all.md` | Every optional transform is exercised |
