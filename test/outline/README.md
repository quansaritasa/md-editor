# test/outline

Outline panel, folding and section collapse tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| outline.collapse.toggle | Section folding | `collapse.test.js` | One toggle per foldable h2, bound once, glyph outside heading text |
| outline.panel.list | Outline | `outline.test.js` | h2 and h3 listed with ids, jump lands like a click, empty documents say so |
