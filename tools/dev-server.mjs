// Servidor local para desarrollo y pruebas: sirve los archivos estáticos y ejecuta /api/* como en Vercel.
// Uso: npm install && npm run dev   →   http://localhost:3000
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

// Carga .env (formato CLAVE=valor) si existe
for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
  '.webm': 'video/webm', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

async function serveStatic(req, res, pathname) {
  let file = path.join(root, decodeURIComponent(pathname));
  if (!file.startsWith(root)) { res.statusCode = 403; return res.end('Forbidden'); }
  const candidates = [file, file + '.html', path.join(file, 'index.html')];
  for (const f of candidates) {
    try {
      const s = await stat(f);
      if (!s.isFile()) continue;
      const ext = path.extname(f);
      const type = TYPES[ext] || 'application/octet-stream';
      // Soporte de Range para videos
      const range = req.headers.range;
      if (range && /^bytes=/.test(range)) {
        const [a, b] = range.replace('bytes=', '').split('-');
        const start = parseInt(a, 10) || 0, end = b ? parseInt(b, 10) : s.size - 1;
        const buf = (await readFile(f)).subarray(start, end + 1);
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${s.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': buf.length });
        return res.end(buf);
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': s.size, 'Accept-Ranges': 'bytes' });
      return res.end(await readFile(f));
    } catch { /* siguiente */ }
  }
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(existsSync('404.html') ? await readFile('404.html') : 'No encontrado');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const m = url.pathname.match(/^\/api\/([a-z0-9-]+)\/?$/i);
  if (m && !m[1].startsWith('_')) {
    const file = path.join(root, 'api', `${m[1]}.js`);
    if (!existsSync(file)) { res.statusCode = 404; return res.end('{"error":"not found"}'); }
    try {
      const mod = await import(pathToFileURL(file).href);
      req.query = Object.fromEntries(url.searchParams.entries());
      return await mod.default(req, res);
    } catch (err) {
      console.error(err);
      res.statusCode = 500; return res.end('{"error":"server"}');
    }
  }
  return serveStatic(req, res, url.pathname === '/' ? '/index.html' : url.pathname);
});

const port = Number(process.env.PORT || 3000);
server.listen(port, () => console.log(`I WANT IT → http://localhost:${port}`));
