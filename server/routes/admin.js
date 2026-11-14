import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { signToken, requireAdmin } from '../auth.js';
import { uploadMw, saveImage, removeImage } from '../upload.js';
import { wrap, HttpError } from '../util.js';
import { CITIES } from '../delivery.js';

const r = Router();
const STATUSES = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'];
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
  res.json({ token: signToken(a), email: a.email });
}));

r.use(requireAdmin);

// ---------- orders ----------
r.get('/orders', wrap(async (req, res) => {
  const { status, payment, q } = req.query;
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const where = [];
  const params = [];
  if (STATUSES.includes(status)) { where.push('status = ?'); params.push(status); }
  if (PAYMENTS.includes(payment)) { where.push('payment_status = ?'); params.push(payment); }
  if (q) {
    where.push('(order_no LIKE ? OR phone LIKE ? OR customer_name LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${clause}`, params);
  const [items] = await pool.query(
    `SELECT id, order_no, customer_name, phone, city, subtotal, payment_method, payment_status, status, created_at
     FROM orders ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[c]] = await pool.query(
    "SELECT SUM(status = 'pending') AS pending, SUM(payment_status = 'pending') AS verify FROM orders"
  );
  res.json({ items, total, counts: { pending: Number(c.pending) || 0, verify: Number(c.verify) || 0 } });
}));

r.get('/orders/:id', wrap(async (req, res) => {
  const [[o]] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!o) throw new HttpError('Order not found.', 404);
  const [items] = await pool.query(
    'SELECT name, variant_label, unit_price, qty FROM order_items WHERE order_id = ?',
    [o.id]
  );
  res.json({ ...o, items });
}));

r.patch('/orders/:id', wrap(async (req, res) => {
  const { status, payment_status, transport_fee } = req.body || {};
  await tx(async (conn) => {
    const [[o]] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!o) throw new HttpError('Order not found.', 404);
    const sets = [];
    const vals = [];
    if (status !== undefined) {
      if (!STATUSES.includes(status)) throw new HttpError('Invalid status.');
      if (o.status === 'cancelled' && status !== 'cancelled') {
        throw new HttpError('A cancelled order cannot be reopened. Ask the customer to place a new order.');
      }
      if (status === 'cancelled' && o.status !== 'cancelled') {
        const [lines] = await conn.query('SELECT variant_id, qty FROM order_items WHERE order_id = ?', [o.id]);
        for (const l of lines) {
          await conn.query('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [l.qty, l.variant_id]);
        }
      }
      sets.push('status = ?');
      vals.push(status);
    }
    if (payment_status !== undefined) {
      if (!PAYMENTS.includes(payment_status)) throw new HttpError('Invalid payment status.');
      sets.push('payment_status = ?');
      vals.push(payment_status);
    }
    if (transport_fee !== undefined) {
      const fee = transport_fee === null || transport_fee === '' ? null : Number(transport_fee);
      if (fee !== null && !(fee >= 0)) throw new HttpError('Enter the transport cost as a number.');
      sets.push('transport_fee = ?');
      vals.push(fee);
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

export default r;
