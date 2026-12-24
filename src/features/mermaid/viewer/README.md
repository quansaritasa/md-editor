# src/features/mermaid/viewer

Owns: zoom and pan, fullscreen with minimap, focus, search, relations panel,
degree tagging. Colours and shapes are in `../paint/`.
May import: files in this folder and `../mermaid-graph`, `../mermaid-er-model`.
Entry points: `zoom.js` (`init`), `fullscreen.js` (`openFullscreen`), `focus.js`, `search.js`.
Tests: `test/mermaid`.
