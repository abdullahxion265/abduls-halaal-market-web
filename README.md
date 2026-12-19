# Abdul's Halaal Market

Simple WhatsApp shop. Visitors browse, add to a cart, and send the cart to you on WhatsApp. No accounts, no online payment, no riders, no maps.
React + Vite + Tailwind (client), Express + MySQL (server), SQL schema and seed (db).

## Run locally (XAMPP)

1. Start MySQL in XAMPP.
2. Import `db/schema.sql` in phpMyAdmin (Import tab). It resets the database, so run it on first setup only. Already have a shop database? Skip this step: the product tables did not change.
3. Server:
   ```
   cd server
   copy .env.example .env
   ```
   Open `server/.env` and set `JWT_SECRET` (the server will not start without it; it signs your admin login):
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Then:
   ```
   npm install
   npm run create-admin -- you@example.com "a password of 10 or more characters"
   npm run dev
   ```
4. Client:
   ```
   cd client
   npm install
   npm run dev
   ```
   Open http://localhost:5173

## How it works

- **Shoppers:** browse, search, filter, open a product, pick an option, add to the cart. No sign-in.
- **The cart** is kept in the shopper's browser. It re-checks prices and stock against the shop each time it opens.
- **Delivery at checkout:** the shopper picks their district. The cart splits into one parcel per dispatch district (items sent from Blantyre in one parcel, items sent from Ntcheu in another). For each parcel they see only the couriers that serve their district and carry every item in it, or "Arrange with us" for local delivery and pickup. If no courier fits, they are told you will arrange delivery on WhatsApp. Courier cost is never charged on the site: you confirm it in the chat.
- **Send order on WhatsApp** opens WhatsApp to `SHOP_WHATSAPP` (0990852332) with the whole cart written out: items grouped by dispatch district, the chosen courier for each parcel, line totals, total, the shopper's district, and the optional name, area and note. Each product page also has a one-item "order just this" link.
- **You** confirm availability, delivery cost and payment on WhatsApp. Nothing is charged or saved by the website, and there is no order list: your WhatsApp chat is the order book.
- **Stock** is a number you set by hand. 0 shows Sold out, and a shopper cannot add more than the stock number. Orders do not reduce it.

## Admin panel (`/admin`)

Sign in with the account you made with `create-admin`. Three tabs:
- **Products:** add and edit products: Dispatched from (district), couriers that can carry it, options (label, price, stock), photos (drag and drop, first photo is the cover), Daily deal, Show in the shop. A product with no couriers ticked is delivered by arrangement on WhatsApp.
- **Categories:** add, rename, category image.
- **Couriers:** add couriers, switch one off, and tick the districts each one really delivers to.

## Setup checklist

- Logo: `client/public/logo.png` (transparent PNG, light colours for the green header).
- Product photos: upload in Admin, Products.
- **Couriers (important):** the starter data is a placeholder. CTS, Speed, Smart and Post Office are each set to serve all 28 districts, and every product is set to use all four. Until you edit Admin, Couriers (districts each one really serves) and the couriers on each product, shoppers are shown couriers that may not reach them.
- **Dispatch district:** existing products were seeded as Blantyre, except soursop and nsinjiro (Ntcheu) and cucumbers (Lilongwe). Correct any others in Admin, Products.
- Stock: the starter catalogue uses placeholder stock of 10 (loafers 1). Set real numbers.
- `server/.env`: `SHOP_WHATSAPP`, and optionally `SHOP_PHONE`, `SHOP_EMAIL`, `SHOP_FACEBOOK`, `SHOP_WHATSAPP_GROUP`, `SHOP_TIKTOK`.
- Policy pages (Delivery, Returns, Terms, Privacy) are drafts in `client/src/pages/Info.jsx`. Read and adjust them before launch.

## Upgrading an existing database to dispatch districts and couriers

Run `db/migrations/dispatch_and_couriers.sql` once in phpMyAdmin (SQL tab, halaal_market selected). It adds the courier tables, fills the placeholder couriers above, and renames the old Mzuzu dispatch town to Mzimba (Mzuzu). Nothing is deleted, and running it again does not overwrite your edits. Then run `npm install` again in `server` and `client`.

## Upgrading from the accounts / riders / PayChangu version

- Replace the code, then in `server` and `client` run `npm install` again. Your products, photos and admin login keep working. `server/.env` can drop the `PAYCHANGU_*`, `SMTP_*`, `HUB_CITY`, `DELIVERY_FEE`, `COD_UNLOCK_ORDERS` and `ORDER_NOTIFY_EMAIL` lines; they are ignored.
- The old tables (orders, customers, riders, zones, waitlist, payments) stay in the database untouched. Nothing reads them. To delete them for good, run `db/migrations/drop_unused_tables.sql` in phpMyAdmin. That erases old orders and customers, so back them up first if you want a record.

## Production extras

- Link previews: set `PUBLIC_URL`. Product links shared on Facebook or WhatsApp show the product photo, name and price.
- Meta Pixel: set `VITE_META_PIXEL_ID` in `client/.env` before building. It records page views, add to cart, and a click on Send order on WhatsApp.
- Full SSH/VPS guide (Nginx, HTTPS, PM2, backups, updates): `deploy/DEPLOY.md`.
