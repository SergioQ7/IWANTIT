// POST /api/subscribe  { email }  — Lista de correos para lanzamientos y ofertas.
import { send, readJson, allowMethods } from './_lib/http.js';
import { saveSubscriber, storageEnabled } from './_lib/orders.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const { email } = await readJson(req, 4096);
    const e = String(email || '').trim().toLowerCase().slice(0, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return send(res, 422, { error: 'Correo electrónico inválido.' });
    if (!storageEnabled()) return send(res, 503, { error: 'La suscripción aún no está activa.' });
    await saveSubscriber(e);
    return send(res, 200, { ok: true });
  } catch (err) {
    console.error('[subscribe]', err?.message);
    return send(res, err.status || 500, { error: 'No pudimos registrar tu correo.' });
  }
}
