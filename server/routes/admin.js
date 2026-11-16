import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { signToken, requireAdmin } from '../auth.js';
import { uploadMw, saveImage, removeImage } from '../upload.js';
import { wrap, HttpError } from '../util.js';
import { CITIES } from '../delivery.js';
import { normPhone } from '../phone.js';
import { validCoord } from '../geo.js';
import { restock } from '../orderflow.js';
import { sendWaitlistNotice } from '../mailer.js';

const r = Router();
const STATUSES = ['pending', 'with_rider', 'completed', 'cancelled'];
const PAYMENTS = ['unpaid', 'pending', 'paid'];
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const slugify = (s) =>
  String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

async function uniqueSlug(table, base, exceptId = 0) {
  let slug = base;
  let n = 2;
  // table is always an internal constant, never user input
  while ((await pool.query(`SELECT id FROM ${table} WHERE slug = ? AND id <> ?`, [slug, exceptId]))[0].length) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// ---------- auth ----------
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' },
});

r.post('/login', loginLimiter, wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const [[a]] = await pool.query('SELECT id, email, password_hash FROM admins WHERE email = ?', [email]);
  const ok = await bcrypt.compare(password, a?.password_hash || DUMMY_HASH);
  if (!a || !ok) throw new HttpError('Wrong email or password.', 401);
  res.json({ token: signToken('admin', a.id, { email: a.email }), email: a.email });
}));

r.use(requireAdmin);

