// POST /api/checkout
// Valida el carrito y los datos del cliente, recalcula el total en el servidor, crea el pedido
// y devuelve los parámetros firmados para abrir el Widget / Web Checkout de Wompi.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { send, readJson, siteUrl, allowMethods } from './_lib/http.js';
import { priceCart, loadCatalog } from './_lib/catalog.js';
import { wompiConfig, integritySignature, newReference } from './_lib/wompi.js';
import { saveOrder } from './_lib/orders.js';

const CO = JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'colombia.json'), 'utf8'));
const DOC_TYPES = CO.tiposDocumento.map((d) => d.id);

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : '');

function validateCustomer(c = {}, s = {}) {
  const errors = {};
  const customer = {
    fullName: clean(c.fullName, 80),
    email: clean(c.email, 120).toLowerCase(),
    phone: clean(c.phone, 20).replace(/\D/g, ''),
    legalIdType: clean(c.legalIdType, 4).toUpperCase(),
    legalId: clean(c.legalId, 20).replace(/[^0-9A-Za-z]/g, ''),
  };
  const shipping = {
    department: clean(s.department, 40),
    city: clean(s.city, 60),
    address: clean(s.address, 120),
    details: clean(s.details, 120),
    notes: clean(s.notes, 300),
  };
  if (customer.fullName.length < 5 || !/\s/.test(customer.fullName)) errors.fullName = 'Escribe tu nombre y apellido.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) errors.email = 'Correo electrónico inválido.';
  if (!/^3\d{9}$/.test(customer.phone)) errors.phone = 'Celular colombiano de 10 dígitos (empieza por 3).';
  if (!DOC_TYPES.includes(customer.legalIdType)) errors.legalIdType = 'Tipo de documento inválido.';
  if (customer.legalId.length < 5) errors.legalId = 'Número de documento inválido.';
  if (!CO.departamentos.includes(shipping.department)) errors.department = 'Elige un departamento.';
  if (shipping.city.length < 3) errors.city = 'Escribe la ciudad o municipio.';
  if (shipping.address.length < 6) errors.address = 'Escribe la dirección completa.';
  return { customer, shipping, errors };
}

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const body = await readJson(req);
    const { customer, shipping, errors } = validateCustomer(body.customer, body.shipping);
    if (Object.keys(errors).length) return send(res, 422, { error: 'Revisa los datos del formulario.', fields: errors });

    const quote = priceCart(body.items);
    const reference = newReference();
    const amountInCents = quote.total * 100;
    const wompi = wompiConfig();
    const { config } = loadCatalog();

    const order = {
      reference,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
      environment: wompi.enabled ? wompi.env : 'demo',
      items: quote.lines,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      total: quote.total,
      currency: quote.currency,
      customer,
      shippingAddress: shipping,
      history: [{ at: new Date().toISOString(), status: 'PENDING', note: 'Pedido creado' }],
    };
    const stored = await saveOrder(order);

    if (!wompi.enabled) {
      return send(res, 200, { mode: 'demo', reference, quote, stored, whatsapp: config.whatsapp });
    }

    const signature = integritySignature({ reference, amountInCents, currency: quote.currency, secret: wompi.integritySecret });
    return send(res, 200, {
      mode: wompi.env,
      reference,
      quote,
      stored,
      wompi: {
        publicKey: wompi.publicKey,
        currency: quote.currency,
        amountInCents,
        reference,
        signature: { integrity: signature },
        redirectUrl: `${siteUrl(req)}/pedido`,
        customerData: {
          email: customer.email,
          fullName: customer.fullName,
          phoneNumber: customer.phone,
          phoneNumberPrefix: '+57',
          legalId: customer.legalId,
          legalIdType: customer.legalIdType,
        },
        shippingAddress: {
          addressLine1: shipping.address,
          addressLine2: shipping.details || undefined,
          country: 'CO',
          region: shipping.department,
          city: shipping.city,
          name: customer.fullName,
          phoneNumber: customer.phone,
        },
      },
    });
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error('[checkout]', err);
    return send(res, status, { error: status >= 500 ? 'No pudimos iniciar el pago. Intenta de nuevo.' : err.message });
  }
}
