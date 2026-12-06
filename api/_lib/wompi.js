// Integración con Wompi (Bancolombia). Documentación: https://docs.wompi.co
import crypto from 'node:crypto';

export function wompiConfig() {
  const publicKey = (process.env.WOMPI_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.WOMPI_PRIVATE_KEY || '').trim();
  const integritySecret = (process.env.WOMPI_INTEGRITY_SECRET || '').trim();
  const eventsSecret = (process.env.WOMPI_EVENTS_SECRET || '').trim();
  const production = publicKey.startsWith('pub_prod_');
  return {
    publicKey,
    privateKey,
    integritySecret,
    eventsSecret,
    env: production ? 'production' : 'sandbox',
    apiBase: production ? 'https://production.wompi.co/v1' : 'https://sandbox.wompi.co/v1',
    // Para cobrar solo se necesita la llave pública + el secreto de integridad.
    enabled: Boolean(publicKey && integritySecret),
  };
}

export const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex');

/** Firma de integridad: SHA256("<Referencia><MontoEnCentavos><Moneda>[<FechaExpiracion>]<SecretoIntegridad>") */
export function integritySignature({ reference, amountInCents, currency = 'COP', expirationTime, secret }) {
  return sha256(`${reference}${amountInCents}${currency}${expirationTime || ''}${secret}`);
}

/** Referencia única de pago, p. ej. IWI-261206-K3F9QZ */
export function newReference() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(5).toString('base64url').replace(/[-_]/g, '').toUpperCase().slice(0, 6).padEnd(6, 'X');
  return `IWI-${ymd}-${rand}`;
}

function pick(obj, dottedPath) {
  return dottedPath.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Verifica el checksum de un evento de Wompi:
 * SHA256( valores de signature.properties (en orden, tomados de event.data) + timestamp + secreto de eventos )
 */
export function verifyEvent(event, secret, headerChecksum) {
  if (!event || !secret) return false;
  const props = event?.signature?.properties;
  const received = (headerChecksum || event?.signature?.checksum || '').toString().trim();
  if (!Array.isArray(props) || !received || event.timestamp == null) return false;
  const values = props.map((p) => {
    const v = pick(event.data, p);
    return v == null ? '' : String(v);
  });
  const expected = sha256(values.join('') + String(event.timestamp) + secret);
  const a = Buffer.from(expected.toLowerCase());
  const b = Buffer.from(received.toLowerCase());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Consulta una transacción (requiere llave privada, solo desde el servidor). */
export async function fetchTransaction(id) {
  const cfg = wompiConfig();
  if (!cfg.privateKey) throw Object.assign(new Error('Falta WOMPI_PRIVATE_KEY'), { status: 503 });
  const r = await fetch(`${cfg.apiBase}/transactions/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${cfg.privateKey}` },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error(`Wompi respondió ${r.status}`), { status: 502 });
  const json = await r.json();
  return json?.data || null;
}
