// GET /api/status  — Indica al navegador en qué modo están los pagos (demo, sandbox o production).
// No expone ninguna llave.
import { send, allowMethods } from './_lib/http.js';
import { wompiConfig } from './_lib/wompi.js';

export default function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;
  const w = wompiConfig();
  return send(res, 200, { payments: w.enabled ? w.env : 'demo' });
}
