import { MAX_STAY_NIGHTS } from "@mern-booking/shared";
const DAY_MS = 86400000;
export const ROOM_HOLDING_STATUSES = ["pending", "approved"] as const;
export const bookingToday = () => new Date(new Date().toISOString().slice(0, 10));
export function parseStay(checkIn: unknown, checkOut: unknown, maxNights = MAX_STAY_NIGHTS) {
  function day(value: unknown) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value ? parsed : NaN;
  }
  const start = day(checkIn), end = day(checkOut), nights = (end - start) / DAY_MS;
  if (!(nights >= 1 && nights <= maxNights)) return null;
  return { checkIn: new Date(start), checkOut: new Date(end), nights, days: Array.from({ length: nights }, (_, index) => ({ start: new Date(start + index * DAY_MS), end: new Date(start + (index + 1) * DAY_MS) })) };
}
export const invalidStayMessage = `Choose valid dates for 1–${MAX_STAY_NIGHTS} nights. Check-in cannot be before today (UTC).`;
export function holdsRoom(alias = "$$booking") {
  return { $or: [ { $eq: [`${alias}.status`, "approved"] }, { $and: [
    { $eq: [`${alias}.status`, "pending"] },
    { $gte: [`${alias}.checkIn`, bookingToday()] },
    { $gt: [{ $ifNull: [`${alias}.expiresAt`, { $add: [`${alias}.checkIn`, DAY_MS] }] }, "$$NOW"] },
  ] } ] };
}
export const roomTypesExpression = () => ({ $cond: [
  { $gt: [{ $size: { $ifNull: ["$roomTypes", []] } }, 0] }, "$roomTypes",
  [{ id: "standard", name: "Standard room", roomCount: { $ifNull: ["$roomCount", 1] }, pricePerNight: "$pricePerNight", adultCount: "$adultCount", childCount: "$childCount" }],
] });
export function roomRateExpression(id: string) {
  return { $arrayElemAt: [{ $map: { input: { $filter: { input: roomTypesExpression(), as: "rate", cond: { $eq: ["$$rate.id", id] } } }, as: "rate", in: "$$rate.pricePerNight" } }, 0] };
}
export function roomsAvailable(stay: NonNullable<ReturnType<typeof parseStay>>, roomTypeId?: string, adults = 1, children = 0, maxPrice = 1000000) {
  return { $cond: [{ $eq: ["$isPaused", true] }, 0, { $sum: { $map: {
    input: { $filter: { input: roomTypesExpression(), as: "offering", cond: { $and: [
      ...(roomTypeId ? [{ $eq: ["$$offering.id", roomTypeId] }] : []),
      { $gte: ["$$offering.adultCount", adults] }, { $gte: ["$$offering.childCount", children] }, { $lte: ["$$offering.pricePerNight", maxPrice] },
    ] } } }, as: "roomType", in: { $cond: [
      { $gt: [{ $size: { $filter: { input: { $ifNull: ["$blockedDates", []] }, as: "block", cond: { $and: [
        { $lt: ["$$block.checkIn", stay.checkOut] }, { $gt: ["$$block.checkOut", stay.checkIn] },
        { $or: [{ $eq: [{ $ifNull: ["$$block.roomTypeId", ""] }, ""] }, { $eq: ["$$block.roomTypeId", "$$roomType.id"] }] },
      ] } } } }, 0] }, 0,
      { $max: [0, { $subtract: ["$$roomType.roomCount", { $max: { $map: { input: stay.days, as: "night", in: { $size: { $filter: {
        input: { $ifNull: ["$bookings", []] }, as: "booking", cond: { $and: [holdsRoom(),
          { $eq: [{ $ifNull: ["$$booking.roomTypeId", "standard"] }, "$$roomType.id"] },
          { $lt: ["$$booking.checkIn", "$$night.end"] }, { $gt: ["$$booking.checkOut", "$$night.start"] },
        ] },
      } } } } } }] }] },
    ] },
  } } }] };
}
export function peakActiveBookings(roomTypeId?: string) {
  const active = { $filter: { input: { $ifNull: ["$bookings", []] }, as: "booking", cond: { $and: [holdsRoom(), { $gt: ["$$booking.checkOut", bookingToday()] }, ...(roomTypeId ? [{ $eq: [{ $ifNull: ["$$booking.roomTypeId", "standard"] }, roomTypeId] }] : [])] } } };
  return { $ifNull: [{ $max: { $map: { input: active, as: "start", in: { $size: { $filter: { input: active, as: "occupied", cond: { $and: [ { $lte: ["$$occupied.checkIn", "$$start.checkIn"] }, { $gt: ["$$occupied.checkOut", "$$start.checkIn"] } ] } } } } } } }, 0] };
}
