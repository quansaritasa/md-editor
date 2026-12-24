# Public contracts

The public API is what `src/index.js` exports and `index.d.ts` types. Anything
else is internal. Version is `MdEditor.version`.

## Core

| Member | Contract |
|---|---|
| `version` | The package version string. |
| `configure({ marked, hljs, mermaid, dompurify })` | Overrides peer lookup. Without it, the globals of the same name are used. |
| `build(md, options)` | Pure. Returns `{ html, title, meta }`. Throws on an unknown transform name, and when DOMPurify is missing and `sanitize` is not set. |
| `buildDefaults` | The defaults `build` merges options onto. |
| `transforms` | Names accepted in `options.transforms`. |
| `mount(root, md, options)` | Builds, writes into `root`, wires links, code blocks and mermaid. Resolves to the build result. A newer mount on the same root supersedes an older one. |
| `mountDefaults`, `rootClass` | Mount defaults and the class (`md-editor`) set on the root. |
| `resolveDocPaths`, `bindLinks`, `jumpToAnchor` | The mount steps, usable on their own. |
| `createAdapter(overrides)` | Host adapter: `resolveFile`, `resolvePath`, `openExternal`, `readInject`, `writeFile`. |

## Theme and editor

| Member | Contract |
|---|---|
| `createTheme(config)` | Controller: `get`, `setTheme`, `setDark`, `toggleDark`, `setLayout`, `resetLayout`, `refresh`, `apply`. An unknown theme name is rejected. State persists under a storage prefix. |
| `themes`, `themeDefaults` | Theme names in menu order, and default state. |
| `createEditor(config)` | Controller: `open`, `close`, `cancel`, `save`, `toggle`, `isEditing`, `isDirty`, `value`, `source`, `setSource`, `destroy`. Save results: `saved`, `unchanged`, `error`, `idle`, `stale`. |
| `createSourceFind(config)` | Literal, case-insensitive find over a textarea: `search`, `focus`, `clear`, `count`, `capped`, `ranges`. |
| `sourceClass` | Class added to the textarea while editing. |

## Features and pieces

`features` holds opt-in behaviour: `mermaid`, `mermaidZoom`, `mermaidFullscreen`,
`mermaidGraph`, `mermaidFocus`, `mermaidSearch`, `swatches`, `codeBlocks`, `collapse`,
`outline`, `outlineFold`, `outlineSlug`. Each member and its signature is
declared in `index.d.ts`.

`parse`, `goodview`, `transform`, `titleFromH1` and `titleFromStem` expose the
pipeline stages for hosts that compose their own.

## Rules

- The library owns no chrome. Hosts supply toolbars and call in.
- Every option and result shape in `index.d.ts` matches the runtime.
- Raw HTML is sanitized unless the host opts out.
