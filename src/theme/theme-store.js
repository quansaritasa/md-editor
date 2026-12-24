'use strict';

// Order is the menu order a host gets from `theme.themes`: the four original
// document looks first, then the palettes people know from their editor, then
// the reading-mode specialists.
const THEMES = [
  'card', 'modern', 'glass', 'claude',
  'catppuccin', 'nord', 'gruvbox', 'solarized',
  'terminal', 'editorial', 'eink', 'blossom',
  'block', 'book',
];

const DEFAULTS = {
  themes: THEMES,
  // storagePrefix: 'md-editor-'    namespaces the persisted keys
  // storageKeys: { theme, dark, width, font, code }   overrides them one by one
  theme: 'card',
  dark: false,
  // Text column width, and the two font sizes. Width is the TEXT width, not the
  // element width — see measureInset.
  width: 1000,
  font: 16,
  code: 15,
};

// Storage comes from the window that owns the mount element, not from an
// ambient global: they are the same thing on an ordinary page, but a document
// inside an iframe has its own, and reaching for the outer one would write the
// wrong store. Missing or blocked storage degrades to not persisting.
// `keys` lets a host that already has persisted settings keep its own names, so
// adopting the library does not silently reset everyone's saved theme.
function makeStore(prefix, win, keys) {
  const key = (k) => ((keys && keys[k]) || prefix + k);
  const ls = () => {
    try { return (win && win.localStorage) || (typeof localStorage !== 'undefined' ? localStorage : null); }
    catch (e) { return null; }   // a blocked cookie policy throws on access
  };
  return {
    get(k) { try { const s = ls(); return s ? s.getItem(key(k)) : null; } catch (e) { return null; } },
    set(k, v) { try { const s = ls(); if (s) s.setItem(key(k), String(v)); } catch (e) {} },
  };
}

module.exports = { THEMES, DEFAULTS, makeStore };
