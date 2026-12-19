import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { signToken, requireCustomer } from '../auth.js';
import { normPhone } from '../phone.js';
import { zoneFor, validCoord } from '../geo.js';
import { HUB_CITY, DELIVERY_FEE, COD_UNLOCK_ORDERS, MAX_OPEN_ORDERS } from '../delivery.js';
import { createCheckout, paychanguReady } from '../paychangu.js';
import { settleOrder } from '../payments.js';
import { maybeComplete, restock } from '../orderflow.js';
import { sendOrderEmails } from '../mailer.js';
import { wrap, HttpError } from '../util.js';

export const authRouter = Router();
export const meRouter = Router();

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);
const num = (v) => (v == null ? null : Number(v));
const makeOrderNo = () =>
  'AHM-' + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();

async function profile(id) {
  const [[c]] = await pool.query(
    `SELECT c.*, z.city, z.area, z.active AS zone_active
     FROM customers c JOIN zones z ON z.id = c.zone_id WHERE c.id = ?`,
    [id]
  );
  if (!c) return null;
  const [[{ n }]] = await pool.query(
    "SELECT COUNT(*) AS n FROM orders WHERE customer_id = ? AND status = 'completed' AND payment_status = 'paid'",
    [id]
  );
  return {
    id: c.id, name: c.name, phone: c.phone, email: c.email,
    zone_id: c.zone_id, zone_name: `${c.area}, ${c.city}`, zone_active: !!c.zone_active,
    address: c.address, landmark: c.landmark,
    default_lat: num(c.default_lat), default_lng: num(c.default_lng),
    paid_orders: n, cod_unlock_at: COD_UNLOCK_ORDERS, cod_unlocked: n >= COD_UNLOCK_ORDERS,
  };
}

// ---------------- public: register / login ----------------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
});

authRouter.post('/register', authLimiter, wrap(async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 120);
  const phone = normPhone(b.phone);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 150);
  const password = String(b.password || '');
  const address = String(b.address || '').trim().slice(0, 300);
  const landmark = String(b.landmark || '').trim().slice(0, 150);

  if (name.length < 2) throw new HttpError('Enter your full name.');
  if (!phone) throw new HttpError('Enter a valid Malawi phone number, like 0999123456.');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError('That email address does not look right.');
  if (password.length < 8) throw new HttpError('Choose a password of at least 8 characters.');
  if (address.length < 5) throw new HttpError('Enter your address: the street, house or place where we deliver.');
  const [[z]] = await pool.query('SELECT id, active FROM zones WHERE id = ?', [Number(b.zone_id)]);
  if (!z || !z.active) throw new HttpError('We do not deliver to that area yet. Join the waitlist and we will tell you when we do.');

  const hash = await bcrypt.hash(password, 12);
  let id;
  try {
    const [ins] = await pool.query(
      'INSERT INTO customers (name, phone, email, password_hash, zone_id, address, landmark) VALUES (?,?,?,?,?,?,?)',
      [name, phone, email || null, hash, z.id, address, landmark || null]
    );
    id = ins.insertId;
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError('An account with that phone number already exists. Sign in instead.', 409);
    throw e;
  }
  res.status(201).json({ token: signToken('customer', id, {}, '30d'), profile: await profile(id) });
}));

authRouter.post('/login', authLimiter, wrap(async (req, res) => {
  const phone = normPhone(req.body?.phone);
  const password = String(req.body?.password || '');
  const [[c]] = phone ? await pool.query('SELECT id, password_hash FROM customers WHERE phone = ?', [phone]) : [[]];
  const ok = await bcrypt.compare(password, c?.password_hash || DUMMY_HASH);
  if (!c || !ok) throw new HttpError('Wrong phone number or password.', 401);
  res.json({ token: signToken('customer', c.id, {}, '30d'), profile: await profile(c.id) });
}));

// ---------------- signed-in customer ----------------
meRouter.use(requireCustomer);

meRouter.get('/', wrap(async (req, res) => {
  const p = await profile(req.auth.sub);
  if (!p) throw new HttpError('Please sign in again.', 401);
  res.json(p);
}));

meRouter.put('/', wrap(async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 150);
  const address = String(b.address || '').trim().slice(0, 300);
  const landmark = String(b.landmark || '').trim().slice(0, 150);
  if (name.length < 2) throw new HttpError('Enter your full name.');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError('That email address does not look right.');
  if (address.length < 5) throw new HttpError('Enter your address.');
  let lat = null, lng = null;
  if (b.default_lat != null && b.default_lat !== '') {
    lat = Number(b.default_lat);
    lng = Number(b.default_lng);
    if (!validCoord(lat, lng)) throw new HttpError('That pin is not inside Malawi.');
  }
  await pool.query(
    'UPDATE customers SET name = ?, email = ?, address = ?, landmark = ?, default_lat = ?, default_lng = ? WHERE id = ?',
    [name, email || null, address, landmark || null, lat, lng, req.auth.sub]
  );
  res.json(await profile(req.auth.sub));
}));

