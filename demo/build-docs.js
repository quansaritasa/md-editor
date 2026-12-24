// Regenerate demo/docs.js from test/corpus. Run after editing a corpus file.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const pick = { all: 'transforms-all.md', skill: 'skill-metablock.md', txt: 'kv-lines.txt' };
const out = {};
const rd = (f) => fs.readFileSync(path.join(__dirname, 'readme', f), 'utf8');
// "full" = every element a theme styles (showcase) plus a real README; it is the first option in index.html.
const full = { full: rd('showcase.md') + '\n\n' + rd('diagrams.md') + '\n\n' + rd('qview-readme.md'), diagrams: rd('diagrams.md') };
for (const [k, f] of Object.entries(pick)) out[k] = fs.readFileSync(path.join(ROOT, 'test/corpus', f), 'utf8');
Object.assign(out, full);
fs.writeFileSync(path.join(__dirname, 'docs.js'),
  '// Generated from test/corpus by demo/build-docs.js — the samples are inlined\n'
  + '// because a file:// page cannot fetch() its neighbours.\n'
  + 'window.DEMO_DOCS = ' + JSON.stringify(out, null, 2) + ';\n');
console.log('demo/docs.js written');

// The theme editor previews a real-world document instead of a fixture: Qview's
// README, cloned to demo/readme/ because a file:// page cannot fetch() a
// neighbour. Its pictures were copied to demo/docs/screenshots/ too, so the
// relative srcs the markdown carries resolve against the page that mounts it.
const readme = path.join(__dirname, 'readme', 'qview-readme.md');
// qa-notes.md is prepended; showcase.md is appended: it exercises every element a theme styles, so colours can be checked in one scroll.
const text = fs.readFileSync(path.join(__dirname, 'readme', 'qa-notes.md'), 'utf8') + fs.readFileSync(readme, 'utf8') + fs.readFileSync(path.join(__dirname, 'readme', 'showcase.md'), 'utf8');
fs.writeFileSync(path.join(__dirname, 'theme-editor', 'theme-editor-doc.js'),
  '// Generated from demo/readme/qview-readme.md by demo/build-docs.js — rerun it\n'
  + '// after re-cloning the README, do not hand-edit.\n'
  + 'window.TE_DOC = { name: ' + JSON.stringify('qview-readme.md') + ', text: ' + JSON.stringify(text.replace(/\]\(docs\/screenshots\//g, '](../docs/screenshots/')) + ' };\n');
console.log('demo/theme-editor/theme-editor-doc.js written');