// ---------- orders ----------
r.get('/orders', wrap(async (req, res) => {
  const { status, payment, q } = req.query;
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const where = [];
  const params = [];
  if (STATUSES.includes(status)) { where.push('o.status = ?'); params.push(status); }
  if (PAYMENTS.includes(payment)) { where.push('o.payment_status = ?'); params.push(payment); }
  if (q) {
    where.push('(o.order_no LIKE ? OR o.phone LIKE ? OR o.customer_name LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${clause}`, params);
  const [items] = await pool.query(
    `SELECT o.id, o.order_no, o.customer_name, o.phone, o.city, o.total, o.payment_method, o.payment_status, o.status,
            o.created_at, r.name AS rider
     FROM orders o LEFT JOIN riders r ON r.id = o.rider_id ${clause} ORDER BY o.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[c]] = await pool.query("SELECT SUM(status = 'pending') AS waiting, SUM(status = 'with_rider') AS onroad FROM orders");
  res.json({ items, total, counts: { waiting: Number(c.waiting) || 0, onroad: Number(c.onroad) || 0 } });
}));

r.get('/orders/:id', wrap(async (req, res) => {
  const [[o]] = await pool.query(
    'SELECT o.*, r.name AS rider_name, r.phone AS rider_phone FROM orders o LEFT JOIN riders r ON r.id = o.rider_id WHERE o.id = ?',
    [req.params.id]
  );
  if (!o) throw new HttpError('Order not found.', 404);
  const [items] = await pool.query('SELECT name, variant_label, unit_price, qty FROM order_items WHERE order_id = ?', [o.id]);
  const [payments] = await pool.query('SELECT tx_ref, amount, status, created_at, verified_at FROM payments WHERE order_id = ? ORDER BY id DESC', [o.id]);
  res.json({ ...o, items, payments });
}));

// Admin can release an order back to the queue, mark it completed, cancel it (stock returns), or fix a payment status.
// Riders take orders (with_rider) from the rider app.
r.patch('/orders/:id', wrap(async (req, res) => {
  const { status, payment_status } = req.body || {};
  await tx(async (conn) => {
    const [[o]] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!o) throw new HttpError('Order not found.', 404);
    const sets = [];
    const vals = [];
    if (status !== undefined && status !== o.status) {
      if (!['pending', 'completed', 'cancelled'].includes(status)) throw new HttpError('Riders take orders from the rider app. Choose Waiting for rider, Completed or Cancelled.');
      if (o.status === 'cancelled') throw new HttpError('A cancelled order cannot be reopened. Ask the customer to place a new order.');
      if (status === 'cancelled') {
        await restock(conn, o.id);
        sets.push("cancel_note = 'Cancelled by admin'");
      }
      if (status === 'pending') sets.push('rider_id = NULL', 'picked_up_at = NULL', 'rider_confirmed_at = NULL', 'buyer_confirmed_at = NULL');
      if (status === 'completed') sets.push('completed_at = NOW()');
      sets.push('status = ?');
      vals.push(status);
    }
    if (payment_status !== undefined) {
      if (!PAYMENTS.includes(payment_status)) throw new HttpError('Invalid payment status.');
      sets.push('payment_status = ?');
      vals.push(payment_status);
      if (payment_status === 'paid') sets.push('paid_at = COALESCE(paid_at, NOW())');
    }
    if (sets.length) await conn.query(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, [...vals, o.id]);
  });
  res.json({ ok: true });
}));

// ---------- categories ----------
r.get('/categories', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.slug, c.image_url, COUNT(p.id) AS products
     FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.id`
  );
  res.json(rows);
}));

const catName = (b) => {
  const name = String(b?.name || '').trim();
  if (name.length < 2) throw new HttpError('Enter the category name.');
  return name.slice(0, 80);
};

r.post('/categories', wrap(async (req, res) => {
  const name = catName(req.body);
  const slug = await uniqueSlug('categories', slugify(name));
  const [ins] = await pool.query('INSERT INTO categories (name, slug) VALUES (?, ?)', [name, slug]);
  res.status(201).json({ id: ins.insertId });
}));

r.put('/categories/:id', wrap(async (req, res) => {
  await pool.query('UPDATE categories SET name = ? WHERE id = ?', [catName(req.body), req.params.id]);
  res.json({ ok: true });
}));

r.delete('/categories/:id', wrap(async (req, res) => {
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM products WHERE category_id = ?', [req.params.id]);
  if (n > 0) throw new HttpError('Move or delete the products in this category first.');
  const [[c]] = await pool.query('SELECT image_url FROM categories WHERE id = ?', [req.params.id]);
  await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  if (c) await removeImage(c.image_url);
  res.json({ ok: true });
}));

r.post('/categories/:id/image', uploadMw('image', 1), wrap(async (req, res) => {
  const [[c]] = await pool.query('SELECT image_url FROM categories WHERE id = ?', [req.params.id]);
  if (!c) throw new HttpError('Category not found.', 404);
  if (!req.files?.length) throw new HttpError('Choose an image.');
  const url = await saveImage(req.files[0].buffer);
  await pool.query('UPDATE categories SET image_url = ? WHERE id = ?', [url, req.params.id]);
  await removeImage(c.image_url);
  res.json({ url });
}));

// ---------- products ----------
function parseProduct(b = {}) {
  const name = String(b.name || '').trim();
  const origin = String(b.origin || '').trim().slice(0, 40);
  const category_id = Number(b.category_id);
  if (name.length < 2) throw new HttpError('Enter the product name.');
  if (!category_id) throw new HttpError('Choose a category.');
  const ORIGINS = CITIES.filter((c) => c !== 'Other');
  if (!ORIGINS.includes(origin)) throw new HttpError(`Choose the town where the stock is kept: ${ORIGINS.join(', ')}. Stock in Kanjedza counts as Blantyre.`);
  const raw = Array.isArray(b.variants) ? b.variants : [];
  if (!raw.length) throw new HttpError('Add at least one option with a price and stock, for example 1kg, Each, or Size 42.');
  if (raw.length > 60) throw new HttpError('A product can have up to 60 options.');
  const blank = (x) => x === null || x === undefined || String(x).trim() === '';
  const variants = raw.map((v, i) => {
    const n = i + 1;
    const label = String(v.label || '').trim().slice(0, 60);
    if (!label) throw new HttpError(`Option ${n}: enter a label, for example 1kg or Size 42.`);
    const price = blank(v.price) ? NaN : Number(v.price);
    if (!(price > 0)) throw new HttpError(`Option ${n} (${label}): enter a price above 0.`);
    const stock = blank(v.stock) ? NaN : Number(v.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new HttpError(`Option ${n} (${label}): enter how many you have in stock (0 or more, whole numbers).`);
    }
    return { id: Number(v.id) || 0, label, price, stock };
  });
  const seen = new Set();
  for (const v of variants) {
    const k = v.label.toLowerCase();
    if (seen.has(k)) throw new HttpError(`Two options are both called "${v.label}". Give each option its own label.`);
    seen.add(k);
  }
  return {
    name: name.slice(0, 150),
    origin,
    category_id,
    subtitle: String(b.subtitle || '').trim().slice(0, 150) || null,
    description: String(b.description || '').trim().slice(0, 5000) || null,
    note: String(b.note || '').trim().slice(0, 200) || null,
    is_deal: b.is_deal ? 1 : 0,
    is_active: b.is_active === false ? 0 : 1,
    variants,
  };
}

async function saveVariants(conn, productId, variants) {
  const [existing] = await conn.query('SELECT id FROM product_variants WHERE product_id = ?', [productId]);
  const have = new Set(existing.map((e) => e.id));
  const keep = new Set();
  for (const v of variants) {
    if (v.id && have.has(v.id)) {
      await conn.query('UPDATE product_variants SET label = ?, price = ?, stock = ? WHERE id = ?', [v.label, v.price, v.stock, v.id]);
      keep.add(v.id);
    } else {
      await conn.query('INSERT INTO product_variants (product_id, label, price, stock) VALUES (?,?,?,?)', [productId, v.label, v.price, v.stock]);
    }
  }
  for (const id of have) {
    if (!keep.has(id)) await conn.query('DELETE FROM product_variants WHERE id = ?', [id]);
  }
}

r.get('/products', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.image_url, p.origin, p.is_deal, p.is_active, c.name AS category,
            MIN(v.price) AS price_from, MAX(v.price) AS price_to, COALESCE(SUM(v.stock), 0) AS stock
     FROM products p JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_variants v ON v.product_id = p.id
     GROUP BY p.id ORDER BY p.id DESC`
  );
  res.json(rows);
}));

r.get('/products/:id', wrap(async (req, res) => {
  const [[p]] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!p) throw new HttpError('Product not found.', 404);
  const [variants] = await pool.query('SELECT id, label, price, stock FROM product_variants WHERE product_id = ? ORDER BY price', [p.id]);
  const [images] = await pool.query('SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort, id', [p.id]);
  res.json({ ...p, is_deal: !!p.is_deal, is_active: !!p.is_active, variants, images });
}));

r.post('/products', wrap(async (req, res) => {
  const p = parseProduct(req.body);
  const slug = await uniqueSlug('products', slugify(p.name));
  const id = await tx(async (conn) => {
    const [ins] = await conn.query(
      `INSERT INTO products (category_id, name, slug, subtitle, description, origin, note, is_deal, is_active)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [p.category_id, p.name, slug, p.subtitle, p.description, p.origin, p.note, p.is_deal, p.is_active]
    );
    await saveVariants(conn, ins.insertId, p.variants);
    return ins.insertId;
  });
  res.status(201).json({ id });
}));

