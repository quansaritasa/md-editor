'use strict';

// Ids: structure.readmes.ids
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { walk, ROOT } = require('./scan');

const testDir = path.join(ROOT, 'test');
const dirs = fs.readdirSync(testDir, { withFileTypes: true })
  .filter((e) => e.isDirectory()).map((e) => e.name);

test('every test folder has a README.md', () => {
  assert.ok(dirs.length > 0);
  assert.deepStrictEqual(dirs.filter((d) => !fs.existsSync(path.join(testDir, d, 'README.md'))), []);
});

test('README ids appear in their files and every test file has a row', () => {
  const problems = [];
  for (const d of dirs) {
    const tests = fs.readdirSync(path.join(testDir, d)).filter((f) => f.endsWith('.test.js'));
    if (!tests.length) continue;
    const named = new Set();
    const readme = fs.readFileSync(path.join(testDir, d, 'README.md'), 'utf8');
    for (const line of readme.split('\n')) {
      const c = line.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
      if (c.length < 3 || !/^[a-z]+(\.[a-z0-9]+)+$/.test(c[0])) continue;
      const file = c[2].replace(/`/g, '');
      named.add(file);
      const p = path.join(testDir, d, file);
      if (!fs.existsSync(p)) { problems.push(`${d}: ${file} missing`); continue; }
      if (!fs.readFileSync(p, 'utf8').includes(c[0])) problems.push(`${d}/${file}: id ${c[0]} not named`);
    }
    for (const t of tests) if (!named.has(t)) problems.push(`${d}/${t}: no README row`);
  }
  assert.deepStrictEqual(problems, []);
});

test('every src folder has a README.md and every file it names exists', () => {
  const srcDirs = new Set(['src']);
  for (const f of walk('src')) srcDirs.add(path.dirname(f));
  const problems = [];
  for (const d of [...srcDirs].sort()) {
    const readmePath = path.join(ROOT, d, 'README.md');
    if (!fs.existsSync(readmePath)) { problems.push(`${d}: README.md missing`); continue; }
    const text = fs.readFileSync(readmePath, 'utf8');
    for (const m of text.matchAll(/`([^`]+\.js)`/g)) {
      const ref = m[1];
      if (ref.startsWith('dist/')) continue;
      const target = ref.startsWith('test/') ? path.join(ROOT, ref) : path.join(ROOT, d, ref);
      if (!fs.existsSync(target)) problems.push(`${d}/README.md: ${ref} missing`);
    }
  }
  assert.deepStrictEqual(problems, []);
});
