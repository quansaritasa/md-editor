# test/theme

Theme and layout tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| theme.mount.scope | Scope class | `theme.test.js` | Mount applies the scope class; good-view tracks the transform; `setTheme` rejects unknown names |
| theme.inset.measure | Inset | `theme-inset.test.js` | Inset is measured on a laid-out section; unmeasurable probes yield none |
| theme.files.tokens | Theme files | `theme-inset.test.js` | Every listed theme defines the shared tokens in light and dark |
| theme.fonts.host | Theme fonts | `theme-fonts.test.js` | Themes read `--md-font` and `--md-mono`; block, editorial and eink keep their own text font |
| theme.editor.fields | Theme editor | `theme-editor.test.js` | Every field is writable with a unique key; colours normalise to hex |
