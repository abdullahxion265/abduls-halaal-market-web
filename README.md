# Abdul's Halaal Market

Multi-category e-commerce storefront. React + Vite + Tailwind (client), Express + MySQL (server), SQL schema and seed (db).

## Run locally (XAMPP)

1. Start Apache and MySQL in XAMPP.
2. Import the database: open phpMyAdmin, Import, choose `db/schema.sql`. Or from a terminal: `mysql -u root < db/schema.sql`
3. Server:
   ```
   cd server
   copy .env.example .env
   npm install
   npm run dev
   ```
   Runs on http://localhost:5000. Check http://localhost:5000/api/health
4. Client:
   ```
   cd client
   npm install
   npm run dev
   ```
   Runs on http://localhost:5173. Vite proxies `/api` to the server.

## Logo

Put your logo at `client/public/logo.png` (transparent PNG, roughly 100px tall or more, works best in white or light colours on the green header). It appears beside the name in the header and as the browser tab icon. Without the file, only the name shows.

## API

- `GET /api/categories`
- `GET /api/products?category=<slug>&deal=1&q=<text>&limit=8&offset=0` returns `{ items, total }`

## Deploy (cPanel)

- Client: set `VITE_API_URL=https://your-api-domain` and optionally `VITE_CURRENCY=MWK` in `client/.env`, run `npm run build`, upload `client/dist`.
- Server: Node.js app in cPanel pointing at `server/index.js`, with the `.env` values filled in. Set `CORS_ORIGIN` to the client domain.

## Images

Product, category and banner images are hotlinked from Unsplash. Product and category URLs live in `db/schema.sql`; banner URLs in `client/src/images.js`. Any image that fails to load shows a neutral placeholder tile. Replace with your own files (studio cutouts on white suit the spec best) by updating those URLs.

`Sell` in the navigation is a placeholder for vendor onboarding.
