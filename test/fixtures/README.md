# test/fixtures

Frozen build outputs, one folder per source set. Each fixture is an input,
its HTML and a good-view variant, read by `test/render/build.test.js`.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| fixtures.demo | Demo documents | `demo/` | Demo pages build to the stored HTML |
| fixtures.smoke | Smoke | `smoke/` | Basic markdown builds to the stored HTML |
| fixtures.qview | Host documents | `qview/` | Host-shaped documents build to the stored HTML |
| fixtures.kv | Key-value | `kv/` | Label lines build to the stored HTML |
| fixtures.skill | Skill files | `skill/` | Frontmatter and meta blocks build to the stored HTML |
| fixtures.edge | Edge cases | `edge/` | Empty and rule-only inputs build to the stored HTML |
| fixtures.transforms | Transforms | `transforms/` | Each transform builds to the stored HTML |
| fixtures.mermaid | Mermaid | `mermaid/` | Stored SVG diagrams read by the mermaid tests |
