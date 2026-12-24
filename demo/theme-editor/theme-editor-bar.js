'use strict';

/* The toolbar: resizable left column, dark toggle, reset, copy, download, open
   file. Wired once from the page, with the page's state and callbacks. */

window.TE_BAR = (function () {
  function create(ctx) {
    const { state, mode, picker, apply, prefill, show, exportText, status } = ctx;
    /* ---------- resizable left column ---------- */
    const WKEY = 'md-editor.theme-editor.left';
    function setLeft(px) {
      document.getElementById('te-main').style.setProperty('--te-left',
        Math.max(140, Math.min(520, Math.round(px))) + 'px');
    }
    function bindResize() {
      try { const w = Number(localStorage.getItem(WKEY)); if (w) setLeft(w); } catch (e) {}
      const bar = document.getElementById('te-resize');
      const main = document.getElementById('te-main');
      bar.addEventListener('pointerdown', (e) => {
        bar.setPointerCapture(e.pointerId);
        bar.classList.add('drag');
        document.body.classList.add('te-resizing');
      });
      bar.addEventListener('pointermove', (e) => {
        if (bar.hasPointerCapture(e.pointerId)) setLeft(e.clientX - main.getBoundingClientRect().left);
      });
      const end = (e) => {
        bar.classList.remove('drag');
        document.body.classList.remove('te-resizing');
        try { localStorage.setItem(WKEY, parseInt(main.style.getPropertyValue('--te-left'), 10) || ''); } catch (err) {}
      };
      bar.addEventListener('pointerup', end);
      bar.addEventListener('pointercancel', end);
    }

    function bindBar() {
      bindResize();
      document.getElementById('te-dark').addEventListener('change', (e) => {
        state.dark = e.target.checked;
        document.documentElement.classList.toggle('dark', state.dark);
        picker.setDark(state.dark);
        apply();
        prefill();
      });
      const reset = () => {
        state.over[mode()] = {};
        apply();
        prefill();
        status('Cleared the ' + mode() + ' changes', true);
      };
      document.getElementById('te-reset').addEventListener('click', reset);
      document.getElementById('te-reset-top').addEventListener('click', reset);
      document.getElementById('te-copy').addEventListener('click', () => copyText(exportText(), 'CSS copied'));
      document.getElementById('te-copy-log').addEventListener('click', () => {
        const t = document.getElementById('te-log').value;
        if (t) copyText(t, 'Changes copied');
      });
      async function copyText(text, done) {
        try {
          await navigator.clipboard.writeText(text);
          status(done, true);
          return;
        } catch (e) {}
        // A page opened from disk has no clipboard permission to write to, so the
        // old selection trick is the path that works there.
        let ok = false;
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.cssText = 'position:fixed;left:-9999px;top:0';
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand('copy');
          ta.remove();
        } catch (e) {}
        status(ok ? done : 'Clipboard refused — use Download', ok);
      }
      document.getElementById('te-download').addEventListener('click', () => {
        const blob = new Blob([exportText()], { type: 'text/css' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = state.theme + '-override.css';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        status('Saved ' + a.download, true);
      });
      const file = document.getElementById('te-file');
      document.querySelector('label[for="te-file"]').addEventListener('click', (e) => {
        e.preventDefault();
        file.click();
      });
      file.addEventListener('change', async () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const text = await f.text();
        file.value = '';      // so the same file can be opened again
        await show(text, f.name);
      });
    }

      return { bindBar };
  }
  return { create };
})();
