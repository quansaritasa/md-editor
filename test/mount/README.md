# test/mount

Mount, path resolution and link binding tests.

| Id | Feature | File | What it guarantees |
|---|---|---|---|
| mount.links.resolve | Path resolution | `mount.test.js` | Relative pictures and links resolve against the document; absolute, scheme and anchor hrefs are left alone |
| mount.links.web | Link routing | `mount.test.js` | A web link goes to the adapter, not to `onNavigate` |
