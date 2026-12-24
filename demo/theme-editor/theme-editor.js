'use strict';

/* The theme editor page: a theme list on the left, the document on the stage,
   and the attributes that write the override on the right.

   The override is ONE <style> in <head>, appended after the theme link and the
   base sheet, and every rule in it is scoped by #te-preview — an id, so it
   outranks the themes' `.md-editor` rules whatever order they load in. Nothing
   here writes into themes/*.css: what the author keeps is the exported text,
   and the preview is the same builder with a different selector.

   The pieces around this file: theme-editor-read.js measures the theme's own
   values, theme-editor-panel.js draws the rows, theme-editor-picker.js docks the
   vendored colour picker as a popup under a chip, theme-css.js turns overrides into CSS,
   theme-editor-changes.js keeps the Changes log, the export and the status line, and
   theme-editor-bar.js wires the toolbar. */

const GROUPS = window.TE_FIELDS;
const TECSS = window.TE_CSS;

const root = document.getElementById('te-preview');
const link = document.getElementById('te-theme-css');
const stage = document.getElementById('te-stage');

const state = {
  theme: 'card',
  dark: false,
  file: '',
  // One override set per mode: every theme carries a light and a dark block,
  // and a colour that reads on ivory is wrong on charcoal.
  over: { light: {}, dark: {} },
};
const mode = () => (state.dark ? 'dark' : 'light');
const over = () => state.over[mode()];

/* ---------- remembered between visits ---------- */
// Theme, mode and both override sets. localStorage can throw (private window,
// blocked site data) or hold junk, so every touch is guarded and the page
// starts fresh when it fails.
const KEY = 'md-editor.theme-editor';
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ theme: state.theme, dark: state.dark, over: state.over }));
  } catch (e) {}
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || typeof s !== 'object') return;
    if (MdEditor.themes.includes(s.theme)) state.theme = s.theme;
    state.dark = !!s.dark;
    for (const m of ['light', 'dark']) {
      const o = s.over && s.over[m];
      if (o && typeof o === 'object' && !Array.isArray(o)) state.over[m] = o;
    }
  } catch (e) {}
}

const reader = TE_READ.createReader(root);
const picker = TE_PICKER.createPicker();
const panel = TE_PANEL.createPanel({
  groups: GROUPS,
  box: document.getElementById('te-groups'),
  reader,
  over,
  picker,
  onEdit: (key, value) => {
    over()[key] = value;
    apply();
  },
  onClear: (key) => {
    delete over()[key];
    apply();
  },
});

/* ---------- the override sheet ---------- */
// The stage wears the theme's page colour: without it a narrow column sits on
// the app's grey and reads as a card, not as the page a reader gets. Read from
// the preview, so an overridden --bg reaches the stage as well.
function mirrorStage() {
  stage.style.setProperty('--te-page',
    TECSS.toHex(getComputedStyle(root).getPropertyValue('--bg')) || '');
}

function overrideEl() {
  let el = document.getElementById('te-override');
  if (!el) {
    el = document.createElement('style');
    el.id = 'te-override';
    document.head.appendChild(el);
  }
  return el;
}

const changes = TE_CHANGES.create({
  state, groups: GROUPS, tecss: TECSS, reader, over, mode, overrideEl, rows: () => panel.rows,
});
const { renderChanges, exportText, status } = changes;

function apply() {
  overrideEl().textContent = TECSS.buildCss(GROUPS, over(), '#te-preview', '');
  mirrorStage();
  renderChanges();
  save();
}

function prefill() {
  panel.prefill();
  renderChanges();
  document.getElementById('te-which').textContent = mode();
  mirrorStage();
}

/* ---------- themes, document, export ---------- */
function setTheme(name) {
  state.theme = name;
  save();
  link.setAttribute('href', '../../themes/' + name + '.css');
  document.querySelectorAll('.te-theme').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === name);
  });
  document.getElementById('te-name').textContent = state.file ? state.file + ' · ' + name : name;
}

function buildThemes() {
  const box = document.getElementById('te-theme-list');
  for (const name of MdEditor.themes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'te-theme';
    b.dataset.theme = name;
    b.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    b.addEventListener('click', () => setTheme(name));
    box.appendChild(b);
  }
  TE_KEYS.bindThemeArrows(box, setTheme);
}

async function show(text, name) {
  state.file = name || 'untitled.md';
  document.getElementById('te-name').textContent = state.file + ' · ' + state.theme;
  await MdEditor.mount(root, text, { docPath: location.href });
  stage.scrollTop = 0;
  apply();
  prefill();
  document.title = state.file + ' — md-editor theme editor';
}

const { bindBar } = TE_BAR.create({ state, mode, picker, apply, prefill, show, exportText, status });

(function init() {
  document.getElementById('te-ver').textContent = 'v' + MdEditor.version;
  buildThemes();
  panel.build();
  bindBar();
  restore();
  document.getElementById('te-dark').checked = state.dark;
  document.documentElement.classList.toggle('dark', state.dark);
  picker.setDark(state.dark);
  // The sheet's load is the only signal that the new theme's rules are in
  // place; measuring before it fires reads the previous theme's numbers.
  link.addEventListener('load', () => { if (panel.rows.length) prefill(); });
  setTheme(state.theme);
  const doc = window.TE_DOC || { name: 'untitled.md', text: '# Empty\n' };
  show(doc.text, doc.name);
})();
