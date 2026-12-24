'use strict';

/* The Changes log, the exported CSS text and the status line. Needs the page's
   state and the pieces it reads from; returns the three functions the page and
   the toolbar call. */

window.TE_CHANGES = (function () {
  function create(ctx) {
    const { state, groups: GROUPS, tecss: TECSS, reader, over, mode, overrideEl, rows } = ctx;
    // The Changes log: one line per overridden field, "was -> now". "Was" is the
    // theme's own value, measured with the override sheet emptied for a moment
    // (synchronously, so nothing paints) and then put back.
    function fmt(f, v) {
      return f.kind === 'color' ? String(v) : v + 'px';
    }
    function renderChanges() {
      const keys = Object.keys(over());
      const log = document.getElementById('te-log');
      document.getElementById('te-nchanges').textContent = keys.length ? '· ' + keys.length + ' ' + mode() : '';
      if (!keys.length) { log.value = ''; return; }
      const el = overrideEl();
      const css = el.textContent;
      el.textContent = '';
      const lines = [];
      for (const r of rows()) {
        if (!(r.f.k in over())) continue;
        const base = r.f.kind === 'color' ? reader.color(r.g, r.f) : Math.round(reader.length(r.g, r.f));
        const was = base === '' || Number.isNaN(base) ? '?' : fmt(r.f, base);
        lines.push(state.theme + '.css: change ' + r.g.label + ': ' + r.f.label + ' ' + was + ' → ' + fmt(r.f, over()[r.f.k]));
      }
      el.textContent = css;
      log.value = lines.join('\n');
    }

    function exportText() {
      const parts = ['/* md-editor theme override — ' + state.theme + '\n'
        + '   Load it after ' + state.theme + '.css. Only the tokens and rules the\n'
        + '   author changed are here; everything else stays the theme\'s own. */'];
      const light = state.over.light;
      const dark = state.over.dark;
      if (Object.keys(light).length) parts.push(TECSS.buildCss(GROUPS, light, '.md-editor', ''));
      if (Object.keys(dark).length) parts.push(TECSS.buildCss(GROUPS, dark, '.md-editor', 'html.dark '));
      return parts.join('\n\n') + '\n';
    }

    function status(msg, ok) {
      const el = document.getElementById('te-status');
      el.textContent = msg;
      el.classList.toggle('ok', !!ok);
      clearTimeout(status.t);
      status.t = setTimeout(() => { el.textContent = ''; }, 2400);
    }

      return { renderChanges, exportText, status };
    }
  return { create };
})();
