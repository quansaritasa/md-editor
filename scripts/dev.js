// Dev server for the demo pages: `npm run dev`, then open the URL it prints (http://127.0.0.1:8766/demo/
// by default). A port another app holds is skipped: the next free one up to 20 above is taken instead.
// Static files are served as they are on disk, so css/ and themes/ edits show on a reload.
// The one built file, /dist/md-editor.js, is bundled from src/ on every request, so
// there is no `npm run build` between an edit and a reload. Nothing is written to dist/.
const esbuild = require('esbuild');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 8766;
// Loopback only: the server hands out every file under ROOT, .git/ included.
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.map': 'application/json',
};

async function bundle() {
  const r = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'index.js')],
    bundle: true, format: 'iife', globalName: 'MdEditor', target: ['chrome120'],
    write: false, sourcemap: 'inline',
  });
  return r.outputFiles[0].text;
}

function safePath(url) {
  const target = url.endsWith('/') ? url + 'index.html' : url;
  const rel = target.replace(/^\/+/, '');
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return null;
  return file;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  let url;
  try {
    url = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad Request');
  }
  if (url.includes('\0')) { res.writeHead(400); return res.end('Bad Request'); }
  try {
    if (url === '/dist/md-editor.js') {
      res.writeHead(200, { 'Content-Type': TYPES['.js'] });
      return res.end(await bundle());
    }
    const file = safePath(url);
    if (!file) { res.writeHead(403); return res.end(); }
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(String(e.message));
  }
});

function listen(port) {
  server.once('error', (e) => {
    if (e.code !== 'EADDRINUSE' || port >= PORT + 20) throw e;
    console.log('[dev] port ' + port + ' is taken, trying ' + (port + 1));
    listen(port + 1);
  });
  server.listen(port, HOST);
}
server.on('listening', () => console.log('[dev] http://' + HOST + ':' + server.address().port + '/demo/'));
listen(PORT);
