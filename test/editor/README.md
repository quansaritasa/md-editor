# test/editor

Source editor tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| editor.open.dirty | Open and dirty | `editor.test.js` | Open loads and focuses; editing marks dirty and reverting clears it |
| editor.close.save | Close | `editor-close.test.js` | Close saves pending edits; a failed write returns the last saved text; discard drops edits |
| editor.save.race | Save race | `editor-save-race.test.js` | Edits during a save keep the buffer dirty; a new file is not clobbered |
| editor.find.literal | Find | `editor-find.test.js` | Case-insensitive, literal matching; a textarea is required |