r.put('/products/:id', wrap(async (req, res) => {
  const p = parseProduct(req.body);
  await tx(async (conn) => {
    const [upd] = await conn.query(
      `UPDATE products SET category_id=?, name=?, subtitle=?, description=?, origin=?, note=?, is_deal=?, is_active=? WHERE id=?`,
      [p.category_id, p.name, p.subtitle, p.description, p.origin, p.note, p.is_deal, p.is_active, req.params.id]
    );
    if (!upd.affectedRows) throw new HttpError('Product not found.', 404);
    await saveVariants(conn, Number(req.params.id), p.variants);
  });
  res.json({ ok: true });
}));

r.delete('/products/:id', wrap(async (req, res) => {
  const [imgs] = await pool.query('SELECT url FROM product_images WHERE product_id = ?', [req.params.id]);
  await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  for (const i of imgs) await removeImage(i.url);
  res.json({ ok: true });
}));

r.post('/products/:id/images', uploadMw('images', 6), wrap(async (req, res) => {
  const [[p]] = await pool.query('SELECT id, image_url FROM products WHERE id = ?', [req.params.id]);
  if (!p) throw new HttpError('Product not found.', 404);
  if (!req.files?.length) throw new HttpError('Choose at least one image.');
  // A missing or starter-file main image is replaced by the first real upload.
  const placeholder = !p.image_url || p.image_url.startsWith('/products/');
  if (placeholder) await pool.query("DELETE FROM product_images WHERE product_id = ? AND url LIKE '/products/%'", [p.id]);
  const [[{ m }]] = await pool.query('SELECT COALESCE(MAX(sort), -1) AS m FROM product_images WHERE product_id = ?', [p.id]);
  let sort = m;
  let first = null;
  for (const f of req.files) {
    const url = await saveImage(f.buffer);
    await pool.query('INSERT INTO product_images (product_id, url, sort) VALUES (?,?,?)', [p.id, url, ++sort]);
    first ||= url;
  }
  if (placeholder) await pool.query('UPDATE products SET image_url = ? WHERE id = ?', [first, p.id]);
  res.status(201).json({ ok: true });
}));

