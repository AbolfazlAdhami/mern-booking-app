# Backend API Review

**Scope:** `apps/backend/src/**`, shared validation and domain types, and API integration.
**Method:** Static code review of route handlers, auth middleware, Mongoose schemas, uploads, and server startup. No database-backed integration/security tests were run. Findings below are confirmed from source unless labeled as a risk.

## Executive summary

The API has working route organization and core authentication, hotel, booking, and admin flows. The most important release blockers are privilege escalation through registration, modification of moderation fields through hotel create/update, disclosure of non-approved hotel records, and a payment-intent endpoint that hangs indefinitely. Booking payloads also lack validation. The complete current route surface is documented in Swagger UI at `/api-docs` (OpenAPI source: `apps/backend/src/openapi.ts`).

## Findings (priority order)

### Critical — privilege escalation during registration

`POST /api/users/register` validates four fields but passes the entire request body to `new User(req.body)` (`apps/backend/src/routes/users.ts`). The user schema accepts `role`, including `admin`, so a caller may attempt to register as an administrator. The current validator does not reject unknown fields. Construct user records only from an explicit allow-list and enforce the default role server-side.

### High — hotel moderation fields can be client-controlled

`POST /api/my-hotels` initializes the Mongoose document from the entire request body. `PUT /api/my-hotels/:hotelId` removes a few protected properties but leaves fields such as `status` and `rejectionReason` in the object passed to `Object.assign`. A host can potentially set a listing to approved or alter moderation state. Use explicit field allow-lists for both operations and keep workflow fields admin-controlled.

### High — public hotel detail can disclose unapproved listings

`GET /api/hotels/:id` calls `Hotel.findById` without checking `status`, unlike list and search which filter to `approved`. Pending/rejected listings can be returned to unauthenticated callers when their IDs are known. Filter this route to approved records or explicitly authorize the owner/admin exception.

### High — payment-intent handler never responds

`POST /api/hotels/:hotelId/bookings/payment-intent` has an empty async handler. Requests remain open until client/proxy timeout. Implement Stripe intent creation or return an explicit `501` until supported.

### High — booking input is not validated

`POST /api/hotels/:hotelId/bookings` converts unchecked body values with `Number()`/`new Date()` and persists them. Invalid numbers/dates, missing names/email, negative counts, and reversed date ranges can cause server errors or invalid bookings. Add request validation and enforce date/count business rules before persistence.

### Medium — create-hotel validation is incomplete

`packages/shared/src/validation.ts` checks required strings, price, and facilities, but omits counts and star rating. Mongoose-required numeric fields can fail at save time, and accepted numeric ranges are not bounded. Validate integer counts and defined ranges (including price/rating) and return 400 rather than a generic 500.

### Medium — startup does not validate configuration or wait for MongoDB

`src/index.ts` passes an unchecked environment value to `mongoose.connect`, logs a connection rejection, and starts listening immediately. Missing/invalid configuration or a slow DB can make the service appear ready while requests fail. Validate required secrets/connection strings and start listening only once MongoDB is connected (or expose readiness health checks).

### Medium — unbounded access-log storage

Every request reaching the access-log middleware writes an `AccessLog`; the schema has no TTL/retention policy. Collection size and storage costs grow indefinitely. Define retention, TTL/capped storage, or export-and-prune policy.

### Medium — admin endpoints lack pagination and some lifecycle guards

`GET /admin/users` and `/admin/hotels` return full collections. `GET /admin/bookings` loads all hotels and iterates all embedded bookings in application memory. Admins can also demote/delete the last administrator, and deleting a user leaves their hotels/bookings behind. Add pagination, aggregation/indexes as appropriate, last-admin protection, and an explicit deletion/cascade policy.

### Low — inconsistent public error response contract

Route handlers use inconsistent message wording and differ between `message` and `errors` fields. Define a common error schema and centralized error mapping to improve frontend behavior and supportability.

## Positive controls observed

- Authentication tokens are httpOnly cookies; admin middleware re-reads the user role from the database.
- User profile lookup excludes the password field.
- Hotel media has file-count/type limits and image size validation; stored file names use random UUIDs.
- Search/list routes only include approved hotels.
- Admin actions are recorded in audit logs (audit logging failures are swallowed and logged).

## API documentation

- Swagger UI: `GET /api-docs`
- OpenAPI document: `apps/backend/src/openapi.ts`
- Cookie auth is represented as the `auth_token` cookie security scheme. Login/register set it; authenticated endpoints require it.
- The payment-intent route is marked as currently unimplemented. Request/response descriptions reflect the present handlers; verify the OpenAPI document against routes whenever API contracts change.

## Validation status

Run from repository root:

```sh
npm run typecheck
npm run build
```

No automated backend test suite was found during this review. Database-backed endpoint behavior, actual exploitation, production CORS/cookie settings, and deployed secrets were not tested. Do not use seeded demo credentials or local development secrets in production.

## Recommended order of remediation

1. Eliminate registration and hotel mass assignment.
2. Restrict hotel detail visibility to approved listings (with owner/admin policy if needed).
3. End the payment-intent hang with implementation or `501`.
4. Validate booking and hotel numeric input with boundary/business rules.
5. Validate startup configuration and await database readiness.
6. Add log retention, endpoint pagination, and admin lifecycle protections.
7. Add route-level tests for auth, permissions, validation, uploads, and public data visibility.