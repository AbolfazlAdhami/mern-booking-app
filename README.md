# MernBooking

A hotel booking app for guests, hosts, and administrators. Guests can search live
room availability, save hotels, and request a stay with a simulated payment.
Hosts manage listings, rooms, rates, blocked dates, photos, and reservation
decisions. Administrators review listings and reservations. Payments are mock
payments; no real charge is made.

## Screenshots

| Discover hotels | Sign in |
| --- | --- |
| ![Hotel search and destinations](images/3.png) | ![Member sign-in page](images/2.png) |

![Upcoming and past bookings with status filters](images/1.png)

These are desktop screenshots. The interface also adapts to smaller screens.

## Try it with Docker

From the repository root, with Docker running:

```bash
node deploy/init.mjs
docker compose --env-file .env.production -f compose.production.yml up -d --build
```

Open [http://localhost:8080](http://localhost:8080). The database starts empty.
To add eight clearly marked demo properties, photos, room types, and four demo
accounts, follow [the optional production demo seed steps](deploy/README.md#optional-demo-data).
The seed asks you to provide a private password and preserves existing records
when rerun. Docker volumes hold the database and uploaded photos between normal
restarts. For a public server and HTTPS, use the [deployment guide](deploy/README.md).

## Product guide

See [guest, host, and administrator workflows](docs/PRODUCT_GUIDE.md) for what
each role can do and the booking rules. The frontend workspace has its own
[development guide](apps/frontend/README.md).

MernBooking is organized as an npm workspaces monorepo.

## Structure

```
.
├── apps/
│   ├── backend/     # Express + TypeScript + MongoDB API
│   └── frontend/    # Vite + React + TypeScript SPA
├── packages/
│   └── shared/      # @mern-booking/shared: types, validation, search utils
├── data/            # seed data
├── images/          # app screenshots for documentation
├── deploy/          # Docker and server deployment guide
├── docs/            # product and technical review notes
└── package.json     # workspace root
```

## Requirements

- Node.js >= 20 (Node 24 recommended)
- npm >= 10
- A MongoDB connection string

## Setup

Install every workspace's dependencies from the repository root:

```bash
npm install
```

Environment files are not committed:

- `.env` — MongoDB container credentials (see `.env.example`)
- `apps/backend/.env`
- `apps/frontend/.env`

## Commands

Run from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start backend and frontend together |
| `npm run dev:backend` | Start only the API (port 8000) |
| `npm run dev:frontend` | Start only the web app (port 3000) |
| `npm run build` | Build backend, then frontend |
| `npm start` | Run the built backend (serves `apps/frontend/dist`) |
| `npm run typecheck` | Type-check every workspace |
| `npm run lint` | Lint the frontend |
| `npm run db:up` | Start MongoDB in Docker |
| `npm run db:down` | Stop MongoDB |
| `npm run db:logs` | Follow MongoDB logs |
| `npm run db:reset` | Delete the database volume and start fresh |

## Database (Docker)

MongoDB runs in a container defined by `docker-compose.yml`:

```bash
npm run db:up
```

The database requires authentication. Credentials live in the root `.env`
(`MONGO_ROOT_USERNAME` / `MONGO_ROOT_PASSWORD`), which Compose reads
automatically. With the defaults in `.env.example`, the connection string is:

```
mongodb://abolfazl:abolfazl%21123@127.0.0.1:27017/mern-booking?authSource=admin
```

That is exactly what `apps/backend/.env` contains. The password is URL-encoded
(`!` → `%21`) and `authSource=admin` is required because the user is created in
the `admin` database. Data is persisted in the `mongo-data` Docker volume, so
stopping the container keeps your data.

The root user is only created when the volume is empty. If you change the
credentials later, recreate the volume with `npm run db:reset` and run
`npm run db:seed` again.

Start Docker Desktop (or another Docker daemon) before running these commands.

## Seed data

`data/test-users.json` and `data/test-hotels.json` hold demo accounts and
hotels. Seed them into the running database with:

```bash
npm run db:seed
```

The script is idempotent: users are matched by email, hotels by owner + name,
and re-running it updates the demo records instead of duplicating them. It also
copies the photos from `data/hotel_images/` into `apps/backend/uploads/images/seed/`
so the hotels render with local images. Only `data/hotel_images/` is committed;
the copies under `uploads/` are gitignored.

Demo accounts (all use the same password):

| Email | Name |
| --- | --- |
| `demo@booking.dev` | Demo Host |
| `sara@booking.dev` | Sara Ahmadi |
| `alex@booking.dev` | Alex Carter |
| `mina@booking.dev` | Mina Lee |

Password: `Password123!`

## File uploads

Hotel images and videos are stored on local disk under `apps/backend/uploads/`
(gitignored) and served by Express at `/uploads/...`.

`POST /api/my-hotels` and `PUT /api/my-hotels/:hotelId` are `multipart/form-data`
and accept:

| Field | Max files | Limits |
| --- | --- | --- |
| `imageFiles` | 6 | JPEG, PNG, WebP, GIF, AVIF · 5 MB each |
| `videoFiles` | 3 | MP4, WebM, MOV, OGG · 50 MB each |

The saved URLs are returned in `imageUrls` and `videoUrls`. URLs use
`PUBLIC_BASE_URL` (default `http://localhost:8000`), so set it when deploying.

Multipart fields arrive as strings. `facilities` can be sent as a JSON array
string (`'["WiFi","Pool"]'`) or a comma-separated list, and numeric fields are
coerced automatically.

## Workspaces

Each app is a workspace with its own `package.json`:

- `@mern-booking/backend`
- `@mern-booking/frontend`
- `@mern-booking/shared`

Target a single workspace directly with npm:

```bash
npm run <script> -w @mern-booking/backend
```

## Shared package

`packages/shared` owns the domain types, `express-validator` rules, and search
query builder used by both apps:

```ts
import { createHotelValidation, constructSearchQuery } from "@mern-booking/shared";
import type { HotelType } from "@mern-booking/shared";
```

It compiles to `dist/`, so build it once after cloning or when its source changes:

```bash
npm run build -w @mern-booking/shared
```

`npm run dev`, `npm run dev:backend`, `npm run build`, and `npm run typecheck`
already build it first, so in practice you only need the command above after
pulling changes.

## Booking flow regression checks

With Docker running, execute `bash scripts/tests/run-booking-flow.sh` from the
repository root. This builds the app and runs API checks against a temporary
MongoDB container on port 27028 and API on port 4180. The container is removed
when the checks finish; the development database is not used.

Checks cover hotel validation, room capacity changes racing with reservations,
adjacent stays, payment decline and retries, expired quotes, price changes,
quote refresh, cancellation, refunds, and approval. These are API checks;
browser interactions are not automated by this script.

## Host reservations

Signed-in hosts can open **Reservations** (`/host-bookings`) or use the
Reservations link on a hotel in **My Hotels**. Filter by hotel and booking
status, approve pending requests, or reject them with an optional reason.
Rejection releases inventory and refunds the mock payment. Guests see their
updated booking status and rejection reason in **My Bookings**.

The API lists reservations at `GET /api/my-hotels/bookings` (optional `status`
and `hotelId` filters). Decisions use
`PATCH /api/my-hotels/:hotelId/bookings/:bookingId/approve` or `/reject`.
Every decision checks hotel ownership and the pending status atomically;
admins retain their existing review endpoints. The booking regression script
also checks host ownership, refunds, and competing host/admin decisions.

## Hotel photos and review resubmission

The hotel editor previews existing and newly selected photos. Use the arrow
buttons to reorder photos, **Make cover** to move a photo first, and **Remove**
to remove it from the listing. Save to apply changes or reset photo changes
before saving. Removed photos are detached from the listing; existing files
are retained because seed and legacy uploads may be shared.

For API updates, `photoOrder` is a JSON array of existing photo URLs and
`new:0`, `new:1`, etc., referencing the accompanying `imageFiles` in upload
order. Include `originalPhotoUrls`, the original URL array, to detect stale
edits. Omitted photos are removed; all uploaded photos must appear exactly
once. Without `photoOrder`, uploads append as before.

Rejected hotels show **Resubmit for review** in My Hotels. Save any corrections
first, then resubmit. `PATCH /api/my-hotels/:hotelId/resubmit` only accepts owned,
rejected hotels, returns them to pending, and clears the old rejection reason.
Admin approval is still required for public visibility.

Hotel details display photos in cover order with swipe scrolling, thumbnails,
previous/next controls, arrow-key navigation, and a full-size viewer that closes
with Escape. Empty collections display a placeholder. The regression script
covers photo references, stale edits, uploads/removal, ownership and resubmission.

## Booking history and details

**My Bookings** offers Upcoming, Past, and All stays, plus a status filter.
Upcoming includes ongoing stays; bookings move to Past on the checkout date,
using the guest's local calendar date. Cancelled and rejected requests remain
under their original travel dates. Filters are preserved in the URL and when
returning from a booking details page.

Every booking has a stable reference: `MB-` followed by its full uppercase ID.
References are derived from existing IDs, so older reservations work without
migration. The host reservations view uses the same reference.

`/my-bookings/:hotelId/:bookingId` shows the itinerary, guest contact, recorded
mock payment, status/rejection reason, reference copying, and cancellation with
confirmation. Prices come from the original payment record; legacy reservations
without payments show a fallback. Details remain available if a property is
hidden from public search. `GET /api/my-bookings/:hotelId/:bookingId` requires
the signed-in guest to own the booking and excludes other guests' reservations.

## Account settings and password recovery

Open **Account** in the header to edit your name, email, and profile photo.
Changing a sign-in email requires the current password and signs out other
sessions. Existing booking guest details are preserved. Email addresses are
normalized and uniquely indexed without case sensitivity; resolve duplicate
legacy addresses before deploying if your database contains them.

Changing a password requires the current password and matching new passwords.
Passwords use at least 8 characters and at most 72 UTF-8 bytes. Successful
changes sign out all devices and invalidate outstanding reset links. Legacy
sessions remain valid until a password or sign-in email changes.

**Forgot password?** on the sign-in page sends a single-use link that expires
after 30 minutes. Known and unknown accounts receive the same response, requests
are rate limited, and resends have a one-minute per-account cooldown. Only token
hashes are stored in MongoDB. Reset tokens use URL fragments, so they are not
included in HTTP access logs. Resetting a password also signs out all devices.

For production delivery, set `SMTP_HOST`, `SMTP_PORT` (587 for STARTTLS, 465 for
implicit TLS), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, and an HTTPS
`FRONTEND_URL`. TLS is required for production SMTP. With no SMTP configured in
development, messages are written to `apps/backend/.local/mail/*.json`, or
`MAIL_OUTBOX_DIR`. Open the link in the message's text to test recovery; this
private, gitignored directory is never served by the app. Production never falls
back to the development outbox and reports recovery unavailable if SMTP is not
configured. Email delivery failures are logged without tokens.

The account APIs are `PATCH /api/users/me`, `POST /api/users/me/password`,
`POST /api/auth/forgot-password`, and `POST /api/auth/reset-password`. Password
forms submit `newPassword` and `confirmPassword`; password changes also require
`currentPassword`. Authenticated requests check a session version in MongoDB,
so old tokens cannot be used after credential changes. Per-IP request limits
are process-local; use shared gateway limits when running multiple API instances.

`bash scripts/tests/run-booking-flow.sh` also runs `account-flow.mjs`, testing
profile ownership/validation, duplicate emails, password changes, reset expiry
and reuse, concurrent reset attempts, session revocation, and a local SMTP
capture server. Tests explicitly disable external SMTP delivery and use a
private temporary mail outbox. Backend builds clean old compiled files before
compiling, preventing renamed middleware from shadowing current code.

## Saved hotels

Tap a heart on the home page, search results, or a hotel details page to save or
unsave a hotel. Guests are sent to sign in and returned to the page they came
from. Open **Favorites** in the header to browse or search saved stays by name
and destination. The collection follows the account across devices, with the
most recently saved hotel first. Saving does not reserve a room.

Favorites are stored privately on the user record. Only approved hotel details
are shown; hidden or deleted listings appear as unavailable entries that can
still be removed. Existing accounts start with an empty collection. Signing
in, registering, and signing out clear client account caches so one account's
favorites cannot appear in another account's session.

The API uses `GET /api/users/me/favorites` and
`PUT` / `DELETE /api/users/me/favorites/:hotelId`. Saves and removals are atomic
and idempotent. GET returns `hotels`, `savedHotelIds`, and
`unavailableHotelIds`; hotel booking data is excluded. Endpoints derive the
user from the session and never accept a target user ID from the client.
The favorites list uses private, non-cacheable HTTP headers. The regression script also
runs `favorites-flow.mjs` for ownership, persistence, duplicate/concurrent saves,
unavailable listings, legacy accounts, removals, and direct page reloads.

## Booking rules and host inventory

Payments remain mocked throughout the app. Booking dates use UTC: new stays
cannot begin before today, and cancellation is allowed before check-in day.
Pending requests expire after 24 hours or at the end of check-in day, whichever
comes first. Expired requests release inventory and refund mock payments. A
worker runs on startup and every minute; availability immediately excludes
expired holds, and reservation views also reconcile their status.

Hosts can open **Inventory & rates** from My Hotels to pause/resume a listing,
configure up to 20 room types with independent counts/rates/guest capacities,
and block date ranges for all rooms or one type. Blocks have exclusive end
dates. Pauses and blocks stop new bookings without cancelling existing ones.
Every inventory save uses an inventory version and atomic per-type capacity
checks to prevent stale saves or reductions below active bookings. Legacy
reservations use the `standard` room type; keep enough Standard rooms while
those reservations are active. Historical reservations retain their booked
room name/rate and mock payment. Existing listings work without migration.

Guests choose their room type on hotel details/checkout. Search checks remaining
capacity for rooms that fit the party and price filter. Mock quotes are bound
to the room type/rate; changes to rates, blocks, pause state, or capacity are
rechecked atomically at submission. An expired quote cannot create a new
booking, but a signed retry for an existing booking returns that record.

Admins have detailed property review pages with photos, description, amenities,
owner contact, room types/rates, pause state and custom rejection feedback.
The dashboard adds status/role filters, literal search, booking reference search,
pagination and activity history. Decisions carry an expected status so a stale
review cannot overwrite a newer decision. API list requests with `page` return
`{ data, pagination }`; legacy unpaged calls return arrays (up to 200 records).

The regression runner now also exercises `inventory-admin-flow.mjs` for booking
rules, expired/refunded holds, room-type capacity, quotes, pause/block behavior,
admin filters/reviews and health checks.

## Docker deployment

For a populated Docker demo, export a private `SEED_DEMO_PASSWORD` and run
`npm run db:seed:production`. Its preseed step prepares configuration and builds
the image. It adds demo hotels, photos and accounts without overwriting existing
data. See [optional demo data](deploy/README.md#optional-demo-data) for login and
server instructions. Use this command instead of the development seed in production.

See [deploy/README.md](deploy/README.md) for private secret setup, building,
health checks, administrator creation, persistent storage, HTTPS with Caddy,
and backup guidance. Production does not automatically install demo accounts.
The application serves its frontend and API together and uses mock payments.
