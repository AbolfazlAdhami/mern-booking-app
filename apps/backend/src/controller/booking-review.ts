import { bookingToday } from "../utils/availability";
import { expirePendingBookings } from "../utils/booking-rules";
import type { Request, Response } from "express";
import Hotel from "../models/hotel";
import { AuditLog } from "../models/log";

async function logAction(actorId: string, action: string, targetType: string, targetId: string, details?: string) {
  try {
    await AuditLog.create({ actorId, action, targetType, targetId, details, createdAt: new Date() });
  } catch (error) {
    console.error("Audit log failed", error);
  }
}

export async function moderateBooking(req: Request, res: Response, status: "approved" | "rejected", ownerOnly = false) {
  try {
    const { hotelId, bookingId } = req.params;
    const scope = { _id: hotelId, ...(ownerOnly && { userId: req.userId }) };
    await expirePendingBookings(scope);
    const existing = await Hotel.findOne(scope);
    const booking = existing?.bookings.find((item) => item._id.toString() === bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const rejected = status === "rejected";
    const hotel = await Hotel.findOneAndUpdate(
      { ...scope, bookings: { $elemMatch: { _id: bookingId, status: "pending", checkIn: { $gte: bookingToday() }, $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: { $exists: false } }] } } },
      {
        $set: {
          "bookings.$.status": status,
          ...(rejected && req.body?.reason && { "bookings.$.rejectionReason": req.body.reason }),
          ...(rejected && booking.payment && { "bookings.$.payment.status": "refunded" }),
        },
      },
      { returnDocument: "after" },
    );
    if (!hotel) return res.status(409).json({ message: "Only pending, unexpired bookings can be reviewed." });

    const action = rejected ? "reject_booking" : "approve_booking";
    await logAction(req.userId, action, "booking", booking._id.toString(), rejected ? req.body?.reason : hotel.name);
    return res.json({ hotel, booking: hotel.bookings.find((item) => item._id.toString() === bookingId) });
  } catch {
    return res.status(500).json({ message: "Something went wrong" });
  }
}

