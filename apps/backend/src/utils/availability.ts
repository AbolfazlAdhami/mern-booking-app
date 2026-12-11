import { MAX_STAY_NIGHTS } from "@mern-booking/shared";

const DAY_MS = 86_400_000;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export const ROOM_HOLDING_STATUSES = ["pending", "approved"] as const;

export function parseStay(checkIn: unknown, checkOut: unknown) {
  function parseDay(value: unknown) {
    if (typeof value !== "string" || !DATE_FORMAT.test(value)) return NaN;
    const day = Date.parse(value);
    return Number.isFinite(day) && new Date(day).toISOString().slice(0, 10) === value ? day : NaN;
  }

  const start = parseDay(checkIn);
  const end = parseDay(checkOut);
  const nights = (end - start) / DAY_MS;
  if (!(nights >= 1 && nights <= MAX_STAY_NIGHTS)) return null;

  return {
    checkIn: new Date(start),
    checkOut: new Date(end),
    nights,
    days: Array.from({ length: nights }, (_, index) => {
      const night = start + index * DAY_MS;
      return { start: new Date(night), end: new Date(night + DAY_MS) };
    }),
  };
}

export const invalidStayMessage = `Choose valid check-in and check-out dates for a stay of 1–${MAX_STAY_NIGHTS} nights.`;

// Check each night separately so bookings in disjoint parts of a stay do not add together.
export function roomsAvailable(stay: NonNullable<ReturnType<typeof parseStay>>) {
  return {
    $subtract: [
      { $ifNull: ["$roomCount", 1] },
      {
        $max: {
          $map: {
            input: stay.days,
            as: "night",
            in: {
              $size: {
                $filter: {
                  input: { $ifNull: ["$bookings", []] },
                  as: "booking",
                  cond: {
                    $and: [
                      { $in: ["$$booking.status", ROOM_HOLDING_STATUSES] },
                      { $lt: ["$$booking.checkIn", "$$night.end"] },
                      { $gt: ["$$booking.checkOut", "$$night.start"] },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    ],
  };
}

// Occupancy can only increase at a check-in. Count active intervals at each
// check-in to find peak occupancy without expanding every night.
export function peakActiveBookings() {
  const active = { $filter: {
    input: { $ifNull: ["$bookings", []] }, as: "booking",
    cond: { $in: ["$$booking.status", ROOM_HOLDING_STATUSES] },
  } };
  return { $ifNull: [{ $max: { $map: {
    input: active, as: "start",
    in: { $size: { $filter: {
      input: active, as: "occupied",
      cond: { $and: [
        { $lte: ["$$occupied.checkIn", "$$start.checkIn"] },
        { $gt: ["$$occupied.checkOut", "$$start.checkIn"] },
      ] },
    } } },
  } } }, 0] };
}
