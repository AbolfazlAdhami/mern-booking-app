import { expirePendingBookings } from "../utils/booking-rules";
import type { Request, Response } from "express";
import Hotel from "../models/hotel";
import { moderateBooking } from "./booking-review";

export async function getHostBookings(req: Request, res: Response) {
  try {
    await expirePendingBookings({ userId: req.userId });
    const hotels = await Hotel.find({
      userId: req.userId,
      ...(req.query.hotelId && { _id: String(req.query.hotelId) }),
    })
      .select("name bookings")
      .lean();
    const bookings = hotels.flatMap((hotel) =>
      hotel.bookings.filter((booking) => !req.query.status || booking.status === req.query.status).map((booking) => ({ hotelId: hotel._id.toString(), hotelName: hotel.name, booking })),
    );
    bookings.sort((a, b) => new Date(a.booking.checkIn).getTime() - new Date(b.booking.checkIn).getTime());
    return res.json(bookings);
  } catch {
    return res.status(500).json({ message: "Could not load reservations." });
  }
}

export const approveHostBooking = (req: Request, res: Response) => moderateBooking(req, res, "approved", true);
export const rejectHostBooking = (req: Request, res: Response) => moderateBooking(req, res, "rejected", true);
