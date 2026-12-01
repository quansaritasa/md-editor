'use strict';

// Optional destructive string tidying: flattens embedded newlines and turns
// double quotes inside string values into single ones. Off by default so
// formatting JSON never silently mutates the underlying data.
function tidy(v) {
  if (typeof v === 'string') return v.replace(/\s*\n\s*/g, ' ').replace(/"/g, "'");
  if (Array.isArray(v)) return v.map(tidy);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)]));
  return v;
}

function json(text, options) {
  try {
    const parsed = JSON.parse(text);
    const value = options && options.tidyStrings ? tidy(parsed) : parsed;
    return JSON.stringify(value, null, 2);
  } catch (e) {
    return null;
  }
}

module.exports = { json };
