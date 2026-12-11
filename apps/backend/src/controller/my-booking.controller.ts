import { expirePendingBookings } from "../utils/booking-rules";
import { bookingToday } from "../utils/availability";
import { Request, Response } from "express";
import { validationResult } from "express-validator";
import { ROOM_HOLDING_STATUSES } from "../utils/availability";
import Hotel from "../models/hotel";
import { bookingReference, HotelType } from "@mern-booking/shared";

export const getMyBookings = async (req: Request, res: Response) => {
  try {
    await expirePendingBookings({ "bookings.userId": req.userId });
    const hotels = await Hotel.find({
      bookings: { $elemMatch: { userId: req.userId } },
    });

    const result = hotels.map((hotel) => {
      const userBookings = hotel.bookings.filter((booking) => booking.userId === req.userId);
      const hotelWithUserBookings: HotelType = {
        ...hotel.toObject(),
        bookings: userBookings,
      };

      return hotelWithUserBookings;
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

export const getMyBookingDetails = async (req: Request, res: Response) => {
  try {
    await expirePendingBookings({ _id: String(req.params.hotelId) });
    const hotelId = String(req.params.hotelId);
    const bookingId = String(req.params.bookingId);
    const hotel = await Hotel.findOne({
      _id: hotelId,
      bookings: { $elemMatch: { _id: bookingId, userId: req.userId } },
    }).lean();
    if (!hotel) return res.status(404).json({ message: "Booking not found." });
    const { bookings, ...property } = hotel;
    const booking = bookings.find((item) => item._id.toString() === bookingId && item.userId === req.userId)!;
    return res.json({ hotel: property, booking, reference: bookingReference(booking._id.toString()) });
  } catch {
    return res.status(500).json({ message: "Could not load booking details." });
  }
};

export const deleteMyBooking = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const hotelId = req.params.hotelId.toString();
  const bookingId = req.params.bookingId.toString();

  try {
    await expirePendingBookings({ _id: hotelId });
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    // Only the owner may delete their booking; treat someone else's booking as not found.
    const booking = hotel.bookings.find(
      (candidate) => candidate._id.toString() === bookingId && candidate.userId === req.userId,
    );
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.status === "cancelled") return res.json({ message: "Booking cancelled", bookingId });
    if (booking.checkIn <= bookingToday()) return res.status(409).json({ message: "Cancellation is only available before check-in day (UTC)." });
    const updated = await Hotel.updateOne(
      { _id: hotelId, bookings: { $elemMatch: { _id: bookingId, userId: req.userId, status: { $in: ROOM_HOLDING_STATUSES }, checkIn: { $gt: bookingToday() } } } },
      {
        $set: {
          "bookings.$.status": "cancelled",
          ...(booking.payment && { "bookings.$.payment.status": "refunded" }),
        },
      },
    );
    if (!updated.matchedCount) {
      const cancelled = await Hotel.exists({
        _id: hotelId, bookings: { $elemMatch: { _id: bookingId, userId: req.userId, status: "cancelled" } },
      });
      if (!cancelled) return res.status(409).json({ message: "This booking can no longer be cancelled." });
    }
    return res.json({ message: "Booking cancelled", bookingId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};
