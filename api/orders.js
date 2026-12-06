// GET /api/orders  — Lista de pedidos para el panel /admin. Requiere el header x-admin-key = ADMIN_KEY.
import crypto from 'node:crypto';
import { send, allowMethods } from './_lib/http.js';
import { listOrders, storageEnabled } from './_lib/orders.js';
import { wompiConfig } from './_lib/wompi.js';

function authorized(req) {
  const expected = process.env.ADMIN_KEY || '';
  const given = (req.headers['x-admin-key'] || '').toString();
  if (expected.length < 12 || !given) return false;
  const a = crypto.createHash('sha256').update(expected).digest();
  const b = crypto.createHash('sha256').update(given).digest();
  return crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;
  if (!process.env.ADMIN_KEY || process.env.ADMIN_KEY.length < 12) return send(res, 503, { error: 'Configura ADMIN_KEY (mínimo 12 caracteres) en Vercel.' });
  if (!authorized(req)) return send(res, 401, { error: 'Clave incorrecta.' });
  const w = wompiConfig();
  try {
    const orders = await listOrders(200);
    return send(res, 200, { storage: storageEnabled(), payments: w.enabled ? w.env : 'demo', webhook: Boolean(w.eventsSecret), orders });
  } catch (err) {
    console.error('[orders]', err?.message);
    return send(res, 500, { error: 'No se pudieron leer los pedidos.' });
  }
}
