# src/features

Owns: opt-in behaviour a host wires to its own chrome, one package per feature:
`outline`, `mermaid`, `codeblocks`.
May import: `../deps`, `../editor/adapter`, and files inside the same feature.
Features do not import each other.
Entry points: the main file of each package; all are exposed as `MdEditor.features`.
