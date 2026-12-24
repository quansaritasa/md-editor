# src/features/mermaid/paint

Owns: colouring and shaping drawn diagrams — swatches per flowchart branch,
class box, state and participant; mindmaps by depth; sequence messages by
direction; ER tables in swatches (linked tables differ), gantt sections, requirement and
block nodes, kanban, packet, sankey, radar, architecture and C4; treemap leaves one swatch each; arrows and lifelines in their node's border colour; rounded ER
table frames.
May import: files in this folder and `../mermaid-graph`, `../mermaid-swatches`.
Entry points: `swatch.js` (`paint`), `branch.js` (`branches`).
Tests: `test/mermaid`.
