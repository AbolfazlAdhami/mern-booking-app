# Docker deployment

This app uses mock payments only. No payment-provider credentials are needed.

## Prepare

From the repository root, with Docker Engine and Compose installed:

```sh
node deploy/init.mjs
```

This creates gitignored random database/JWT secrets and `.env.production` without
overwriting existing secrets. The host `secrets` directory is private (0700);
files are readable inside containers for the unprivileged application user.
Do not commit, publish, or copy these files into the Docker image.

## Local smoke test

```sh
docker compose --env-file .env.production -f compose.production.yml up -d --build
curl --fail http://localhost:8080/api/health
```

The local application is bound to loopback. MongoDB has no published port.
Production cookies require HTTPS; use the HTTPS setup below for a public site.
No demo users or hotel fixtures are installed automatically.

For an automated deployment check using a separate, disposable database and
uploads volume:

```sh
docker build -t mern-booking-app:deployment-check .
node scripts/tests/docker-smoke.mjs
```

This verifies administrator setup, mock booking, saved hotels, image uploads,
and persistence after an application restart, then removes only its test stack.

Create an administrator using environment variables supplied privately to the
command (for example, export them from a password manager or a secure shell):

```sh
docker compose --env-file .env.production -f compose.production.yml exec \
  -e ADMIN_EMAIL -e ADMIN_PASSWORD app node apps/backend/dist/scripts/create-admin.js
```

The command creates a new administrator or promotes an existing matching account;
it does not reset an existing account's password. Remove the bootstrap variables
from your shell after use. Passwords are never printed by the command.

## Public HTTPS deployment

Copy the repository to your server and run the prepare step there. In
`.env.production`, set `PUBLIC_ORIGIN=https://your-domain.example` and
`SITE_ADDRESS=your-domain.example`. Point the domain to your server and allow
inbound ports 80 and 443. Then start the HTTPS profile:

```sh
docker compose --env-file .env.production -f compose.production.yml --profile https up -d --build
```

[Caddy obtains and renews HTTPS certificates](https://caddyserver.com/docs/automatic-https)
and proxies to the application. The same image serves the frontend and API;
there is no separate API URL to compile into the browser bundle.

For password-reset email, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `MAIL_FROM`,
and put the SMTP password in `secrets/smtp_password`. `FRONTEND_URL` derives from
`PUBLIC_ORIGIN`. Production does not use a local email outbox.

Application and database health checks control startup order using
[Compose service health dependencies](https://docs.docker.com/compose/how-tos/startup-order/).
The health endpoint returns no credentials. Pending bookings are expired on
startup, every minute, and when reservation management is read.

## Persistence and recovery

MongoDB and uploads use named volumes. Ordinary `docker compose down` preserves
them. Do not use `down -v` on a live deployment. Back up **both** MongoDB and the
uploads volume; retain the database password and JWT secret privately. Rotate
secrets deliberately: changing the MongoDB initialization password does not
change an existing database's password.

Example database backup (credentials are read inside the database container):

```sh
mkdir -p backups
chmod 700 backups
docker compose --env-file .env.production -f compose.production.yml exec -T mongo \
  sh -c 'mongodump --username booking --password "$(cat /run/secrets/mongo_password)" --authenticationDatabase admin --archive --gzip' \
  > backups/database.archive.gz
```

Use your volume backup tooling for uploads and test restoration before launch.
Update the app by rebuilding and restarting the app service; volumes remain in
place. Keep `.env.production` and secret files on the server, outside source
control. The image contains no `.env`, reset-email outbox, or demo data.
