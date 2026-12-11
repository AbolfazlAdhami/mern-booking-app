// Use the full immutable booking ID so references stay unique without a migration.
export const bookingReference = (id: string) => `MB-${id.toUpperCase()}`;

// Checkout dates are exclusive: a stay checking out today belongs in Past.
// The caller supplies today's calendar date in the guest's timezone.
export const isPastBooking = (checkOut: Date | string, today: string) =>
  new Date(checkOut).toISOString().slice(0, 10) <= today;
