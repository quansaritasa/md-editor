'use strict';

/* ================= document theme + layout =================
   State and application only. The toolbar that drives it — buttons, menus,
   sliders — belongs to the host, which calls in.

   Persistence goes through a storage prefix so two hosts on the same origin do
   not fight over the same keys. */

// Order is the menu order a host gets from `theme.themes`: the four original
// document looks first, then the palettes people know from their editor, then
// the reading-mode specialists.
const { THEMES, DEFAULTS, makeStore } = require('./theme-store');
const { measureInset, measureHeadingRules, clampLayout, escapeId } = require('./theme-measure');

function createTheme(config) {
  const c = Object.assign({}, DEFAULTS, config);
  const root = c.root;
  const doc = root.ownerDocument;
  const store = makeStore(
    c.storagePrefix != null ? c.storagePrefix : 'md-editor-',
    c.window || doc.defaultView,
    c.storageKeys);
  // An id is the tightest selector available, but a host need not give its
  // element one — `'#' + ''` is the truthy string '#', which matches nothing, so
  // the emptiness has to be checked rather than relied on to be falsy.
  //
  // The class is doubled in the fallback. Layout MUST outrank the theme, and a
  // single `.md-editor` ties with every theme rule, leaving only DOM order to
  // break it — which holds today by accident and would stop holding the moment
  // a host loaded its theme after this <style>.
  const selector = c.selector || (root.id ? '#' + escapeId(root.id) : '.md-editor.md-editor');

  const state = {
    theme: store.get('theme') || c.theme,
    dark: store.get('dark') != null ? store.get('dark') === '1' : c.dark,
    width: clampLayout('width', store.get('width'), c.width),
    font: clampLayout('font', store.get('font'), c.font),
    code: clampLayout('code', store.get('code'), c.code),
  };
  if (!c.themes.includes(state.theme)) state.theme = c.theme;

  function styleEl() {
    let el = doc.getElementById(c.styleId || 'md-editor-layout');
    if (!el) {
      el = doc.createElement('style');
      el.id = c.styleId || 'md-editor-layout';
      doc.head.appendChild(el);
    }
    return el;
  }

  function applyLayout() {
    const el = styleEl();
    const headingCss = measureHeadingRules(root, selector, state.font, el);
    el.textContent =
      selector + ' { max-width: ' + (state.width + measureInset(root)) + 'px; font-size: ' + state.font + 'px; }'
      + headingCss
      + selector + ' pre, ' + selector + ' pre code { font-size: ' + state.code + 'px; }'
      + selector + ' th, ' + selector + ' td { font-size: ' + state.code + 'px; }';
    store.set('width', state.width);
    store.set('font', state.font);
    store.set('code', state.code);
    if (c.onLayout) c.onLayout(Object.assign({}, state));
  }

  // Theme CSS loads ASYNCHRONOUSLY, so measuring right after the href changes
  // reads the OLD theme's padding. Re-measure on load instead. If the <link>
  // already points at this theme, browsers will not re-fire onload, so apply
  // layout immediately.
  function applyTheme() {
    const link = c.link;
    const href = (c.basePath || 'themes/') + state.theme + '.css';
    const unchanged = !!(link && link.getAttribute('href') === href);
    if (link && !unchanged) {
      link.onload = () => applyLayout();
      link.onerror = () => applyLayout();
      link.setAttribute('href', href);
    }
    store.set('theme', state.theme);
    if (c.onTheme) c.onTheme(state.theme);
    if (!link || unchanged) applyLayout();
  }

  function applyDark() {
    doc.documentElement.classList.toggle(c.darkClass || 'dark', state.dark);
    store.set('dark', state.dark ? '1' : '0');
    if (c.onDark) c.onDark(state.dark);
  }

  return {
    themes: c.themes.slice(),
    get: () => Object.assign({}, state),
    setTheme(name) {
      state.theme = c.themes.includes(name) ? name : c.theme;
      applyTheme();
      return state.theme;
    },
    setDark(on) { state.dark = !!on; applyDark(); return state.dark; },
    toggleDark() { return this.setDark(!state.dark); },
    // Any subset: setLayout({ font: 19 }) leaves width and code alone.
    setLayout(next) {
      for (const k of ['width', 'font', 'code']) {
        if (next && next[k] != null) state[k] = clampLayout(k, next[k], state[k]);
      }
      applyLayout();
      return Object.assign({}, state);
    },
    resetLayout() {
      return this.setLayout({ width: c.width, font: c.font, code: c.code });
    },
    // Re-measure without changing anything — after a re-render, the inset may
    // differ because the new document has a different wrapper.
    refresh: applyLayout,
    apply() { applyDark(); applyTheme(); return Object.assign({}, state); },
  };
}

module.exports = { createTheme, THEMES, DEFAULTS, measureInset, makeStore };
