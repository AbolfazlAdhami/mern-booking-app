import express from "express";
import { param } from "express-validator";
import { verifyToken } from "../middleware/auth";
import { bookingValidation } from "@mern-booking/shared";
import {
  getAllHotels,
  searchHotels,
  getHotelById,
  getHotelAvailability,
  createBooking,
  paymentIntent,
} from "../controller/hotel.controller";

const router = express.Router();

router.get("/", getAllHotels);

// Keep /search before /:id, otherwise "search" is treated as a hotel id.
router.get("/search", searchHotels);

router.get("/:hotelId/availability", getHotelAvailability);

router.get("/:id", [param("id").isMongoId().withMessage("A valid hotel ID is required")], getHotelById);

router.post("/:hotelId/bookings", verifyToken, bookingValidation, createBooking);

router.post("/:hotelId/bookings/payment-intent", verifyToken, paymentIntent);

export default router;
