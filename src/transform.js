'use strict';

/* ================= HTML post-processing =================
   Four steps always run once post-processing is on, because the themes and the
   collapse/outline features are written against the markup they produce:
   sections, code blocks, blockquotes, tables. Everything else is opt-in and
   lives in transform-cards.js. */

const cards = require('./transform-cards');
const { escapeHtml } = require('./util');

// Standalone [BRACKET HEADING] lines become real headings. Runs on the markdown
// SOURCE, not the HTML, so marked still sees a well-formed document.
function boldTxtHeadings(md) {
  // Merge "LABEL:" + single value line into "LABEL: VALUE" so key-value pairs
  // (e.g. "OUTFIT:\n[USER_OUTFIT]", "MOOD:\nAUTO") stay on one line.
  md = md.replace(/(^|\n)([^\n:]+):[ \t]*\n[ \t]*([^\n]+)[ \t]*(?=\n[ \t]*\n|\n*$)/g, '$1$2: $3');
  return md.replace(/^[ \t]*\[([^\]]+)\][ \t]*$/gm, (_, text) => '<h2 class="md-txt-head">[' + escapeHtml(text) + ']</h2>\n');
}

// Opt-in: a card layout uses <h2> boundaries as its dividers, so a document
// written with --- rules between the same sections would draw them twice.
function stripHorizontalRules(html) {
  return html.replace(/\s*<hr\s*\/?>\s*/gi, '\n');
}

const CONTAINER_TAG = /^<(\/?)(div|blockquote|details|section|table|ul|ol|pre|figure|aside|article|nav|header|footer|main|form|dl)(?=[\s/>])/i;

// Split at every top-level <h2> so each run of content becomes one addressable
// block — what the themes paint and what section-collapse folds. Headings nested
// inside a callout, blockquote, or details block are left alone so we never
// slice an open container across two <section>s.
function wrapSections(html) {
  html = html.trim();
  if (!html) return '';
  const tagRe = /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/gi;
  const cuts = [];
  let depth = 0;
  let m;
  while ((m = tagRe.exec(html))) {
    const tag = m[0];
    const cm = CONTAINER_TAG.exec(tag);
    if (cm) {
      if (cm[1]) depth = Math.max(0, depth - 1);
      else if (!tag.endsWith('/>')) depth++;
    } else if (depth === 0 && /^<h2(?:\s|>)/i.test(tag)) {
      cuts.push(m.index);
    }
  }
  const chunks = [];
  let start = 0;
  for (const cut of cuts) {
    if (cut > start) chunks.push(html.slice(start, cut));
    start = cut;
  }
  chunks.push(html.slice(start));
  return chunks.filter((c) => c.trim()).map((c) => '<section class="md-section">\n' + c.trim() + '\n</section>').join('\n');
}

// The buttons are emitted unwired; the code-blocks feature binds them later.
// Mermaid fences are skipped — they get replaced by an SVG, not decorated.
function wrapCodeBlocks(html) {
  return html.replace(/<pre><code(?: class="([^"]*)")?>(.*?)<\/code><\/pre>/gs, (match, classes, codeHtml) => {
    if (classes && classes.includes('language-mermaid')) return match;
    const button = '<button class="md-code-full-btn" type="button" style="display:none" aria-label="Copy code with _pre/_post prompt">Copy Full</button>'
      + '<button class="md-code-wrap-btn" type="button" aria-label="Toggle wrap">Wrap</button>'
      + '<button class="md-code-beautify-btn" type="button" style="display:none" aria-label="Beautify code">Beautify</button>'
      + '<button class="md-code-copy-btn" type="button" aria-label="Copy code">Copy</button>';
    const codeClassAttr = classes && classes.trim() ? ' class="' + classes.trim() + '"' : '';
    return '<div class="md-code-block">' + button + '<pre><code' + codeClassAttr + '>' + codeHtml + '</code></pre></div>';
  });
}

// A blockquote opening with a bolded Note/Warning or Info/Tip label is an
// admonition; the extra class is what colours it. Tracks nesting depth so
// nested blockquotes stay balanced rather than closing early on the inner tag.
function wrapBlockquotes(html) {
  const re = /<(\/?)blockquote(?:\s[^>]*)?>/gi;
  let out = '';
  let last = 0;
  let depth = 0;
  let openStart = -1;
  let innerStart = -1;
  let m;
  while ((m = re.exec(html))) {
    if (!m[1]) {
      if (depth === 0) {
        openStart = m.index;
        innerStart = re.lastIndex;
      }
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0) {
        const inner = html.slice(innerStart, m.index);
        let extraClass = '';
        if (/<p>\s*<strong>\s*(?:⚠️\s*)?(?:Note|Warning|Warn)\s*[:：]?\s*<\/strong>/i.test(inner)) extraClass = ' md-note';
        else if (/<p>\s*<strong>\s*(?:ℹ️\s*)?(?:Info|Information|Tip)\s*[:：]?\s*<\/strong>/i.test(inner)) extraClass = ' md-info';
        out += html.slice(last, openStart) + '<div class="md-blockquotes' + extraClass + '">' + inner + '</div>';
        last = re.lastIndex;
      }
    }
  }
  return last ? out + html.slice(last) : html;
}

// A table is only as narrow as its widest unbreakable cell, so one long
// identifier in one cell pushes the whole table past the card it sits in — and
// the card has to clip, for its rounded corners, which leaves those columns
// unreachable rather than merely off screen. The wrapper gives the overflow a
// scrollbar of its own and leaves every column width alone. Markdown cannot
// nest a table inside a table, so the lazy match is safe here.
function wrapTables(html) {
  return html.replace(/<table(?:\s[^>]*)?>[\s\S]*?<\/table>/g,
    (t) => '<div class="md-table-scroll">' + t + '</div>');
}

const OPTIONAL = ['txt-headings', 'strip-hr', 'header', 'data-labels', 'qa-cards', 'example-boxes', 'field-tables', 'good-view'];

// Step order is load-bearing: sections must exist before the Q&A pass can find
// one, and the header card is prepended only after sections are wrapped so it
// never becomes a section itself.
function run(html, ctx) {
  const t = ctx.transforms;
  const title = ctx.title || '';
  const meta = ctx.meta || {};
  const hasHeader = t.has('header') && !!(title || Object.keys(meta).length);

  if (hasHeader) html = cards.stripDuplicateTitleHeading(html, title);
  if (t.has('strip-hr')) html = stripHorizontalRules(html);
  html = wrapSections(html);
  if (hasHeader) html = cards.buildHeader(title, meta) + '\n' + html;
  if (t.has('data-labels')) html = cards.addDataLabels(html);
  if (t.has('qa-cards')) html = cards.wrapQaCards(html);
  if (t.has('example-boxes')) html = cards.wrapExampleBoxes(html);
  if (t.has('field-tables')) html = cards.wrapFieldTables(html);
  html = wrapCodeBlocks(html);
  html = wrapBlockquotes(html);
  // Last: field-tables may still be inventing tables above, and the wrapper has
  // to go around the finished one.
  html = wrapTables(html);
  return html;
}

module.exports = {
  OPTIONAL, run, boldTxtHeadings, stripHorizontalRules, wrapSections, wrapCodeBlocks, wrapBlockquotes,
  wrapTables,
};
