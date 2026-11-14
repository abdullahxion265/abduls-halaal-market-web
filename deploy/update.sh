#!/usr/bin/env bash
# Usage: ./update.sh /tmp/abduls-halaal-market.zip
# Replaces the code, keeps server/.env and uploads, rebuilds the client, reloads the app.
set -euo pipefail
ZIP=${1:?usage: update.sh path/to/zip}
APP=/var/www/halaal-market
TMP=$(mktemp -d)

unzip -q "$ZIP" -d "$TMP"
rsync -a --delete \
  --exclude 'server/.env' --exclude 'server/uploads' \
  --exclude 'node_modules' --exclude 'client/dist' \
  "$TMP"/abduls-halaal-market/ "$APP"/
rm -rf "$TMP"

( cd "$APP/server" && npm install --omit=dev --no-audit --no-fund )
( cd "$APP/client" && npm install --no-audit --no-fund && npm run build )
pm2 reload halaal-market --update-env
echo "Updated. Check: curl -s http://127.0.0.1:5000/api/health"
