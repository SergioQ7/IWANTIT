// Utilidades HTTP compatibles con Vercel Functions (Node) y con el servidor local de desarrollo.

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJson(req, limit = 64 * 1024) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return safeParse(req.body);
  if (Buffer.isBuffer(req.body)) return safeParse(req.body.toString('utf8'));
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Payload demasiado grande'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(safeParse(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

function safeParse(text) {
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('JSON inválido'), { status: 400 }); }
}

export function getQuery(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const url = new URL(req.url, 'http://localhost');
  return Object.fromEntries(url.searchParams.entries());
}

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = (req.headers['x-forwarded-proto'] || (local ? 'http' : 'https')).toString().split(',')[0].trim();
  return `${proto}://${host}`;
}

export function allowMethods(req, res, methods) {
  if (methods.includes(req.method)) return true;
  res.setHeader('Allow', methods.join(', '));
  send(res, 405, { error: 'Método no permitido' });
  return false;
}
