#!/bin/bash
set -euo pipefail
test_dir="$(mktemp -d)"
container="mern-booking-flow-check-$(basename "$test_dir")"
backend_pid=""
cleanup() {
  if [ -n "$backend_pid" ]; then kill "$backend_pid" 2>/dev/null || true; fi
  docker stop "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM
docker run --rm --detach --name "$container" --publish 127.0.0.1:27028:27017 mongo:8 >/dev/null
for attempt in {1..20}; do
  if docker exec "$container" mongosh --quiet --eval 'db.adminCommand({ping:1}).ok' >/dev/null 2>&1; then break; fi
  sleep 1
done
export MONGODB_CONNECTION_STRING=mongodb://127.0.0.1:27028/booking-flow
export PUBLIC_BASE_URL=http://127.0.0.1:4180
export JWT_SECRET_KEY=local-isolated-booking-flow-check
export NODE_ENV=development
export PORT=4180
export FRONTEND_URL=http://127.0.0.1:4180
export SMTP_HOST=
export SMTP_USER=
export SMTP_PASSWORD=
export MAIL_FROM=
export MAIL_OUTBOX_DIR="$test_dir/mail"
VITE_API_URL= NODE_ENV=production npm run build
node apps/backend/dist/scripts/seed.js
docker exec "$container" mongosh booking-flow --quiet --eval 'db.users.updateOne({email:"demo@booking.dev"},{$set:{role:"admin"}})' >/dev/null
node apps/backend/dist/server.js > "$test_dir/backend.log" 2>&1 &
backend_pid=$!
for attempt in {1..20}; do
  if curl --silent --fail http://127.0.0.1:4180/search >/dev/null; then break; fi
  sleep 1
done
node scripts/tests/booking-flow.mjs
node scripts/tests/account-flow.mjs
node scripts/tests/favorites-flow.mjs

node scripts/tests/inventory-admin-flow.mjs
