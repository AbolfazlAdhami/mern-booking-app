import Hotel from "../models/hotel";
import { bookingToday } from "./availability";
export async function expirePendingBookings(scope: Record<string, unknown> = {}) {
  const now = new Date(), today = bookingToday();
  return Hotel.updateMany({ ...scope, bookings: { $elemMatch: { status: "pending", $or: [{ expiresAt: { $lte: now } }, { checkIn: { $lt: today } }] } } }, [{ $set: { bookings: { $map: {
    input: "$bookings", as: "booking", in: { $cond: [{ $and: [ { $eq: ["$$booking.status", "pending"] }, { $or: [ { $lte: [{ $ifNull: ["$$booking.expiresAt", { $add: ["$$booking.checkIn", 86400000] }] }, now] }, { $lt: ["$$booking.checkIn", today] } ] } ] },
      { $mergeObjects: ["$$booking", { status: "expired", expiredAt: now }, { $cond: [{ $ifNull: ["$$booking.payment", false] }, { payment: { $mergeObjects: ["$$booking.payment", { status: "refunded" }] } }, {}] }] }, "$$booking"] },
  } } } }], { updatePipeline: true });
}
