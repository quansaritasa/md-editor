# src/render

Owns: markdown parsing and metadata, HTML transforms, callouts, good-view,
title helpers. No DOM, no I/O.
May import: `../deps` and files in this folder.
Entry points: `parse.js`, `transform.js`, `callouts.js`, `goodview.js`, `text.js`.
Tests: `test/render`.
