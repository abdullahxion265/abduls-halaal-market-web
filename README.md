# Abdul's Halaal Market

Online shop. React + Vite + Tailwind (client), Express + MySQL (server), SQL schema and seed (db).

## Run locally (XAMPP)

1. Start MySQL in XAMPP.
2. Import `db/schema.sql` in phpMyAdmin (Import tab). It resets the database, so run it on first setup only.
3. Server:
   ```
   cd server
   copy .env.example .env
   ```
   Open `server/.env` and set `JWT_SECRET` (the server will not start without it). Generate one:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Then:
   ```
   npm install
   npm run create-admin -- you@example.com "a password of 10 or more characters"
   npm run dev
   ```
   Check http://localhost:5000/api/health
4. Client:
   ```
   cd client
   npm install
   npm run dev
   ```
   Open http://localhost:5173

## Admin panel

Sign in at http://localhost:5173/admin with the account you created. From there:
- Orders: filter by status or payment, open an order, mark payment received, move it through Received, Confirmed, Packed, Out for delivery, Delivered. Cancelling returns the items to stock.
- Products: add or edit products, sizes, prices, stock, hide a product, mark deals, upload photos (resized and compressed automatically).
- Categories: add, rename, change image, delete (only when empty).

Load the product list into an existing database with `db/migrations/seed_products.sql` (safe to repeat). Upgrading without losing orders: run `db/migrations/phase3.sql` (from Phase 2) and then `db/migrations/batch1.sql` in phpMyAdmin instead of `schema.sql`.

## Order emails and WhatsApp

Fill `SMTP_*` and `ORDER_NOTIFY_EMAIL` in `server/.env` to get an email on every new order (and customers who give an email get a confirmation). Set `SHOP_WHATSAPP` to show a "Message us on WhatsApp" button on the order page. Both are optional.

## Your setup checklist

- Logo: `client/public/logo.png` (transparent PNG, light colours for the green header).
- Product photos: in the admin panel open a product and use Add photos. Until a product has a photo, it shows a placeholder tile.
- Stock: the starter catalogue uses placeholder stock numbers. Set the real stock in the admin panel before you go live.
- Payment numbers and account name: `server/.env` (PAY_AIRTEL, PAY_MPAMBA, PAY_ACCOUNT_NAME).
- Prices and stock: manage them in the admin panel.

## How orders work

- Customers add items, check out as guests, and get an order number like AHM-1A2B3C.
- Prices and stock are always re-checked on the server. Stock is reduced when the order is placed.
- Mobile money: the customer pays your Airtel Money or TNM Mpamba number, then enters the transaction reference on the order page. The order shows "Verifying payment" until you mark it paid.
- Cash on delivery is only offered for home delivery in Blantyre. Courier orders are mobile money only.
- Delivery rules live in `server/delivery.js`. Transport is paid by the buyer, so no delivery fee is added to totals.
- You change order and payment status in the admin panel.
- Customers track an order at `/track` with the order number and the phone number they used.

## API

- `GET /api/config`, `GET /api/categories`, `GET /api/delivery?city=&origins=`
- `GET /api/products?category=&deal=1&q=&ids=&limit=&offset=`, `GET /api/products/:slug`
- `/api/admin/*` needs an admin login (JWT).
- `POST /api/orders`, `GET /api/orders/:orderNo?phone=`, `POST /api/orders/:orderNo/payment`

## Deploy

Full SSH/VPS guide (Nginx, HTTPS, PM2, backups, updates): `deploy/DEPLOY.md`. In production one Node process serves the API, uploaded photos and the built website, and fills in Facebook link-preview tags for product pages.

## Unpaid orders and transport

- Mobile money orders not paid within `UNPAID_HOURS` (default 24, set in `server/.env`) are cancelled automatically and the stock returns. Orders where the customer already sent a payment reference are never auto-cancelled; you verify those. One phone number can have at most 3 unpaid orders open at a time.
- Transport is confirmed with each customer by phone or WhatsApp before dispatch. Record the agreed amount on the order in the admin ("Transport cost confirmed") and the customer sees it on their order page. If you know typical costs, fill `ESTIMATES` in `server/delivery.js` to show a range at checkout.
- Carts re-check prices and stock against the shop whenever the cart or checkout opens.
- The home page hero has a swipeable carousel of up to 3 items: products you tick "Daily deal" in the admin come first, then the newest products. Untick "Daily deal" when the offer ends. The Daily Deals filter and the Deals link are always shown; with no deals they show a friendly empty message.

## Production extras

- Link previews: set `PUBLIC_URL` in `server/.env`. Product links shared on Facebook or WhatsApp show the product photo, name and price.
- Meta Pixel: set `VITE_META_PIXEL_ID` in `client/.env` before building. It records page views, product views, add to cart, checkout and purchases.
- Footer contact details: `SHOP_PHONE`, `SHOP_EMAIL`, `SHOP_FACEBOOK`, `SHOP_WHATSAPP` in `server/.env`.
- Policy pages (Delivery, Returns, Terms, Privacy) are drafts in `client/src/pages/Info.jsx`. Review them before launch.
