# src/features/mermaid

Owns: lazy diagram rendering, theme colours and swatches, graph reading, ER model, the
interactive viewer in `viewer/` and the painters in `paint/`.
May import: `../../deps`, files in this folder, `viewer/`, `paint/`.
Entry points: `mermaid.js` (`render`, `refreshTheme`), `mermaid-graph.js`.
Tests: `test/mermaid`.
