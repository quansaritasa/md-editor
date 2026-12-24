# src/theme

Owns: theme and layout state, persistence under a storage prefix, inset and
heading-rule measuring. The toolbar belongs to the host.
May import: files in this folder only.
Entry points: `theme.js` (`createTheme`); `theme-store.js` holds the theme list.
Tests: `test/theme`.
