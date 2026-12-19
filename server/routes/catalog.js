import { Router } from 'express';
import pool from '../db.js';
import { DISTRICTS } from '../shop.js';
import { wrap } from '../util.js';

const r = Router();

async function withVariants(items) {
  if (!items.length) return items;
  const [vs] = await pool.query(
    'SELECT id, product_id, label, price, stock FROM product_variants WHERE product_id IN (?) ORDER BY price',
    [items.map((i) => i.id)]
  );
  const [pc] = await pool.query(
    `SELECT pc.product_id, pc.courier_id FROM product_couriers pc
     JOIN couriers c ON c.id = pc.courier_id AND c.is_active = 1 WHERE pc.product_id IN (?)`,
    [items.map((i) => i.id)]
  );
  return items.map((i) => ({
    ...i,
    couriers: pc.filter((x) => x.product_id === i.id).map((x) => x.courier_id),
    variants: vs
      .filter((v) => v.product_id === i.id)
      .map((v) => ({ id: v.id, label: v.label, price: Number(v.price), stock: v.stock })),
  }));
}

r.get('/config', wrap(async (_req, res) => {
  const [[{ d }]] = await pool.query('SELECT EXISTS(SELECT 1 FROM products WHERE is_deal = 1 AND is_active = 1) AS d');
  const [cs] = await pool.query('SELECT id, name FROM couriers WHERE is_active = 1 ORDER BY sort, id');
  const [cd] = await pool.query('SELECT courier_id, district FROM courier_districts');
  res.json({
    name: "Abdul's Halaal Market",
    districts: DISTRICTS,
    couriers: cs.map((x) => ({ id: x.id, name: x.name, districts: cd.filter((y) => y.courier_id === x.id).map((y) => y.district) })),
    hasDeals: !!d,
    whatsapp: process.env.SHOP_WHATSAPP || '0990852332',
    phone: process.env.SHOP_PHONE || '',
    email: process.env.SHOP_EMAIL || '',
    social: {
      facebook: process.env.SHOP_FACEBOOK || 'https://web.facebook.com/people/Abduls-Halaal-Market/61560326999538/',
      whatsappGroup: process.env.SHOP_WHATSAPP_GROUP || 'https://chat.whatsapp.com/ByMOjG3zVui43BPFN8TVYD',
      tiktok: process.env.SHOP_TIKTOK || 'https://www.tiktok.com/@abduls.halaal.mar',
    },
  });
}));

r.get('/categories', wrap(async (_req, res) => {
  const [rows] = await pool.query('SELECT id, name, slug, image_url FROM categories ORDER BY id');
  res.json(rows);
}));

r.get('/products', wrap(async (req, res) => {
  const { category, deal, q } = req.query;
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 48);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  const where = ['p.is_active = 1'];
  const params = [];
  if (category) { where.push('c.slug = ?'); params.push(String(category)); }
  if (deal === '1') where.push('p.is_deal = 1');
  const lowest = '(SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.id)';
  const min = Number(req.query.min);
  const max = Number(req.query.max);
  if (req.query.min && Number.isFinite(min)) { where.push(`${lowest} >= ?`); params.push(min); }
  if (req.query.max && Number.isFinite(max)) { where.push(`${lowest} <= ?`); params.push(max); }
  const order = { price_asc: `${lowest} ASC, p.id DESC`, price_desc: `${lowest} DESC, p.id DESC` }[req.query.sort] || 'p.id DESC';
  if (q) { where.push('(p.name LIKE ? OR p.subtitle LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (req.query.ids) {
    const ids = String(req.query.ids).split(',').map(Number).filter(Boolean);
    if (!ids.length) return res.json({ items: [], total: 0 });
    where.push('p.id IN (?)');
    params.push(ids);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const base = `FROM products p JOIN categories c ON c.id = p.category_id ${clause}`;

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${base}`, params);
  const [items] = await pool.query(
    `SELECT p.id, p.slug, p.name, p.subtitle, p.image_url, p.is_deal, p.origin, p.note, c.slug AS category
     ${base} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  res.json({ items: await withVariants(items), total });
}));

r.get('/products/:slug', wrap(async (req, res) => {
  const [[p]] = await pool.query(
    `SELECT p.id, p.slug, p.name, p.subtitle, p.description, p.image_url, p.is_deal, p.origin, p.note,
            c.slug AS category, c.name AS category_name
     FROM products p JOIN categories c ON c.id = p.category_id WHERE p.slug = ? AND p.is_active = 1`,
    [req.params.slug]
  );
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const [imgs] = await pool.query('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort, id', [p.id]);
  res.json({ ...(await withVariants([p]))[0], images: imgs.map((i) => i.url) });
}));

// Live price, stock, dispatch town and couriers for the items in a cart. Missing ids are no longer for sale.
r.get('/variants', wrap(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').map(Number).filter(Boolean).slice(0, 50);
  if (!ids.length) return res.json([]);
  const [rows] = await pool.query(
    `SELECT v.id, v.price, v.stock, v.product_id, p.origin FROM product_variants v
     JOIN products p ON p.id = v.product_id WHERE v.id IN (?) AND p.is_active = 1`,
    [ids]
  );
  const [pc] = rows.length
    ? await pool.query(
        `SELECT pc.product_id, pc.courier_id FROM product_couriers pc
         JOIN couriers c ON c.id = pc.courier_id AND c.is_active = 1 WHERE pc.product_id IN (?)`,
        [[...new Set(rows.map((r) => r.product_id))]]
      )
    : [[]];
  res.json(rows.map((r) => ({
    id: r.id, price: Number(r.price), stock: r.stock, origin: r.origin,
    couriers: pc.filter((x) => x.product_id === r.product_id).map((x) => x.courier_id),
  })));
}));

export default r;
