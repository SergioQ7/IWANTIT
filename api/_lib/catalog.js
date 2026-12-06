// Catálogo y cálculo de precios del lado del servidor.
// El servidor NUNCA confía en los precios que envía el navegador: todo se recalcula aquí.
import { readFileSync } from 'node:fs';
import path from 'node:path';

let cache;
export function loadCatalog() {
  if (cache) return cache;
  const file = path.join(process.cwd(), 'data', 'products.json');
  cache = JSON.parse(readFileSync(file, 'utf8'));
  return cache;
}

export class CartError extends Error {
  constructor(message) { super(message); this.status = 400; }
}

/**
 * Valida los ítems del carrito y calcula los totales en pesos (COP, enteros).
 * items: [{ id, variant?, size?, color?, qty }]
 */
export function priceCart(items) {
  const { products, config } = loadCatalog();
  if (!Array.isArray(items) || items.length === 0) throw new CartError('El carrito está vacío.');
  if (items.length > 30) throw new CartError('Demasiados productos en el carrito.');

  const lines = items.map((raw) => {
    const product = products.find((p) => p.id === raw?.id);
    if (!product) throw new CartError('Uno de los productos ya no está disponible.');
    const qty = Number.parseInt(raw.qty, 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > (config.maxQtyPerItem || 10)) throw new CartError(`Cantidad inválida para ${product.name}.`);

    let unitPrice = product.price;
    let variantLabel = null;
    if (product.variants?.length) {
      const v = product.variants.find((x) => x.id === raw.variant);
      if (!v) throw new CartError(`Elige una presentación válida para ${product.name}.`);
      unitPrice = v.price;
      variantLabel = v.label;
    }
    let size = null;
    if (product.sizes?.length) {
      if (!product.sizes.includes(raw.size)) throw new CartError(`Elige una talla válida para ${product.name}.`);
      size = raw.size;
    }
    let color = null;
    if (product.colors?.length) {
      const c = product.colors.find((x) => x.name === raw.color);
      if (!c) throw new CartError(`Elige un color válido para ${product.name}.`);
      color = c.name;
    }
    if (!Number.isInteger(unitPrice) || unitPrice <= 0) throw new CartError('Precio inválido en el catálogo.');
    return {
      id: product.id,
      name: product.name,
      variant: variantLabel,
      size,
      color,
      qty,
      unitPrice,
      lineTotal: unitPrice * qty,
    };
  });

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const ship = config.shipping || {};
  const shipping = subtotal >= (ship.freeShippingFrom ?? Infinity) ? 0 : (ship.flatRate || 0);
  return { lines, subtotal, shipping, total: subtotal + shipping, currency: config.currency || 'COP' };
}
