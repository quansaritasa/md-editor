'use strict';

// Helpers shared by the structure guards. No tests, no side effects.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const CODE_EXT = ['.js', '.mjs', '.cjs', '.ts', '.py'];
const SKIP = new Set(['node_modules', 'vendor', '.git']);

// Every file under dir (absolute or repo-relative), repo-relative, sorted.
function walk(dir) {
  const abs = path.resolve(ROOT, dir);
  const out = [];
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const rel = path.relative(ROOT, path.join(abs, e.name));
    if (e.isDirectory()) out.push(...walk(rel));
    else out.push(rel);
  }
  return out.sort();
}

function codeFiles(dir) {
  return walk(dir).filter((f) => CODE_EXT.includes(path.extname(f)));
}

function exists(rel) {
  try { return fs.statSync(path.join(ROOT, rel)).isFile(); } catch { return false; }
}

function resolveTarget(fromFile, spec) {
  const base = path.join(path.dirname(fromFile), spec);
  for (const c of [base, base + '.js', path.join(base, 'index.js')]) {
    if (exists(c)) return path.normalize(c);
  }
  return null;
}

// Strip JS line/block comments while leaving quoted strings intact.
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g,
    (m) => (m[0] === '/' ? ' ' : m));
}

// Resolved repo-relative targets of relative require('./x') / require('../x').
function requiresOf(file) {
  const src = stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const out = [];
  const re = /require\(\s*['"](\.{1,2}(?:\/[^'"]*)?)['"]\s*\)/g;
  let m;
  while ((m = re.exec(src))) {
    const t = resolveTarget(file, m[1]);
    if (t) out.push(t);
  }
  return out;
}

// Bare (non-relative) require('pkg') specifiers in file.
function bareRequiresOf(file) {
  const src = stripComments(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const out = [];
  const re = /require\(\s*['"]([^.'"][^'"]*)['"]\s*\)/g;
  let m;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

// Layer name of a src file: 'render', 'editor', 'theme', 'features' or 'top'.
function layerOf(file) {
  const parts = file.split(path.sep);
  if (parts[0] !== 'src') return null;
  if (parts.length === 2) return 'top';
  return parts[1];
}

// Feature package name for src/features/<name>/..., else null.
function featureOf(file) {
  const parts = file.split(path.sep);
  return parts[0] === 'src' && parts[1] === 'features' && parts.length > 3 ? parts[2] : null;
}

module.exports = { ROOT, walk, codeFiles, requiresOf, bareRequiresOf, layerOf, featureOf };
