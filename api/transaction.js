// GET /api/transaction?id=<id de transacción de Wompi>
// Consulta el estado del pago en Wompi desde el servidor (la llave privada nunca llega al navegador).
import { send, getQuery, allowMethods } from './_lib/http.js';
import { fetchTransaction, wompiConfig } from './_lib/wompi.js';
import { readOrder, updateOrder } from './_lib/orders.js';

const FINAL = ['APPROVED', 'DECLINED', 'VOIDED', 'ERROR'];

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;
  const { id } = getQuery(req);
  if (!id || !/^[\w-]{5,64}$/.test(id)) return send(res, 400, { error: 'Identificador de transacción inválido.' });
  if (!wompiConfig().privateKey) return send(res, 503, { error: 'La pasarela no está configurada todavía.' });

  try {
    const tx = await fetchTransaction(id);
    if (!tx) return send(res, 404, { error: 'No encontramos esta transacción.' });

    let order = await readOrder(tx.reference);
    // Respaldo por si el webhook todavía no llegó: sincroniza el estado final con el pedido guardado.
    if (order && FINAL.includes(tx.status) && order.status !== tx.status && Number(order.total) * 100 === Number(tx.amount_in_cents)) {
      order = await updateOrder(tx.reference, {
        status: tx.status,
        transactionId: tx.id,
        paymentMethodType: tx.payment_method_type,
        finalizedAt: tx.finalized_at || null,
      }, { status: tx.status, note: 'Sincronizado al consultar la transacción' }) || order;
    }

    return send(res, 200, {
      id: tx.id,
      status: tx.status,
      statusMessage: tx.status_message || null,
      reference: tx.reference,
      amountInCents: tx.amount_in_cents,
      currency: tx.currency,
      paymentMethodType: tx.payment_method_type,
      createdAt: tx.created_at,
      finalizedAt: tx.finalized_at || null,
      order: order ? {
        items: order.items,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
      } : null, // sin datos personales: el id de transacción no es un secreto
    });
  } catch (err) {
    console.error('[transaction]', err?.message);
    return send(res, err.status || 500, { error: 'No pudimos consultar el pago. Intenta de nuevo en unos segundos.' });
  }
}
