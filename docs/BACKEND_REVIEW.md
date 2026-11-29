# Backend Review — Probable Bugs & Risks

Scope: `apps/backend/src/**` plus shared types/validation/utils in `packages/shared`.
Generated from a static review of the codebase. Items are grouped by severity.

## Critical

### 1. Mass assignment on hotel create/update (`apps/backend/src/routes/my-hotels.ts`)
- `POST /api/my-hotels`: `const newHotel: HotelType = req.body;` copies the entire body, so a client can set `status`, `userId`, `_id`, `bookings`, `lastUpdated`, etc.
- `PUT /api/my-hotels/:hotelId`: `Object.assign(hotel, updates, ...)` where `updates = { ...req.body }` (only `_id`, `userId`, `bookings`, `imageUrls`, `videoUrls` are deleted). `status` and `rejectionReason` remain injectable, letting a host approve/reject their own hotel.
- **Fix:** build the document from an explicit allow-list of fields.

### 2. Mass assignment on user registration (`apps/backend/src/routes/users.ts`, `auth.ts`)
- `new User(req.body)` in both `POST /api/users/register` and (indirectly) any path that constructs from body. A client can register with `role: "admin"`.
- **Fix:** whitelist `firstName, lastName, email, password` when constructing the user.

### 3. Hotel `GET /:id` leaks non-approved hotels (`apps/backend/src/routes/hotels.ts`)
- Returns any hotel (pending/rejected) to unauthenticated callers.
- **Fix:** filter by `status: "approved"` unless the caller is the owner or an admin.

## High

### 4. Empty `payment-intent` stub hangs the request (`apps/backend/src/routes/hotels.ts`)
- `router.post("/:hotelId/bookings/payment-intent", verifyToken, async (_req, _res) => {})` never sends a response → client waits until timeout.
- **Fix:** return `501 Not Implemented` (or remove the route).

### 5. Booking creation lacks validation (`apps/backend/src/routes/hotels.ts`)
- `firstName`, `lastName`, `email`, dates, counts are taken from `req.body` without validation; `Number(NaN)` can be persisted; `checkIn`/`checkOut` are not checked for order or validity.
- **Fix:** add an `express-validator` chain and reject invalid input with 400.

### 6. `my-booking.ts` returns Mongoose documents as `HotelType` (`apps/backend/src/routes/my-booking.ts`)
- `hotel.toObject()` keeps `_id` as `ObjectId` and dates as `Date`; the declared `HotelType` expects `string`/`Date`. Frontend may receive ObjectIds.
- Also `Hotel.find({ bookings: { $elemMatch: { userId } } })` plus client-side filter; works but inefficient.
- **Fix:** map to plain objects with stringified `_id`s, or add a transform.

### 7. Access log runs for every request including static assets? (`apps/backend/src/index.ts`)
- The access-log middleware is registered after `/uploads` static, so uploads are not logged, but all API routes are. Volume can grow unbounded — no TTL index on `AccessLog`.
- **Fix:** add a TTL index (`expireAfterSeconds`) or cap collection size.

### 8. No graceful handling of missing env vars
- `JWT_SECRET_KEY`, `MONGODB_CONNECTION_STRING` are cast with `as string`. If unset, `jwt.sign` throws at runtime and `mongoose.connect` receives `undefined`.
- **Fix:** validate required env vars at startup and fail fast.

## Medium

### 9. `constructSearchQuery` ignores `queryParams.stars` type mismatch risk (`packages/shared/src/utils.ts`)
- Fixed earlier; still `req.query` is cast `as unknown as HotelSearchQuery`. Parsed query values can be `ParsedQs` objects; `toArray` handles arrays/strings but not objects. Could produce `[object Object]` in regex. Low probability.
- **Fix:** coerce values with `String()` before use.

### 10. `maxPrice`/`starRating` validation missing in `createHotelValidation` (`packages/shared/src/validation.ts`)
- `adultCount`, `childCount`, `starRating` are not validated; missing values become `NaN` in the DB (required field → 500).
- **Fix:** add `body(...).isInt(...)` rules.

### 11. Hotel `GET /:id` returns non-approved hotels
- Same as #3 but for single fetch.

### 12. Booking approval mutates nested subdocument without re-validation
- `booking.status = "approved"` then `hotel.save()`; if save fails mid-way, partial state. Acceptable for Mongo single doc.

### 13. `admin.ts` unused imports
- `AuditLogType`, `AccessLog` imported but `AccessLog`/`AuditLogType` not used in that file. Harmless but noisy.

### 14. `admin.ts` `GET /bookings` loads all hotels into memory
- O(n) over all hotels; fine for small datasets, scalability concern.

### 15. `admin.ts` delete user doesn't cascade
- Deleting a user leaves their hotels and bookings orphaned.

### 16. `admin.ts` can lock out all admins
- Demoting/deleting the last admin is allowed. Consider guarding.

### 17. `my-hotels.ts` PUT appends media forever
- No way to remove an image/video; only append. Also status stays `approved` after edit (policy decision).

### 18. `validateImageSizes` runs after multer wrote files to disk
- Oversized images are written then deleted; acceptable but wasteful.

### 19. `uploader.ts` `UPLOAD_DIR` assumes `__dirname` layout
- Works for `src/lib` and `dist/lib`; if file moves, breaks. Documented.

### 20. `seed.ts` overwrites user passwords on every run
- `User.updateOne({email}, {$set: fields})` resets password to the seed hash. Fine for dev, risky if run in prod.

### 21. `seed.ts` uses `setDefaultsOnInsert` with `$set` including status
- `$set` overrides defaults; okay. But `status: "approved"` forced for all seeded hotels.

## Low

### 22. Inconsistent error messages
- Mix of `"Something went wrong"`, `"Something went Wrong! try later."`, `"Somethings went wrong!"`. Cosmetic.

### 23. `auth.ts` `validate-token` returns only `userId`
- Frontend admin check uses `/users/me` instead; okay.

### 24. No rate limiting / helmet
- Production hardening, not a bug.

### 25. `mongoose.connect` not awaited
- Server starts before DB is ready; early requests fail.

### 26. `AccessLog` records `userId` only on authenticated routes
- Public routes log `undefined`. Fine.

### 27. `AccessLog.ip` may be `::1`/`::ffff:127.0.0.1`
- Normalization not applied.

### 28. CORS origin from env with no fallback
- If `FRONTEND_URL` unset, CORS blocks everything.

### 29. `express.static` for frontend dist registered before API routes
- A file in `dist` matching `/api/...` could shadow an endpoint. Unlikely.

### 30. `Hotel.imageUrls` required array allows empty array
- Mongoose array `required` only checks presence, not length. Empty arrays pass.

## Suggested priority fixes

1. Whitelist fields in `register`, `POST /my-hotels`, `PUT /my-hotels` (security).
2. Make `payment-intent` return 501 or implement it.
3. Add validation for booking creation and hotel numeric fields.
4. Restrict `GET /hotels/:id` to approved (or owner/admin).
5. Add TTL index on `AccessLog`.
6. Validate required env vars at startup.
7. Make `my-booking.ts` return plain objects with string `_id`s.
8. Guard admin self-demotion/deletion.

## Notes

- Typecheck and build pass (`npm run typecheck`, `npm run build`).
- MongoDB runs with auth (`abolfazl` / `abolfazl!123`, `authSource=admin`).
- Shared package must be built before backend (`predev`/`prebuild`/`pretypecheck` handle this).
- Uploads are gitignored under `apps/backend/uploads/`.
