# Product guide

MernBooking has three views: guest, host, and administrator. The same account can
book stays and host properties. An administrator also sees review tools. The
[README](../README.md#screenshots) shows the home, sign-in, and bookings screens.

## Guest journey

1. Search by destination, dates, party size, and price. Results use available
   rooms that fit the party for the full stay. Paused and unapproved properties
   do not appear in public search.
2. Open a hotel to browse photos, choose a room type, and inspect its nightly
   rate, guest capacity, and current availability. Save it with the heart button
   if you want to return later.
3. Sign in, review guest details and dates, then choose a **mock** payment
   outcome. A successful simulation creates a pending booking request; it does
   not charge a card.
4. Open **My Bookings** for upcoming, past, and all stays, filter by status, and
   open a booking for its reference, payment record, and current decision.
   Cancellation is available before check-in day in UTC.

Pending requests expire after 24 hours or by the end of check-in day in UTC,
whichever comes first. Expiration, cancellation, and rejection release the room
and mark a successful mock payment as refunded. A host must approve a pending
request before it is confirmed. An existing booking keeps its original room and
rate when a host later changes inventory or prices.

## Host journey

Open **My Hotels** to create or edit a listing, reorder or remove photos, and
inspect its review status. Rejected listings can be corrected and resubmitted.
Use **Inventory & rates** to set room types, independent nightly rates and guest
capacities, block dates for a listing or a room type, or pause a listing. The
system prevents reducing a room type below its active bookings. Blocks and pauses
stop new requests without cancelling existing reservations.

Open **Reservations** to filter bookings for your hotels and approve or reject
pending requests. Rejections can include an explanation visible to the guest.

## Administrator journey

Open **Admin** to search and filter properties, reservations, and accounts.
The property review page shows photos, description, amenities, room inventory,
and owner details. Approve a listing or reject it with a custom reason for the
host. Review decisions check the current status to prevent a stale page from
overwriting a newer decision. The dashboard also includes activity history.

## Running and operating the app

- [Local setup and commands](../README.md#setup)
- [Docker demo data and server deployment](../deploy/README.md)
- [Frontend development](../apps/frontend/README.md)

Production starts with an empty database. The optional demo seed adds clearly
marked sample properties and accounts without overwriting existing bookings or
host edits. Public operation needs a domain, HTTPS, persistent database and
upload volumes, and backups. Password-reset email additionally needs SMTP.
