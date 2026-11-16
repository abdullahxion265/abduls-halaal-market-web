import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { normPhone } from '../phone.js';
import { wrap, HttpError } from '../util.js';

const r = Router();

// Areas we deliver to now, and areas coming soon (for the notice bar, sign-up and the waitlist).
r.get('/zones', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT id, city, area, active, center_lat, center_lng, radius_m, activated_at FROM zones ORDER BY active DESC, city, area'
  );
  const day = 24 * 3600 * 1000;
  const shape = (z) => ({ id: z.id, city: z.city, area: z.area, name: `${z.area}, ${z.city}` });
  res.json({
    active: rows.filter((z) => z.active).map((z) => ({
      ...shape(z), center_lat: Number(z.center_lat), center_lng: Number(z.center_lng), radius_m: z.radius_m,
      is_new: !!z.activated_at && Date.now() - new Date(z.activated_at).getTime() < 14 * day,
    })),
    upcoming: rows.filter((z) => !z.active).map(shape),
  });
}));

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

r.post('/waitlist', limiter, wrap(async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 120);
  const phone = normPhone(b.phone);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 150);
  if (name.length < 2) throw new HttpError('Enter your name.');
  if (!phone) throw new HttpError('Enter a valid Malawi phone number, like 0999123456.');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError('That email address does not look right.');

  let zoneId = null;
  let area = String(b.area_text || '').trim().slice(0, 120);
  if (b.zone_id) {
    const [[z]] = await pool.query('SELECT id, city, area FROM zones WHERE id = ? AND active = 0', [Number(b.zone_id)]);
    if (z) { zoneId = z.id; area = `${z.area}, ${z.city}`; }
  }
  if (area.length < 3) throw new HttpError('Tell us which area you are in.');

  const [[dupe]] = await pool.query('SELECT id FROM waitlist WHERE phone = ? AND area_text = ? AND notified_at IS NULL', [phone, area]);
  if (!dupe) {
    await pool.query('INSERT INTO waitlist (name, phone, email, zone_id, area_text) VALUES (?,?,?,?,?)', [name, phone, email || null, zoneId, area]);
  }
  res.status(201).json({ ok: true });
}));

export default r;
