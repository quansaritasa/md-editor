# test/mermaid

Mermaid rendering and viewer tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| mermaid.render.error | Failed parse | `mermaid.test.js` | A diagram that fails leaves no error graphic; foreign elements are never swept |
| mermaid.render.src | Diagram source | `mermaid.test.js` | Source handed to mermaid ends with a newline |
| mermaid.lazy.visible | Lazy draw | `mermaid-lazy.test.js` | A diagram is drawn when seen; a newer render drops the old watch; no observer draws all |
| mermaid.theme.redraw | Theme colours | `mermaid-theme.test.js` | A theme switch redraws in its colours; host `mermaidConfig` wins |
| mermaid.nav.graph | Graph reading | `mermaid-nav.test.js` | ER, flowchart and class diagrams read back; neighbourhood is the node plus hops |
| mermaid.focus.click | Focus | `mermaid-focus.test.js` | A click toggles focus, a drag does not, a right click lights two hops |
| mermaid.branch.hues | Branches | `mermaid-branch.test.js` | Trunk and branches are tagged; swatches cycle |
| mermaid.shapes.frames | ER frames, sequence directions | `mermaid-shapes.test.js` | Each table gets a rounded clip, card and frame once; messages coloured forward, back, self with own arrowheads |
| mermaid.swatch.palette | Swatches | `mermaid-swatch.test.js` | Ink reads on every fill; author picks; class boxes and participants in turn; mindmap by depth; ER untouched |
| mermaid.lines.base | Line colours | `mermaid-shapes.test.js` | Flowchart arrows take their base node's border, arrowheads too; lifelines their participant's; author strokes kept |
| mermaid.charts.swatches | Other charts | `mermaid-charts.test.js` | Kanban, packet, sankey, requirement, block, radar, architecture, C4 and xychart in swatches; colour scales from swatches; timeline and gitGraph labels centred |
| mermaid.degree.partners | Degree | `mermaid-degree.test.js` | Tables are tagged with their distinct partner count |
| mermaid.relations.model | Relations | `mermaid-relations.test.js` | Keys per table and cardinality per end; a self-relationship is listed once |
| mermaid.frame.fit | Fullscreen frame | `mermaid-frame.test.js` | Fit on entry, a pair is framed, OS fullscreen closes once |
