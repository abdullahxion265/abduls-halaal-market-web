import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pool from './db.js';

const app = express();
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN } : undefined));
app.use(express.json());

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });

app.get('/api/health', wrap(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true });
}));

app.get('/api/categories', wrap(async (_req, res) => {
  const [rows] = await pool.query('SELECT id, name, slug, image_url FROM categories ORDER BY id');
  res.json(rows);
}));

app.get('/api/products', wrap(async (req, res) => {
  const { category, deal, q } = req.query;
  const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 48);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  const where = [];
  const params = [];
  if (category) { where.push('c.slug = ?'); params.push(String(category)); }
  if (deal === '1') where.push('p.is_deal = 1');
  if (q) { where.push('(p.name LIKE ? OR p.subtitle LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const base = `FROM products p JOIN categories c ON c.id = p.category_id ${clause}`;
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${base}`, params);
  const [items] = await pool.query(
    `SELECT p.id, p.name, p.subtitle, p.price, p.image_url, p.is_deal, c.slug AS category
     ${base} ORDER BY p.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  res.json({ items, total });
}));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Abdul's Halaal Market API on http://localhost:${PORT}`));
