// POST /api/webhook  — URL de eventos de Wompi (configúrala en comercios.wompi.co → Desarrolladores).
// Verifica el checksum y actualiza el estado del pedido.
import { send, readJson, allowMethods } from './_lib/http.js';
import { verifyEvent, wompiConfig } from './_lib/wompi.js';
import { readOrder, updateOrder } from './_lib/orders.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  const { eventsSecret } = wompiConfig();
  if (!eventsSecret) return send(res, 503, { error: 'Falta WOMPI_EVENTS_SECRET' });

  let event;
  try { event = await readJson(req); } catch { return send(res, 400, { error: 'JSON inválido' }); }

  const header = req.headers['x-event-checksum'];
  if (!verifyEvent(event, eventsSecret, header)) {
    console.warn('[webhook] checksum inválido');
    return send(res, 401, { error: 'Firma inválida' });
  }

  if (event.event === 'transaction.updated') {
    const tx = event.data?.transaction || {};
    const order = await readOrder(tx.reference);
    if (!order) {
      console.warn('[webhook] pedido no encontrado', tx.reference, tx.status);
    } else if (Number(order.total) * 100 !== Number(tx.amount_in_cents)) {
      console.error('[webhook] monto no coincide', tx.reference, order.total, tx.amount_in_cents);
      await updateOrder(tx.reference, { status: 'REVIEW' }, { status: 'REVIEW', note: `Monto recibido ${tx.amount_in_cents} no coincide` });
    } else {
      await updateOrder(tx.reference, {
        status: tx.status,
        transactionId: tx.id,
        paymentMethodType: tx.payment_method_type,
        finalizedAt: tx.finalized_at || null,
      }, { status: tx.status, note: `Evento ${event.event} (${event.environment})` });
    }
    console.log('[webhook]', tx.reference, tx.status, tx.payment_method_type);
  }
  // Wompi reintenta si no recibe 200.
  return send(res, 200, { ok: true });
}
