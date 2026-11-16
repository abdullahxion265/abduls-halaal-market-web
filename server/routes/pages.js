import fs from 'fs';
import path from 'path';
import express from 'express';
import pool from '../db.js';

const PAGES = ['about', 'delivery', 'returns', 'terms', 'privacy', 'contact'];
const PRIVATE = /^\/(admin|rider|cart|checkout|orders|account|login|register|wishlist)(\/|$)/;
const DEFAULT_DESC =
  'Dates, fresh fruit, flours and staples from Abdul\'s Halaal Market. Rider delivery in Machinjiri, Blantyre. Book on WhatsApp from anywhere in Malawi.';

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Serves the built React app and fills in link-preview tags (Open Graph) on the server,
// because Facebook and WhatsApp crawlers do not run JavaScript.
export function mountClient(app) {
  const dist = path.resolve(process.env.CLIENT_DIST || '../client/dist');
  const indexFile = path.join(dist, 'index.html');
  if (!fs.existsSync(indexFile)) return false;
  const template = fs.readFileSync(indexFile, 'utf8');
  const baseEnv = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
  const originOf = (req) => baseEnv || `${req.protocol}://${req.get('host')}`;
  const abs = (origin, u) => (!u ? '' : /^https?:/.test(u) ? u : origin + u);

  const render = (m) => {
    const tags = [
      `<title>${esc(m.title)}</title>`,
      `<meta name="description" content="${esc(m.desc)}" />`,
      m.noindex && '<meta name="robots" content="noindex" />',
      `<link rel="canonical" href="${esc(m.url)}" />`,
      '<meta property="og:site_name" content="Abdul\'s Halaal Market" />',
      `<meta property="og:type" content="${m.price != null ? 'product' : 'website'}" />`,
      `<meta property="og:title" content="${esc(m.title)}" />`,
      `<meta property="og:description" content="${esc(m.desc)}" />`,
      `<meta property="og:url" content="${esc(m.url)}" />`,
      m.image && `<meta property="og:image" content="${esc(m.image)}" />`,
      m.price != null && `<meta property="product:price:amount" content="${Math.round(m.price)}" />`,
      m.price != null && '<meta property="product:price:currency" content="MWK" />',
      `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`,
    ].filter(Boolean).join('\n    ');
    return template.replace(/<title>[\s\S]*?<\/title>/, () => tags);
  };

  const logoUrl = (origin) => (fs.existsSync(path.join(dist, 'logo.png')) ? `${origin}/logo.png` : '');

  app.use(express.static(dist, {
    index: false,
    maxAge: '1h',
    setHeaders: (res, p) => {
      if (p.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  }));

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nDisallow: /admin\nDisallow: /rider\nDisallow: /cart\nDisallow: /checkout\nDisallow: /orders\nDisallow: /account\n\nSitemap: ${originOf(req)}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    const origin = originOf(req);
    let slugs = [];
    try {
      [slugs] = await pool.query('SELECT slug FROM products WHERE is_active = 1');
    } catch (e) {
      console.error('sitemap', e.message);
    }
    const urls = ['/', ...PAGES.map((p) => `/${p}`), ...slugs.map((s) => `/product/${s.slug}`)];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${esc(origin + u)}</loc></url>`)
        .join('\n')}\n</urlset>\n`
    );
  });

  app.get('/product/:slug', async (req, res) => {
    const origin = originOf(req);
    const fallback = { title: "Abdul's Halaal Market", desc: DEFAULT_DESC, url: origin + req.path, image: logoUrl(origin) };
    let meta = fallback;
    try {
      const [[p]] = await pool.query(
        `SELECT p.name, p.subtitle, p.description, p.image_url,
                (SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.id) AS price
         FROM products p WHERE p.slug = ? AND p.is_active = 1`,
        [req.params.slug]
      );
      if (p) {
        const price = p.price == null ? null : Number(p.price);
        const text = (p.description || p.subtitle || '').trim();
        meta = {
          title: `${p.name} | Abdul's Halaal Market`,
          desc: `${price != null ? `From MK ${Math.round(price).toLocaleString('en-US')}. ` : ''}${text}`.trim().slice(0, 200) || DEFAULT_DESC,
          url: origin + req.path,
          image: abs(origin, p.image_url) || logoUrl(origin),
          price,
        };
      }
    } catch (e) {
      console.error('product meta', e.message);
    }
    res.type('html').send(render(meta));
  });

  app.get('*', (req, res) => {
    const origin = originOf(req);
    res.type('html').send(render({
      title: req.path === '/' ? "Abdul's Halaal Market | Dates, fruit and staples in Malawi" : "Abdul's Halaal Market",
      desc: DEFAULT_DESC,
      url: origin + req.path,
      image: logoUrl(origin),
      noindex: PRIVATE.test(req.path),
    }));
  });
  return true;
}
