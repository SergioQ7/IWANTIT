// Almacenamiento de pedidos en Vercel Blob (privado).
// Si no hay BLOB_READ_WRITE_TOKEN, la tienda sigue funcionando: solo no guarda los pedidos
// (los pagos igual quedan registrados en el panel de Wompi).
import { put, get, list } from '@vercel/blob';

export const storageEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const pathFor = (reference) => `orders/${reference}.json`;

async function readJsonBlob(pathname) {
  const r = await get(pathname, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  return JSON.parse(await new Response(r.stream).text());
}

export async function saveOrder(order) {
  if (!storageEnabled()) return false;
  try {
    await put(pathFor(order.reference), JSON.stringify(order, null, 2), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return true;
  } catch (err) {
    console.error('[orders] no se pudo guardar', order.reference, err?.message);
    return false;
  }
}

export async function readOrder(reference) {
  if (!storageEnabled() || !/^[A-Z0-9-]{6,40}$/i.test(reference || '')) return null;
  try { return await readJsonBlob(pathFor(reference)); } catch (err) {
    if (!/not.?found/i.test(err?.message || '')) console.error('[orders] lectura', reference, err?.message);
    return null;
  }
}

export async function updateOrder(reference, patch, historyEntry) {
  const order = await readOrder(reference);
  if (!order) return null;
  Object.assign(order, patch, { updatedAt: new Date().toISOString() });
  if (historyEntry) (order.history ||= []).push({ at: new Date().toISOString(), ...historyEntry });
  await saveOrder(order);
  return order;
}

export async function listOrders(limit = 100) {
  if (!storageEnabled()) return [];
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: 'orders/', limit: 1000, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && blobs.length < 5000);
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const slice = blobs.slice(0, limit);
  const orders = await Promise.all(slice.map((b) => readJsonBlob(b.pathname).catch(() => null)));
  return orders.filter(Boolean).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveSubscriber(email) {
  if (!storageEnabled()) return false;
  const { sha256 } = await import('./wompi.js');
  await put(`subscribers/${sha256(email)}.json`, JSON.stringify({ email, at: new Date().toISOString() }), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
  });
  return true;
}
