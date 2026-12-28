# Decisions

Newest first. `dkit` rules = "Deciding alone" in `../dkit/north-star.md`.

- 2026-12-28: code chips are same-hue swatches: a pale tint of each theme's accent with a deep ink of it (modern, nord, glass, card navy; block teal, blossom rose, book cocoa, claude terracotta, editorial crimson, gruvbox teal-blue, solarized blue, terminal green). catppuccin already matched; eink stays grey. Reason: the owner's explicit request.
- 2026-12-25: `npm test` has 2 Windows-only failures left as is: `layers.test.js` (backslash paths) and `mermaid-swatch.test.js` (CRLF checkout of `css/swatches.css`). Rule: smaller change.
- 2026-12-25: this log sits at the root, because a repo test bans dates under `docs/`. Rule: follow the repo.
- 2026-12-25: kept the pre-update stash and a patch backup until the owner has checked the result. Rule: reversible.
- 2026-12-25: moved the mermaid label-size fix into `mermaid-init.js`, where upstream moved the init code. Rule: follow the repo layout.
- 2026-12-25: dropped the local label-centering CSS in `base.css`; upstream's `css/mermaid-modern.css` already centres labels. Rule: smaller.
- 2026-12-25: code chip colours are `#AC3B43E6` on `#FAF7C9`, over upstream's `#BB3841E6` on `#FBF6AE`. Reason: the owner's later, explicit request.
- 2026-12-25: fast-forwarded local `main` (27 commits) and reapplied the uncommitted edits, so the demo shows the current docs. Rule: reversible and testable.
- 2026-12-25: md-editor has no `north-star.md`, so used the `dkit` rules. Rule: repo rules first, then the closest sibling.
- 2026-12-25: code chip text is `#AC3B43`, fully opaque, replacing `#AC3B43E6`. Reason: the owner's request.
