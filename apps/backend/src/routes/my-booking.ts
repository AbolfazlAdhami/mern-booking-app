import { validateRequest } from "../middleware/validation";
import express from "express";
import { verifyToken } from "../middleware/auth";
import { deleteBookingValidation } from "@mern-booking/shared";
import { deleteMyBooking, getMyBookings, getMyBookingDetails } from "../controller/my-booking.controller";

const router = express.Router();

//  /api/my-bookings
router.get("/", verifyToken, getMyBookings);

router.get("/:hotelId/:bookingId", verifyToken, deleteBookingValidation, validateRequest, getMyBookingDetails);

router.delete("/:hotelId/:bookingId", verifyToken, deleteBookingValidation, deleteMyBooking);

export default router;
