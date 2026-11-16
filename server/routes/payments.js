import { Router } from 'express';
import { settlePayment } from '../payments.js';
import { wrap } from '../util.js';

const r = Router();

// PayChangu calls this after a payment. We do not trust the request: we only read the transaction reference
// from it, then ask PayChangu directly whether that transaction was paid.
r.all('/paychangu/callback', wrap(async (req, res) => {
  const txRef = String(req.query.tx_ref || req.body?.tx_ref || req.body?.data?.tx_ref || '').slice(0, 80);
  if (txRef) {
    try {
      await settlePayment(txRef);
    } catch (e) {
      console.error('callback settle failed:', e.message);
    }
  }
  res.status(200).json({ ok: true });
}));

export default r;