r.post('/products/:id/images/:imageId/primary', wrap(async (req, res) => {
  const [[img]] = await pool.query('SELECT id, url FROM product_images WHERE id = ? AND product_id = ?', [req.params.imageId, req.params.id]);
  if (!img) throw new HttpError('Image not found.', 404);
  await tx(async (conn) => {
    await conn.query('UPDATE product_images SET sort = sort + 1 WHERE product_id = ?', [req.params.id]);
    await conn.query('UPDATE product_images SET sort = 0 WHERE id = ?', [img.id]);
    await conn.query('UPDATE products SET image_url = ? WHERE id = ?', [img.url, req.params.id]);
  });
  res.json({ ok: true });
}));

r.delete('/products/:id/images/:imageId', wrap(async (req, res) => {
  const [[img]] = await pool.query('SELECT id, url FROM product_images WHERE id = ? AND product_id = ?', [req.params.imageId, req.params.id]);
  if (!img) throw new HttpError('Image not found.', 404);
  await pool.query('DELETE FROM product_images WHERE id = ?', [img.id]);
  await removeImage(img.url);
  const [[p]] = await pool.query('SELECT image_url FROM products WHERE id = ?', [req.params.id]);
  if (p && p.image_url === img.url) {
    const [[next]] = await pool.query('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort, id LIMIT 1', [req.params.id]);
    await pool.query('UPDATE products SET image_url = ? WHERE id = ?', [next ? next.url : null, req.params.id]);
  }
  res.json({ ok: true });
}));

// ---------- delivery areas ----------
function parseZone(b = {}) {
  const city = String(b.city || '').trim().slice(0, 60);
  const area = String(b.area || '').trim().slice(0, 80);
  if (!city || !area) throw new HttpError('Enter the city and the area, for example Blantyre and Chilobwe.');
  const radius = Math.round(Number(b.radius_m));
  if (!(radius >= 300 && radius <= 30000)) throw new HttpError('The radius must be between 300 and 30000 metres.');
  const hasCentre = b.center_lat !== null && b.center_lat !== undefined && b.center_lat !== '';
  let lat = null;
  let lng = null;
  if (hasCentre) {
    lat = Number(b.center_lat);
    lng = Number(b.center_lng);
    if (!validCoord(lat, lng)) throw new HttpError('That centre is not inside Malawi.');
  }
  const active = b.active ? 1 : 0;
  if (active && lat === null) throw new HttpError('Place the centre on the map before switching this area on.');
  return { city, area, radius, lat, lng, active };
}

async function notifyWaitlist(zone) {
  const [rows] = await pool.query(
    `SELECT id, name, email FROM waitlist WHERE notified_at IS NULL
     AND (zone_id = ? OR (zone_id IS NULL AND LOWER(area_text) LIKE CONCAT('%', LOWER(?), '%')))`,
    [zone.id, zone.area]
  );
  let emailed = 0;
  for (const w of rows) {
    if (!w.email) continue;
    try {
      if (await sendWaitlistNotice({ to: w.email, name: w.name, area: `${zone.area}, ${zone.city}` })) {
        await pool.query('UPDATE waitlist SET notified_at = NOW() WHERE id = ?', [w.id]);
        emailed++;
      }
    } catch (e) {
      console.error('waitlist email failed:', e.message);
    }
  }
  return { emailed, waiting: rows.length - emailed };
}

