// Pruebas de la lógica de pagos (sin red): firma de integridad, checksum de eventos y cálculo del carrito.
// Uso: node tools/test-api.mjs
import assert from 'node:assert/strict';
import { integritySignature, verifyEvent, sha256, newReference } from '../api/_lib/wompi.js';
import { priceCart } from '../api/_lib/catalog.js';

// 1) Ejemplo oficial de la documentación de Wompi (firma de integridad)
assert.equal(
  integritySignature({ reference: 'sk8-438k4-xmxm392-sn2m', amountInCents: 2490000, currency: 'COP', secret: 'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6' }),
  '37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5',
);

// 2) Ejemplo de eventos de la documentación. Nota: el checksum impreso en la documentación de Wompi es
//    ilustrativo y NO corresponde al SHA256 de su propia cadena de ejemplo; por eso validamos contra la
//    cadena concatenada documentada: "<id><status><amount><timestamp><secreto>".
const docString = '1234-1610641025-49201APPROVED44900001530291411prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z';
const event = {
  event: 'transaction.updated',
  data: { transaction: { id: '1234-1610641025-49201', status: 'APPROVED', amount_in_cents: 4490000 } },
  signature: { properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'], checksum: sha256(docString).toUpperCase() },
  timestamp: 1530291411,
};
assert.equal(verifyEvent(event, 'prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z'), true);
assert.equal(verifyEvent(event, 'prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z', sha256(docString)), true); // header en minúsculas
assert.equal(verifyEvent(event, 'otro_secreto'), false);
assert.equal(verifyEvent({ ...event, data: { transaction: { ...event.data.transaction, amount_in_cents: 1 } } }, 'prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z'), false);

// 3) Carrito: precios del servidor, envío gratis y validaciones
const q = priceCart([{ id: 'noir-intense', variant: '100ml', qty: 1 }]);
assert.equal(q.subtotal, 259000); assert.equal(q.shipping, 0); assert.equal(q.total, 259000);
const q2 = priceCart([{ id: 'camiseta-essential-negra', size: 'M', qty: 2 }]);
assert.equal(q2.subtotal, 158000); assert.equal(q2.shipping, 15000); assert.equal(q2.total, 173000);
assert.throws(() => priceCart([{ id: 'noir-intense', variant: 'gigante', qty: 1 }]), /presentación/);
assert.throws(() => priceCart([{ id: 'polo-pique', size: 'M', qty: 1 }]), /color/);
assert.throws(() => priceCart([{ id: 'no-existe', qty: 1 }]), /disponible/);
assert.throws(() => priceCart([{ id: 'camiseta-rosa', size: 'M', qty: 99 }]), /Cantidad/);
assert.throws(() => priceCart([]), /vacío/);
assert.match(newReference(), /^IWI-\d{6}-[A-Z0-9]{6}$/);
assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

console.log('✔ Todas las pruebas de pagos pasaron');
