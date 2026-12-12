import { updateInventory } from "../controller/inventory.controller";
import { param, query, body } from "express-validator";
import { validateRequest } from "../middleware/validation";
import { getHostBookings, approveHostBooking, rejectHostBooking } from "../controller/host-bookings.controller";
import express from "express";
import { verifyToken } from "../middleware/auth";
import { createHotelValidation, updateHotelValidation } from "@mern-booking/shared";
import { hotelMediaUpload, validateImageSizes } from "../utils/upload";
import { normalizeHotelBody } from "../middleware/validation";
import { createNewHotel, getHotelData, getHotelList, updateHotelData, resubmitHotel } from "../controller/my-hotels.controller";

const router = express.Router();

router.post("/", verifyToken, hotelMediaUpload, validateImageSizes, normalizeHotelBody, createHotelValidation, createNewHotel);

router.get("/", verifyToken, getHotelList);

router.get(
  "/bookings",
  verifyToken,
  [query("status").optional().isString().bail().isIn(["pending", "approved", "rejected", "cancelled", "expired"]), query("hotelId").optional().isString().bail().isMongoId(), validateRequest],
  getHostBookings,
);

router.patch("/:hotelId/bookings/:bookingId/approve", verifyToken, [param("hotelId").isMongoId(), param("bookingId").isMongoId(), validateRequest], approveHostBooking);

router.patch(
  "/:hotelId/bookings/:bookingId/reject",
  verifyToken,
  [param("hotelId").isMongoId(), param("bookingId").isMongoId(), body("reason").optional().isString().bail().trim().isLength({ max: 500 }), validateRequest],
  rejectHostBooking,
);

router.patch("/:hotelId/resubmit", verifyToken, [param("hotelId").isMongoId(), validateRequest], resubmitHotel);

router.put("/:hotelId/inventory", verifyToken, [param("hotelId").isMongoId(), validateRequest], updateInventory);

router.get("/:id", verifyToken, getHotelData);

router.put("/:hotelId", verifyToken, hotelMediaUpload, validateImageSizes, normalizeHotelBody, updateHotelValidation, updateHotelData);

export default router;
