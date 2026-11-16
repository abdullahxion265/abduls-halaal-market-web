# Deploy on your own server (Ubuntu 22.04 or 24.04, over SSH)

One Node process serves the API, the uploaded photos and the website. Nginx sits in front for HTTPS.
App folder used below: `/var/www/halaal-market`. Replace `example.com` with your domain and point its DNS A record at the server first.

## 1. Upload (from PowerShell on your PC)

```
scp abduls-halaal-market.zip youruser@SERVER_IP:/tmp/
ssh youruser@SERVER_IP
```

## 2. Server packages (once)

```
sudo apt update && sudo apt install -y nginx mariadb-server unzip rsync
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
sudo mysql_secure_installation
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

## 3. Code

```
sudo mkdir -p /var/www/halaal-market /var/lib/halaal-market/uploads
sudo chown -R $USER:$USER /var/www/halaal-market /var/lib/halaal-market
unzip -q /tmp/abduls-halaal-market.zip -d /tmp/ahm
cp -r /tmp/ahm/abduls-halaal-market/. /var/www/halaal-market/
cd /var/www/halaal-market
```

## 4. Database (first deploy only: schema.sql wipes everything)

```
sudo mysql < db/schema.sql
sudo mysql -e "CREATE USER 'halaal'@'localhost' IDENTIFIED BY 'CHOOSE_A_STRONG_PASSWORD'; GRANT ALL PRIVILEGES ON halaal_market.* TO 'halaal'@'localhost'; FLUSH PRIVILEGES;"
```

## 5. Configure

```
cd server
cp .env.example .env
nano .env
```
Set at least:
```
DB_USER=halaal
DB_PASS=CHOOSE_A_STRONG_PASSWORD
JWT_SECRET=<node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
PUBLIC_URL=https://example.com
TRUST_PROXY=1
UPLOAD_DIR=/var/lib/halaal-market/uploads
CORS_ORIGIN=
PAYCHANGU_SECRET_KEY=<your PayChangu secret key, test key first>
```
Also fill SMTP_*, SHOP_WHATSAPP and the SHOP_* contact lines when you have them. Leave `VITE_API_URL` empty for the client (same origin).

Optional Meta Pixel: put `VITE_META_PIXEL_ID=your_pixel_id` in `client/.env` before building.

## 6. Install, build, create your admin login

```
npm install --omit=dev
npm run create-admin -- you@example.com "a password of 10 or more characters"
cd ../client && npm install && npm run build
```

## 6b. First riders, delivery area, PayChangu

After the app is running (step 7): sign in at `https://example.com/admin`, then
- Areas: open Machinjiri, set the real map centre and radius, save.
- Riders: add your rider(s). They sign in at `https://example.com/rider` on their phone and must allow location access (the page needs HTTPS, which step 8 sets up).
- PayChangu: with the test key, place an order as a customer, pick it up as the rider, press Pay now, and complete the test payment. The order must flip to Paid. Then switch `PAYCHANGU_SECRET_KEY` to the live key and run `pm2 reload halaal-market --update-env`.
- PayChangu must be able to reach `https://example.com/api/payments/paychangu/callback` (a public https address). It cannot reach localhost.

## 7. Run it with PM2

```
cd /var/www/halaal-market
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup        # run the sudo command it prints, so the app starts on reboot
curl -s http://127.0.0.1:5000/api/health
```

## 8. Nginx and HTTPS

```
sudo cp deploy/nginx.conf /etc/nginx/sites-available/halaal-market
sudo nano /etc/nginx/sites-available/halaal-market     # set your domain
sudo ln -s /etc/nginx/sites-available/halaal-market /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com
```

## 9. Backups

```
sudo mkdir -p /var/backups/halaal-market && sudo chown $USER /var/backups/halaal-market
crontab -e
```
Add:
```
0 2 * * * /var/www/halaal-market/deploy/backup.sh >> /var/log/halaal-backup.log 2>&1
```
This keeps 14 days on the same server. A backup on the same disk does not survive losing the server, so also copy `/var/backups/halaal-market` somewhere else regularly (your PC with `scp -r`, or rclone to cloud storage).

Restore:
```
gunzip < db-YYYY-MM-DD-HHMM.sql.gz | mysql -u halaal -p halaal_market
tar -xzf uploads-YYYY-MM-DD-HHMM.tar.gz -C /var/lib/halaal-market/uploads
```

## 10. Logs

```
pm2 logs halaal-market          # live
pm2 install pm2-logrotate       # stops logs filling the disk
sudo tail -f /var/log/nginx/error.log
```
Every 500 error is logged with the request method and URL.

## Updating later

From PowerShell: `scp abduls-halaal-market.zip youruser@SERVER_IP:/tmp/`
On the server: `/var/www/halaal-market/deploy/update.sh /tmp/abduls-halaal-market.zip`
Your `.env` and uploaded photos are kept. If a new version needs a database change, it ships as a file in `db/migrations`; run it with `sudo mysql halaal_market < db/migrations/<file>.sql`.

## Check it worked

- `https://example.com/api/health` returns `{"ok":true}`
- `https://example.com/robots.txt` and `/sitemap.xml` load
- Paste a product link into the Facebook Sharing Debugger (developers.facebook.com/tools/debug) to see the preview card; press "Scrape Again" after changing a product's photo or text.
- SSH hygiene: keys only, no root login, no password login (`PasswordAuthentication no` in `/etc/ssh/sshd_config`).
