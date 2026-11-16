# Abdul's Halaal Market

Online shop with customer accounts, rider delivery in open areas, live map tracking, PayChangu payments and an admin panel.
React + Vite + Tailwind (client), Express + MySQL (server), SQL schema and seed (db). Maps: Leaflet with free OpenStreetMap tiles.

## Run locally (XAMPP)

1. Start MySQL in XAMPP.
2. Import `db/schema.sql` in phpMyAdmin (Import tab). It resets the database, so run it on first setup only. (Upgrading an existing shop: see "Upgrading" below.)
3. Server:
   ```
   cd server
   copy .env.example .env
   ```
   Open `server/.env` and set `JWT_SECRET` (the server will not start without it):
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

## How the shop works

- **Who can order online:** signed-in customers whose delivery pin is inside an open delivery area, for products kept in Blantyre (`HUB_CITY`). Everyone else (guests, people outside the areas, items kept elsewhere) sees **Book on WhatsApp** on every product, which opens WhatsApp to 0990852332 (`SHOP_WHATSAPP`) with the product filled in.
- **Delivery areas:** Admin, Areas. Machinjiri is open. Chilobwe, Manase, Chileka and Area 25 (Lilongwe) are ready to switch on. Each area is a map circle (centre and radius). **Machinjiri's centre is an approximate guess: open Admin, Areas, Machinjiri and set the real centre and radius before real customers order.** Switching an area on emails waitlist people who gave an email; for the rest, use the Waitlist page to message them on WhatsApp. A notice bar on every page tells visitors which areas are open and which are coming.
- **Registration:** name, phone, optional email, password, area, address and landmark. People in an area that is not open yet join the waitlist instead. The exact delivery pin is set on the map at checkout and can be saved as the default.
- **An order:** the customer pins the delivery spot, places the order, and pays nothing yet. The order waits for a rider.
- **Riders:** add riders in Admin, Riders. They sign in at `/rider` on their phone, see the nearest waiting orders (list or map, nearest first, from their GPS), and tap Pick up. Waiting orders show only the area and pin; the customer's name, phone and address appear once the rider has taken the order. While a rider carries parcels, their position is sent to the shop every 12 seconds and shown to the buyer on the order page.
- **Payment, "cash first, delivery second":** once a rider has picked the parcel up, the buyer gets a **Pay now** button (PayChangu: mobile money or card). The rider's Parcel delivered button stays locked until the order shows Paid.
- **Cash on delivery** unlocks after `COD_UNLOCK_ORDERS` (3) completed, paid orders. The rider confirms the cash they collected.
- **Completed:** an order is completed only when the rider and the buyer have both pressed Parcel delivered.
- **Delivery fee:** `DELIVERY_FEE` (0 for now), added to every order total.
- **Limits:** one customer can have at most 3 open orders at once; a rider cannot be double-booked on the same order (two riders tapping Pick up at once is handled).
- **Accounts:** order history with Order again, saved address and pin, wishlist saved to the account, and a progress bar towards cash on delivery.

## PayChangu

All PayChangu code is in `server/paychangu.js` (hosted checkout: `POST /payment` and `GET /verify-payment/{tx_ref}`) and `server/payments.js`.

1. Put your secret key in `server/.env` as `PAYCHANGU_SECRET_KEY`. Use the **test** key first.
2. The server never trusts a browser or webhook saying "paid". It takes the transaction reference and asks PayChangu directly, and only marks the order paid when PayChangu confirms the full amount in MWK.
3. In production set `PUBLIC_URL` to your https address. PayChangu calls `PUBLIC_URL/api/payments/paychangu/callback` after a payment, and returns the customer to `PUBLIC_URL/orders/<id>?paid=1`. On localhost the callback cannot reach you, but the return page still verifies the payment.
4. **This integration was written without opening PayChangu's documentation. Before going live, compare `server/paychangu.js` with https://developer.paychangu.com/docs (endpoint paths, field names, response shape) and make one test payment with the test key.**

## Admin panel (`/admin`)

Orders (status, payment, rider, timestamps, delivery pin link), Products and Categories (photos, options, stock), Areas (map editor), Riders, Waitlist, Customers.
Forgotten customer password: `npm run reset-customer -- 0999123456 "new password"` on the server, then send it to them on WhatsApp.

## Your setup checklist

- Logo: `client/public/logo.png` (transparent PNG, light colours for the green header).
- Product photos: upload them in the admin panel (Products, open a product, Add photo).
- Stock: the starter catalogue uses placeholder stock numbers. Set real stock in the admin panel before you go live.
- Machinjiri map centre and radius: Admin, Areas.
- `PAYCHANGU_SECRET_KEY`, `SHOP_PHONE`, `SHOP_EMAIL`, `SMTP_*` in `server/.env`.
- Policy pages (Delivery, Returns, Terms, Privacy) are drafts in `client/src/pages/Info.jsx`. Review them before launch.

## Upgrading an existing shop (keeps products, photos and orders)

Run these in phpMyAdmin (SQL tab, `halaal_market` selected), in order, only the ones you have not run yet:
1. `db/migrations/phase3.sql` (admin panel tables)
2. `db/migrations/batch1.sql`
3. `db/migrations/phase5.sql` (accounts, areas, riders, payments). Old orders are kept: delivered becomes completed, other in-progress states become "with a rider" (open them in the admin and press Waiting for a rider if one is stuck).
4. `db/migrations/seed_products.sql` only if you want the starter catalogue loaded.

Then add the new lines from `server/.env.example` to your `server/.env`, run `npm install` in `server` and `client`, and restart.
The old manual mobile-money reference flow, the Track Order page and the unpaid-order auto-cancel job were removed.

## Production extras

- Link previews: set `PUBLIC_URL`. Product links shared on Facebook or WhatsApp show the product photo, name and price.
- Meta Pixel: set `VITE_META_PIXEL_ID` in `client/.env` before building.
- Maps and "Use my location" need HTTPS in production (the deploy guide sets that up).
- OpenStreetMap's free tile servers are fine for a small shop. If map traffic grows, switch `TILE_URL` in `client/src/maps/common.js` to a tile provider.

## Deploy

Full SSH/VPS guide (Nginx, HTTPS, PM2, backups, updates): `deploy/DEPLOY.md`.