meRouter.put('/password', wrap(async (req, res) => {
  const { current, next } = req.body || {};
  const [[c]] = await pool.query('SELECT password_hash FROM customers WHERE id = ?', [req.auth.sub]);
  if (!c || !(await bcrypt.compare(String(current || ''), c.password_hash))) throw new HttpError('Your current password is not right.');
  if (String(next || '').length < 8) throw new HttpError('Choose a new password of at least 8 characters.');
  await pool.query('UPDATE customers SET password_hash = ? WHERE id = ?', [await bcrypt.hash(String(next), 12), req.auth.sub]);
  res.json({ ok: true });
}));

// ---- wishlist saved to the account ----
meRouter.get('/wishlist', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT product_id FROM customer_wishlist WHERE customer_id = ?', [req.auth.sub]);
  res.json(rows.map((r) => r.product_id));
}));
meRouter.post('/wishlist/merge', wrap(async (req, res) => {
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map(Number).filter(Boolean).slice(0, 200);
  if (ids.length) {
    await pool.query('INSERT IGNORE INTO customer_wishlist (customer_id, product_id) SELECT ?, id FROM products WHERE id IN (?)', [req.auth.sub, ids]);
  }
  const [rows] = await pool.query('SELECT product_id FROM customer_wishlist WHERE customer_id = ?', [req.auth.sub]);
  res.json(rows.map((r) => r.product_id));
}));
meRouter.put('/wishlist/:productId', wrap(async (req, res) => {
  await pool.query('INSERT IGNORE INTO customer_wishlist (customer_id, product_id) SELECT ?, id FROM products WHERE id = ?', [req.auth.sub, req.params.productId]);
  res.json({ ok: true });
}));
meRouter.delete('/wishlist/:productId', wrap(async (req, res) => {
  await pool.query('DELETE FROM customer_wishlist WHERE customer_id = ? AND product_id = ?', [req.auth.sub, req.params.productId]);
  res.json({ ok: true });
}));

