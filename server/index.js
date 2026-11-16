import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pool from './db.js';
import catalog from './routes/catalog.js';
import zones from './routes/zones.js';
import payments from './routes/payments.js';
import rider from './routes/rider.js';
import admin from './routes/admin.js';
import { authRouter, meRouter } from './routes/me.js';
import { mountClient } from './routes/pages.js';
import { UPLOAD_DIR } from './upload.js';
import { wrap } from './util.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(`JWT_SECRET is missing or too short (32+ characters). Generate one and put it in server/.env:
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`);
  process.exit(1);
}

const prod = process.env.NODE_ENV === 'production';
const app = express();
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  hsts: prod,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://connect.facebook.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      // OpenStreetMap tiles for the delivery maps
      imgSrc: ["'self'", 'data:', 'blob:', 'https://www.facebook.com', 'https://tile.openstreetmap.org', 'https://*.tile.openstreetmap.org'],
      // Nominatim (OpenStreetMap) place search on the map
      connectSrc: ["'self'", 'https://www.facebook.com', 'https://connect.facebook.net', 'https://nominatim.openstreetmap.org'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: prod ? [] : null,
    },
  },
}));
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN } : undefined));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000, max: 1500, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
}));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));

app.get('/api/health', wrap(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true });
}));
app.use('/api/admin', admin);
app.use('/api/auth', authRouter);
app.use('/api/me', meRouter);
app.use('/api/rider', rider);
app.use('/api/payments', payments);
app.use('/api', zones);
app.use('/api', catalog);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

const serving = mountClient(app);

app.use((err, req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  console.error(req.method, req.originalUrl, err);
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Abdul's Halaal Market on http://localhost:${PORT}${serving ? ' (API + website)' : ' (API only)'}`)
);
