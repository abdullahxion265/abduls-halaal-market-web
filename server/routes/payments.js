import crypto from 'crypto';
import { Router } from 'express';
import pool from '../db.js';
import { settlePayment } from '../payments.js';
import { wrap } from '../util.js';

const r = Router();

async function settle(txRef) {
  if (!txRef) return null;
  try {
    await settlePayment(txRef);
  } catch (e) {
    console.error('settle failed:', e.message);
  }
  const [[p]] = await pool.query('SELECT order_id FROM payments WHERE tx_ref = ?', [txRef]);
  return p ? p.order_id : null;
}

// 1) After a successful payment PayChangu redirects the customer's browser here with ?tx_ref=...
//    We verify the payment with PayChangu, then send the customer back to their order page.
r.get('/paychangu/callback', wrap(async (req, res) => {
  const orderId = await settle(String(req.query.tx_ref || '').slice(0, 80));
  res.redirect(302, orderId ? `/orders/${orderId}?paid=1` : '/orders');
}));

// 2) PayChangu also sends a webhook (set its URL and secret in your PayChangu dashboard, Settings).
//    If PAYCHANGU_WEBHOOK_SECRET is set, the "Signature" header (HMAC SHA-256 of the body) must match.
//    Either way we only read the reference and ask PayChangu directly whether it was paid.
r.post('/paychangu/callback', wrap(async (req, res) => {
  const secret = process.env.PAYCHANGU_WEBHOOK_SECRET;
  if (secret) {
    const got = Buffer.from(String(req.get('Signature') || ''));
    const want = Buffer.from(crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex'));
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.status(401).json({ error: 'Invalid signature' });
  }
  await settle(String(req.body?.tx_ref || req.body?.data?.tx_ref || '').slice(0, 80));
  res.status(200).json({ ok: true });
}));

export default r;
