import { Router } from 'express';
import pool from '../db.js';
import { CITIES, deliveryFor, methodOf } from '../delivery.js';
import { wrap, HttpError } from '../util.js';
import { sendOrderEmails } from '../mailer.js';

const r = Router();
const digits = (s) => String(s || '').replace(/\D/g, '');
const samePhone = (a, b) => digits(a).length >= 9 && digits(a).slice(-9) === digits(b).slice(-9);
const makeOrderNo = () =>
  'AHM-' + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();

async function findOrder(orderNo, phone) {
  const [[o]] = await pool.query('SELECT * FROM orders WHERE order_no = ?', [orderNo]);
  if (!o || !samePhone(o.phone, phone)) return null;
  const [items] = await pool.query(
    'SELECT name, variant_label, unit_price, qty FROM order_items WHERE order_id = ?',
    [o.id]
  );
  return { ...o, items };
}

r.post('/', wrap(async (req, res) => {
  const { customer = {}, paymentMethod, items } = req.body || {};
  const name = String(customer.name || '').trim();
  const phone = digits(customer.phone);
  const city = String(customer.city || '');
  const address = String(customer.address || '').trim();

  if (name.length < 2) throw new HttpError('Enter your full name.');
  if (phone.length < 9 || phone.length > 13) throw new HttpError('Enter a valid phone number.');
  if (!CITIES.includes(city)) throw new HttpError('Choose your city or area.');
  if (address.length < 5) throw new HttpError('Enter your delivery address.');
  if (!['cod', 'mobile_money'].includes(paymentMethod)) throw new HttpError('Choose a payment method.');
  if (!Array.isArray(items) || !items.length) throw new HttpError('Your cart is empty.');

  if (paymentMethod === 'mobile_money') {
    const [[{ open }]] = await pool.query(
      "SELECT COUNT(*) AS open FROM orders WHERE RIGHT(phone, 9) = ? AND status = 'pending' AND payment_method = 'mobile_money' AND payment_status = 'unpaid'",
      [phone.slice(-9)]
    );
    if (open >= 3) {
      throw new HttpError('You already have unpaid orders waiting for payment. Please pay for them, or wait for them to expire, before placing another.');
    }
  }

  const qtyById = new Map();
  for (const it of items) {
    const id = Number(it.variantId);
    const qty = Math.floor(Number(it.qty));
    if (!id || !(qty >= 1 && qty <= 50)) throw new HttpError('Invalid cart item.');
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT v.id AS variant_id, v.label, v.price, v.stock, p.id AS product_id, p.name, p.origin
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.id IN (?) AND p.is_active = 1 FOR UPDATE`,
      [[...qtyById.keys()]]
    );
    if (rows.length !== qtyById.size) {
      throw new HttpError('An item in your cart is no longer available. Please review your cart.');
    }

    let subtotal = 0;
    for (const row of rows) {
      const qty = qtyById.get(row.variant_id);
      if (row.stock < qty) {
        throw new HttpError(row.stock > 0 ? `${row.name} (${row.label}): only ${row.stock} left.` : `${row.name} (${row.label}) is sold out.`);
      }
      subtotal += Number(row.price) * qty;
    }

    const lines = deliveryFor(rows.map((x) => x.origin), city);
    const method = methodOf(lines);
    if (paymentMethod === 'cod' && method !== 'home') {
      throw new HttpError('Cash on delivery is only available for home delivery in Blantyre. Pay by mobile money instead.');
    }

    const orderNo = makeOrderNo();
    const [ins] = await conn.query(
      `INSERT INTO orders (order_no, customer_name, phone, email, city, address, notes, subtotal,
                           delivery_method, delivery_note, payment_method)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNo, name, phone, String(customer.email || '').trim() || null, city, address,
       String(customer.notes || '').trim() || null, subtotal, method,
       lines.map((l) => l.text).join('\n'), paymentMethod]
    );
    for (const row of rows) {
      const qty = qtyById.get(row.variant_id);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, variant_id, name, variant_label, unit_price, qty) VALUES (?,?,?,?,?,?,?)',
        [ins.insertId, row.product_id, row.variant_id, row.name, row.label, row.price, qty]
      );
      await conn.query('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [qty, row.variant_id]);
    }
    await conn.commit();
    sendOrderEmails({
      id: ins.insertId, orderNo, name, phone, email: String(customer.email || '').trim(), city, address,
      notes: String(customer.notes || '').trim(), subtotal, paymentMethod,
      delivery: lines.map((l) => l.text),
      items: rows.map((x) => ({ name: x.name, label: x.label, price: Number(x.price), qty: qtyById.get(x.variant_id) })),
    }).catch((e) => console.error('Order email failed:', e.message));
    res.status(201).json({ orderNo });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

r.get('/:orderNo', wrap(async (req, res) => {
  const o = await findOrder(req.params.orderNo.toUpperCase(), req.query.phone);
  if (!o) return res.status(404).json({ error: 'No order found for that order number and phone.' });
  const { id, ...rest } = o;
  res.json(rest);
}));

r.post('/:orderNo/payment', wrap(async (req, res) => {
  const { phone, provider, reference } = req.body || {};
  const o = await findOrder(req.params.orderNo.toUpperCase(), phone);
  if (!o) return res.status(404).json({ error: 'No order found for that order number and phone.' });
  if (o.status === 'cancelled') throw new HttpError('This order was cancelled. Please place a new order.');
  if (o.payment_method !== 'mobile_money' || o.payment_status === 'paid') {
    throw new HttpError('Payment cannot be updated for this order.');
  }
  const ref = String(reference || '').trim().slice(0, 60);
  if (ref.length < 4 || !['airtel', 'mpamba'].includes(provider)) {
    throw new HttpError('Choose the network and enter the transaction reference.');
  }
  await pool.query(
    "UPDATE orders SET payment_provider = ?, payment_ref = ?, payment_status = 'pending' WHERE order_no = ?",
    [provider, ref, o.order_no]
  );
  res.json({ ok: true });
}));

export default r;
