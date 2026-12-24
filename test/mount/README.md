# test/mount

Mount and code block tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| mount.links.resolve | Path resolution | `mount.test.js` | Relative pictures and links resolve against the document; absolute, scheme and anchor hrefs are left alone |
| mount.links.web | Link routing | `mount.test.js` | A web link goes to the adapter, not to `onNavigate` |
| mount.code.copy | Copy button | `mount-code.test.js` | Copy puts the block text on the clipboard; a rejected write reports failure |
| mount.code.full | Copy Full | `mount-code.test.js` | The sidecar prompt is spliced around the code |
