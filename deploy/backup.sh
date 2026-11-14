#!/usr/bin/env bash
# Nightly backup of the database and uploaded photos. Keeps 14 days.
set -euo pipefail
APP=/var/www/halaal-market
BK=/var/backups/halaal-market
ENVF="$APP/server/.env"
val() { grep -E "^$1=" "$ENVF" | head -1 | cut -d= -f2-; }

DB_HOST=$(val DB_HOST); DB_USER=$(val DB_USER); DB_PASS=$(val DB_PASS); DB_NAME=$(val DB_NAME)
UP=$(val UPLOAD_DIR); UP=${UP:-$APP/server/uploads}

mkdir -p "$BK"
STAMP=$(date +%F-%H%M)
MYSQL_PWD="$DB_PASS" mysqldump -h "${DB_HOST:-localhost}" -u "$DB_USER" --single-transaction "$DB_NAME" | gzip > "$BK/db-$STAMP.sql.gz"
[ -d "$UP" ] && tar -czf "$BK/uploads-$STAMP.tar.gz" -C "$UP" .
find "$BK" -type f -mtime +14 -delete
echo "$(date -Is) backup ok: $STAMP"