r.get('/zones', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT z.*,
       (SELECT COUNT(*) FROM customers c WHERE c.zone_id = z.id) AS customers,
       (SELECT COUNT(*) FROM waitlist w WHERE w.notified_at IS NULL AND (w.zone_id = z.id OR (w.zone_id IS NULL AND LOWER(w.area_text) LIKE CONCAT('%', LOWER(z.area), '%')))) AS waiting
     FROM zones z ORDER BY z.active DESC, z.city, z.area`
  );
  res.json(rows.map((z) => ({ ...z, active: !!z.active, center_lat: z.center_lat == null ? null : Number(z.center_lat), center_lng: z.center_lng == null ? null : Number(z.center_lng) })));
}));

r.post('/zones', wrap(async (req, res) => {
  const z = parseZone(req.body);
  let id;
  try {
    const [ins] = await pool.query(
      'INSERT INTO zones (city, area, active, center_lat, center_lng, radius_m, activated_at) VALUES (?,?,?,?,?,?,?)',
      [z.city, z.area, z.active, z.lat, z.lng, z.radius, z.active ? new Date() : null]
    );
    id = ins.insertId;
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError('That area already exists.');
    throw e;
  }
  const notified = z.active ? await notifyWaitlist({ id, area: z.area, city: z.city }) : null;
  res.status(201).json({ id, notified });
}));

r.put('/zones/:id', wrap(async (req, res) => {
  const z = parseZone(req.body);
  const [[old]] = await pool.query('SELECT active FROM zones WHERE id = ?', [req.params.id]);
  if (!old) throw new HttpError('Area not found.', 404);
  const switchedOn = z.active && !old.active;
  await pool.query(
    'UPDATE zones SET city = ?, area = ?, active = ?, center_lat = ?, center_lng = ?, radius_m = ?, activated_at = IF(?, NOW(), activated_at) WHERE id = ?',
    [z.city, z.area, z.active, z.lat, z.lng, z.radius, switchedOn ? 1 : 0, req.params.id]
  );
  const notified = switchedOn ? await notifyWaitlist({ id: Number(req.params.id), area: z.area, city: z.city }) : null;
  res.json({ ok: true, notified });
}));

r.delete('/zones/:id', wrap(async (req, res) => {
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM customers WHERE zone_id = ?', [req.params.id]);
  if (n > 0) throw new HttpError('Customers are registered in this area, so it cannot be deleted. Switch it off instead.');
  await pool.query('DELETE FROM zones WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

// ---------- riders ----------
r.get('/riders', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, phone, active, last_seen,
       (SELECT COUNT(*) FROM orders o WHERE o.rider_id = riders.id AND o.status = 'with_rider') AS active_orders
     FROM riders ORDER BY id`
  );
  res.json(rows.map((x) => ({ ...x, active: !!x.active })));
}));

r.post('/riders', wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 120);
  const phone = normPhone(req.body?.phone);
  const password = String(req.body?.password || '');
  if (name.length < 2) throw new HttpError('Enter the rider\'s name.');
  if (!phone) throw new HttpError('Enter a valid Malawi phone number for the rider.');
  if (password.length < 8) throw new HttpError('Give the rider a password of at least 8 characters.');
  try {
    const [ins] = await pool.query('INSERT INTO riders (name, phone, password_hash) VALUES (?,?,?)', [name, phone, await bcrypt.hash(password, 12)]);
    res.status(201).json({ id: ins.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError('A rider with that phone number already exists.');
    throw e;
  }
}));

r.put('/riders/:id', wrap(async (req, res) => {
  const b = req.body || {};
  const sets = [];
  const vals = [];
  if (b.name !== undefined) {
    const name = String(b.name).trim().slice(0, 120);
    if (name.length < 2) throw new HttpError('Enter the rider\'s name.');
    sets.push('name = ?'); vals.push(name);
  }
  if (b.active !== undefined) { sets.push('active = ?'); vals.push(b.active ? 1 : 0); }
  if (b.password) {
    if (String(b.password).length < 8) throw new HttpError('The new password must be at least 8 characters.');
    sets.push('password_hash = ?'); vals.push(await bcrypt.hash(String(b.password), 12));
  }
  if (sets.length) await pool.query(`UPDATE riders SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
  res.json({ ok: true });
}));

// ---------- waitlist and customers ----------
r.get('/waitlist', wrap(async (_req, res) => {
  const [rows] = await pool.query('SELECT id, name, phone, email, area_text, notified_at, created_at FROM waitlist ORDER BY notified_at IS NOT NULL, id DESC LIMIT 500');
  res.json(rows);
}));
r.put('/waitlist/:id/notified', wrap(async (req, res) => {
  await pool.query('UPDATE waitlist SET notified_at = NOW() WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));
r.get('/customers', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.phone, c.email, c.created_at, CONCAT(z.area, ', ', z.city) AS area,
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders,
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status = 'completed' AND o.payment_status = 'paid') AS paid_orders
     FROM customers c JOIN zones z ON z.id = c.zone_id ORDER BY c.id DESC LIMIT 500`
  );
  res.json(rows);
}));

export default r;
