import express, { Request, Response } from "express";
import { verifyToken } from "../middleware/auth";
import Hotel from "../models/hotel";
import { HotelType } from "@mern-booking/shared";

const router = express.Router();

//  /api/my-bookings
router.get("/", verifyToken, async (req: Request, res: Response) => {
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
});

export default router;
