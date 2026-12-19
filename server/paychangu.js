import { HttpError } from './util.js';

// All PayChangu calls live in this file, written against https://developer.paychangu.com/docs
// (Standard Checkout: POST /payment; Transaction verification: GET /verify-payment/{tx_ref}).
const BASE = (process.env.PAYCHANGU_BASE_URL || 'https://api.paychangu.com').replace(/\/$/, '');

export const paychanguReady = () => !!process.env.PAYCHANGU_SECRET_KEY;

async function call(method, path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(BASE + path, {
      method,
      signal: ctrl.signal,
      headers: {
        Authorization: `Bearer ${process.env.PAYCHANGU_SECRET_KEY}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export async function createCheckout({ amount, email, firstName, lastName, txRef, callbackUrl, returnUrl, orderNo, description }) {
  const r = await call('POST', '/payment', {
    amount: String(Math.round(amount)),
    currency: 'MWK',
    email,
    first_name: firstName,
    last_name: lastName || '-',
    callback_url: callbackUrl,
    return_url: returnUrl,
    tx_ref: txRef,
    customization: { title: "Abdul's Halaal Market", description },
    meta: { order_no: orderNo },
  });
  const url = r.data?.data?.checkout_url || r.data?.checkout_url;
  if (!r.ok || !url) {
    console.error('PayChangu create failed:', r.status, JSON.stringify(r.data).slice(0, 400));
    throw new HttpError('We could not start the payment. Please try again in a moment.', 502);
  }
  return url;
}

// The answer to "was this paid?" always comes from this call, never from what a browser or webhook claims.
export async function verify(txRef) {
  const r = await call('GET', `/verify-payment/${encodeURIComponent(txRef)}`);
  const d = r.data?.data || {};
  const state = String(d.status || '').toLowerCase();
  return {
    success: r.ok && String(r.data?.status).toLowerCase() === 'success' && state === 'success',
    failed: ['failed', 'cancelled', 'canceled'].includes(state),
    txRef: d.tx_ref,
    amount: Number(d.amount),
    currency: d.currency,
  };
}
