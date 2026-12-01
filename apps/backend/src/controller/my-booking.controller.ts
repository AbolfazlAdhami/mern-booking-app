import { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { HotelType } from "@mern-booking/shared";

export const getMyBookings = async (req: Request, res: Response) => {
  try {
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

export const deleteMyBooking = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const hotelId = req.params.hotelId.toString();
  const bookingId = req.params.bookingId.toString();

  try {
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

    (hotel.bookings as unknown as { pull: (id: string) => void }).pull(bookingId);
    await hotel.save();

    return res.status(200).json({ message: "Booking deleted", bookingId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};
