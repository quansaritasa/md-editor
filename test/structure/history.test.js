'use strict';

// Ids: structure.history.words
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { walk, ROOT } = require('./scan');
const path = require('node:path');

const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const BAD = [
  /\b(was|were|previously|formerly|deprecated|legacy|no longer|used to)\b/i,
  /\b\d{4}-\d{2}-\d{2}\b/,
  /\b(19|20)\d{2}\b/,
  new RegExp(`\\b${MONTH}\\.? +(?:\\d{1,2}\\b|\\d{4}\\b)`, 'i'),
];

const isReadme = (f) => f === 'README.md' || f.endsWith(`${path.sep}README.md`) || f.endsWith('/README.md');

test('structure, contract, porting and package docs carry no history words or dates', () => {
  const files = [
    ...walk('docs').filter((f) => f.endsWith('.md')),
    ...walk('src').filter(isReadme),
    ...walk('test').filter(isReadme),
  ];
  const hits = [];
  for (const f of files) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      for (const re of BAD) {
        const m = line.match(re);
        if (m) hits.push(`${f}:${i + 1}: ${m[0]}`);
      }
    });
  }
  assert.ok(files.length > 10);
  assert.deepStrictEqual(hits, []);
});