// ---- orders ----
meRouter.post('/orders', wrap(async (req, res) => {
  const cid = req.auth.sub;
  const b = req.body || {};
  const me = await profile(cid);
  if (!me) throw new HttpError('Please sign in again.', 401);

  const lat = Number(b.lat);
  const lng = Number(b.lng);
  if (!validCoord(lat, lng)) throw new HttpError('Place the pin on your delivery location on the map.');
  const [zones] = await pool.query('SELECT * FROM zones WHERE active = 1');
  const zone = zoneFor(lat, lng, zones);
  if (!zone) throw new HttpError('That pin is outside the areas we deliver to. Move the pin, or book on WhatsApp.');

  const address = String(b.address || '').trim().slice(0, 300);
  if (address.length < 5) throw new HttpError('Enter your delivery address.');
  const landmark = String(b.landmark || '').trim().slice(0, 150);
  const notes = String(b.notes || '').trim().slice(0, 500);

  const payment = b.paymentMethod === 'cod' ? 'cod' : 'online';
  if (payment === 'cod' && !me.cod_unlocked) {
    throw new HttpError(`Cash on delivery unlocks after ${COD_UNLOCK_ORDERS} completed, paid orders. You have ${me.paid_orders}. Choose online payment for now.`);
  }
  const [[{ open }]] = await pool.query("SELECT COUNT(*) AS open FROM orders WHERE customer_id = ? AND status IN ('pending','with_rider')", [cid]);
  if (open >= MAX_OPEN_ORDERS) throw new HttpError(`You already have ${open} orders on the way. Please wait for one to be delivered before ordering again.`);

  const qtyById = new Map();
  for (const it of Array.isArray(b.items) ? b.items : []) {
    const id = Number(it.variantId);
    const qty = Math.floor(Number(it.qty));
    if (!id || !(qty >= 1 && qty <= 50)) throw new HttpError('Invalid cart item.');
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }
  if (!qtyById.size) throw new HttpError('Your cart is empty.');

  const conn = await pool.getConnection();
  let orderId, orderNo, total, rows;
  try {
    await conn.beginTransaction();
    [rows] = await conn.query(
      `SELECT v.id AS variant_id, v.label, v.price, v.stock, p.id AS product_id, p.name, p.origin
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.id IN (?) AND p.is_active = 1 FOR UPDATE`,
      [[...qtyById.keys()]]
    );
    if (rows.length !== qtyById.size) throw new HttpError('An item in your cart is no longer available. Please review your cart.');

    let subtotal = 0;
    for (const row of rows) {
      const qty = qtyById.get(row.variant_id);
      if (row.origin !== HUB_CITY) throw new HttpError(`${row.name} is stocked outside ${HUB_CITY}, so it cannot be delivered yet. Book it on WhatsApp instead.`);
      if (row.stock < qty) throw new HttpError(row.stock > 0 ? `${row.name} (${row.label}): only ${row.stock} left.` : `${row.name} (${row.label}) is sold out.`);
      subtotal += Number(row.price) * qty;
    }
    total = subtotal + DELIVERY_FEE;
    orderNo = makeOrderNo();
    const area = `${zone.area}, ${zone.city}`;
    const [ins] = await conn.query(
      `INSERT INTO orders (order_no, customer_id, zone_id, customer_name, phone, email, city, address, landmark, notes,
                           dest_lat, dest_lng, subtotal, delivery_fee, total, delivery_method, delivery_note, payment_method)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNo, cid, zone.id, me.name, me.phone, me.email, area, address, landmark || null, notes || null,
       lat, lng, subtotal, DELIVERY_FEE, total, 'rider', `Rider delivery in ${area}.`, payment]
    );
    orderId = ins.insertId;
    for (const row of rows) {
      const qty = qtyById.get(row.variant_id);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, variant_id, name, variant_label, unit_price, qty) VALUES (?,?,?,?,?,?,?)',
        [orderId, row.product_id, row.variant_id, row.name, row.label, row.price, qty]
      );
      await conn.query('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [qty, row.variant_id]);
    }
    if (b.saveLocation) {
      await conn.query('UPDATE customers SET address = ?, landmark = ?, default_lat = ?, default_lng = ? WHERE id = ?', [address, landmark || null, lat, lng, cid]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  sendOrderEmails({
    id: orderId, orderNo, name: me.name, phone: me.phone, email: me.email || '', area: `${zone.area}, ${zone.city}`,
    address, landmark, notes, total, paymentMethod: payment, lat, lng,
    items: rows.map((x) => ({ name: x.name, label: x.label, price: Number(x.price), qty: qtyById.get(x.variant_id) })),
  }).catch((e) => console.error('Order email failed:', e.message));
  res.status(201).json({ id: orderId, orderNo });
}));

const SUMMARY = `id, order_no, status, payment_method, payment_status, total, city, created_at,
  rider_confirmed_at, buyer_confirmed_at`;

meRouter.get('/orders', wrap(async (req, res) => {
  const [rows] = await pool.query(`SELECT ${SUMMARY} FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 100`, [req.auth.sub]);
  const ids = rows.map((r) => r.id);
  const [items] = ids.length
    ? await pool.query('SELECT order_id, name, variant_label, qty FROM order_items WHERE order_id IN (?)', [ids])
    : [[]];
  res.json(rows.map((r) => ({ ...r, total: Number(r.total), items: items.filter((i) => i.order_id === r.id) })));
}));

async function own(req) {
  const [[o]] = await pool.query('SELECT * FROM orders WHERE id = ? AND customer_id = ?', [req.params.id, req.auth.sub]);
  if (!o) throw new HttpError('Order not found.', 404);
  return o;
}

meRouter.get('/orders/:id', wrap(async (req, res) => {
  const o = await own(req);
  const [items] = await pool.query('SELECT name, variant_label, unit_price, qty FROM order_items WHERE order_id = ?', [o.id]);
  let rider = null;
  if (o.status === 'with_rider' && o.rider_id) {
    const [[r]] = await pool.query('SELECT name, phone, last_lat, last_lng, last_seen FROM riders WHERE id = ?', [o.rider_id]);
    if (r) rider = { name: r.name, phone: r.phone, lat: num(r.last_lat), lng: num(r.last_lng), last_seen: r.last_seen };
  }
  res.json({
    id: o.id, order_no: o.order_no, status: o.status, payment_method: o.payment_method, payment_status: o.payment_status,
    subtotal: Number(o.subtotal), delivery_fee: Number(o.delivery_fee), total: Number(o.total),
    city: o.city, address: o.address, landmark: o.landmark, notes: o.notes, dest_lat: num(o.dest_lat), dest_lng: num(o.dest_lng),
    created_at: o.created_at, picked_up_at: o.picked_up_at, rider_confirmed_at: o.rider_confirmed_at,
    buyer_confirmed_at: o.buyer_confirmed_at, completed_at: o.completed_at, cancel_note: o.cancel_note, items, rider,
  });
}));

meRouter.post('/orders/:id/cancel', wrap(async (req, res) => {
  const o = await own(req);
  if (o.status !== 'pending') throw new HttpError('A rider has already picked this order up, so it can no longer be cancelled here. Contact us on WhatsApp.');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [u] = await conn.query("UPDATE orders SET status = 'cancelled', cancel_note = 'Cancelled by customer' WHERE id = ? AND status = 'pending'", [o.id]);
    if (u.affectedRows) await restock(conn, o.id);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  res.json({ ok: true });
}));

// Starts a PayChangu checkout. Only possible once a rider has picked the parcel up: "pay first, delivery second".
meRouter.post('/orders/:id/pay', wrap(async (req, res) => {
  const o = await own(req);
  if (o.payment_method !== 'online') throw new HttpError('This order is paid in cash on delivery.');
  if (o.payment_status === 'paid') throw new HttpError('This order is already paid.');
  if (o.status === 'pending') throw new HttpError('You can pay as soon as a rider picks up your order.');
  if (o.status !== 'with_rider') throw new HttpError('This order can no longer be paid.');
  if (!paychanguReady()) throw new HttpError('Online payment is not switched on yet. Please contact us on WhatsApp.', 503);

  if (await settleOrder(o.id)) return res.json({ paid: true });

  const [[c]] = await pool.query('SELECT name, email FROM customers WHERE id = ?', [req.auth.sub]);
  const [first, ...rest] = String(c.name).split(/\s+/);
  const base = (process.env.PUBLIC_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const txRef = `AHM-${o.order_no.replace(/[^A-Za-z0-9]/g, '')}-${Date.now().toString(36)}`;
  const url = await createCheckout({
    amount: Number(o.total),
    email: c.email || process.env.PAYCHANGU_FALLBACK_EMAIL || process.env.ORDER_NOTIFY_EMAIL || 'orders@halaalmarket.mw',
    firstName: first, lastName: rest.join(' '),
    txRef, orderNo: o.order_no, description: `Order ${o.order_no}`,
    // PayChangu sends the customer's browser to callbackUrl after a successful payment, and to returnUrl when they cancel or fail.
    callbackUrl: `${base}/api/payments/paychangu/callback`,
    returnUrl: `${base}/orders/${o.id}?pay=failed`,
  });
  await pool.query('INSERT INTO payments (order_id, tx_ref, amount, checkout_url) VALUES (?,?,?,?)', [o.id, txRef, o.total, url]);
  await pool.query("UPDATE orders SET payment_status = 'pending' WHERE id = ? AND payment_status = 'unpaid'", [o.id]);
  res.json({ checkout_url: url });
}));

meRouter.post('/orders/:id/pay/verify', wrap(async (req, res) => {
  const o = await own(req);
  res.json({ paid: o.payment_status === 'paid' || (await settleOrder(o.id)) });
}));

meRouter.post('/orders/:id/received', wrap(async (req, res) => {
  const o = await own(req);
  if (o.status !== 'with_rider') throw new HttpError('This order is not out for delivery.');
  if (o.buyer_confirmed_at) throw new HttpError('You already confirmed this delivery.');
  if (o.payment_method === 'online' && o.payment_status !== 'paid') throw new HttpError('Please pay for this order first.');
  await pool.query('UPDATE orders SET buyer_confirmed_at = NOW() WHERE id = ? AND buyer_confirmed_at IS NULL', [o.id]);
  const done = await maybeComplete(o.id);
  res.json({ ok: true, completed: done });
}));

// Current price and stock for the lines of a past order, ready to drop into the cart.
meRouter.post('/orders/:id/reorder', wrap(async (req, res) => {
  const o = await own(req);
  const [rows] = await pool.query(
    `SELECT oi.qty, v.id AS variant_id, v.price, v.stock, v.label, p.id AS product_id, p.slug, p.name, p.image_url, p.origin, p.note
     FROM order_items oi JOIN product_variants v ON v.id = oi.variant_id JOIN products p ON p.id = v.product_id
     WHERE oi.order_id = ? AND p.is_active = 1 AND v.stock > 0`,
    [o.id]
  );
  res.json(rows.map((r) => ({
    variantId: r.variant_id, productId: r.product_id, slug: r.slug, name: r.name, label: r.label, price: Number(r.price),
    image: r.image_url, origin: r.origin, note: r.note, stock: r.stock, qty: Math.min(r.qty, r.stock),
  })));
}));
