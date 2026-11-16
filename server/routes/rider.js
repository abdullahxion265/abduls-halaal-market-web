import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { signToken, requireRider } from '../auth.js';
import { normPhone } from '../phone.js';
import { haversine, validCoord } from '../geo.js';
import { settleOrder } from '../payments.js';
import { maybeComplete } from '../orderflow.js';
import { wrap, HttpError } from '../util.js';

const r = Router();
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);
const num = (v) => (v == null ? null : Number(v));
const mk = (n) => `MK ${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
});

r.post('/login', limiter, wrap(async (req, res) => {
  const phone = normPhone(req.body?.phone);
  const [[rider]] = phone ? await pool.query('SELECT id, name, password_hash, active FROM riders WHERE phone = ?', [phone]) : [[]];
  const ok = await bcrypt.compare(String(req.body?.password || ''), rider?.password_hash || DUMMY_HASH);
  if (!rider || !ok || !rider.active) throw new HttpError('Wrong phone number or password.', 401);
  res.json({ token: signToken('rider', rider.id, {}, '12h'), name: rider.name });
}));

r.use(requireRider);

r.get('/me', wrap(async (req, res) => {
  const [[rider]] = await pool.query('SELECT id, name, phone, active FROM riders WHERE id = ?', [req.auth.sub]);
  if (!rider || !rider.active) throw new HttpError('Please sign in again.', 401);
  res.json(rider);
}));

// The rider app sends its position while it has parcels, so buyers can follow it.
r.post('/location', wrap(async (req, res) => {
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (!validCoord(lat, lng)) throw new HttpError('Invalid location.');
  await pool.query('UPDATE riders SET last_lat = ?, last_lng = ?, last_seen = NOW() WHERE id = ?', [lat, lng, req.auth.sub]);
  res.json({ ok: true });
}));

// Orders waiting for a rider (nearest first) and the rider's own parcels.
r.get('/orders', wrap(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const here = validCoord(lat, lng);

  const [open] = await pool.query(
    `SELECT o.id, o.order_no, o.city, o.dest_lat, o.dest_lng, o.total, o.payment_method, o.created_at,
            (SELECT COALESCE(SUM(qty), 0) FROM order_items WHERE order_id = o.id) AS pieces
     FROM orders o WHERE o.status = 'pending' AND o.dest_lat IS NOT NULL ORDER BY o.created_at`
  );
  const nearby = open
    .map((o) => ({
      id: o.id, order_no: o.order_no, area: o.city, lat: num(o.dest_lat), lng: num(o.dest_lng), total: Number(o.total),
      payment_method: o.payment_method, pieces: Number(o.pieces), created_at: o.created_at,
      distance_m: here ? Math.round(haversine(lat, lng, Number(o.dest_lat), Number(o.dest_lng))) : null,
    }))
    .sort((a, b) => (here ? a.distance_m - b.distance_m : 0));

  const [mine] = await pool.query(
    "SELECT * FROM orders WHERE rider_id = ? AND status = 'with_rider' ORDER BY picked_up_at",
    [req.auth.sub]
  );
  const ids = mine.map((o) => o.id);
  const [items] = ids.length ? await pool.query('SELECT order_id, name, variant_label, qty FROM order_items WHERE order_id IN (?)', [ids]) : [[]];
  res.json({
    nearby,
    mine: mine.map((o) => ({
      id: o.id, order_no: o.order_no, area: o.city, lat: num(o.dest_lat), lng: num(o.dest_lng),
      customer_name: o.customer_name, phone: o.phone, address: o.address, landmark: o.landmark, notes: o.notes,
      total: Number(o.total), payment_method: o.payment_method, payment_status: o.payment_status,
      rider_confirmed_at: o.rider_confirmed_at, buyer_confirmed_at: o.buyer_confirmed_at,
      distance_m: here ? Math.round(haversine(lat, lng, Number(o.dest_lat), Number(o.dest_lng))) : null,
      items: items.filter((i) => i.order_id === o.id),
    })),
  });
}));

// Takes the parcel. The WHERE status = 'pending' makes this safe when two riders tap at once.
r.post('/orders/:id/pickup', wrap(async (req, res) => {
  const [u] = await pool.query(
    "UPDATE orders SET status = 'with_rider', rider_id = ?, picked_up_at = NOW() WHERE id = ? AND status = 'pending'",
    [req.auth.sub, req.params.id]
  );
  if (!u.affectedRows) throw new HttpError('Another rider already took this order, or it was cancelled.', 409);
  res.json({ ok: true });
}));

r.post('/orders/:id/delivered', wrap(async (req, res) => {
  const [[o]] = await pool.query('SELECT * FROM orders WHERE id = ? AND rider_id = ?', [req.params.id, req.auth.sub]);
  if (!o || o.status !== 'with_rider') throw new HttpError('This order is not in your deliveries.', 404);
  if (o.rider_confirmed_at) throw new HttpError('You already confirmed this delivery.');

  if (o.payment_method === 'online' && o.payment_status !== 'paid') {
    await settleOrder(o.id); // the buyer may have paid a moment ago
    const [[fresh]] = await pool.query('SELECT payment_status FROM orders WHERE id = ?', [o.id]);
    if (fresh.payment_status !== 'paid') {
      throw new HttpError('The buyer has not paid yet. Do not hand over the parcel until this order shows as Paid.');
    }
  }
  if (o.payment_method === 'cod') {
    if (!req.body?.cashCollected) throw new HttpError(`Confirm that you collected ${mk(o.total)} in cash.`);
    await pool.query("UPDATE orders SET payment_status = 'paid', paid_at = NOW(), payment_provider = 'cash' WHERE id = ?", [o.id]);
  }
  await pool.query('UPDATE orders SET rider_confirmed_at = NOW() WHERE id = ? AND rider_confirmed_at IS NULL', [o.id]);
  const done = await maybeComplete(o.id);
  res.json({ ok: true, completed: done });
}));

export default r;
