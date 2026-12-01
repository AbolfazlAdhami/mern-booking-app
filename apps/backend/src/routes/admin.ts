import express from "express";
import { param, body } from "express-validator";
import { verifyToken, requireAdmin } from "../middleware/auth";
import { validateRequest } from "../middleware/validation";
import {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAdminHotels,
  approveHotel,
  rejectHotel,
  getAdminBookings,
  approveBooking,
  rejectBooking,
  getAuditLogs,
  getAccessLogs,
} from "../controller/admin.controller";

const router = express.Router();

router.use(verifyToken, requireAdmin);

// ---------- Users ----------
router.get("/users", getAllUsers);

router.patch(
  "/users/:id/role",
  [param("id").isMongoId(), body("role").isIn(["user", "admin"]), validateRequest],
  updateUserRole,
);

router.delete("/users/:id", [param("id").isMongoId(), validateRequest], deleteUser);

// ---------- Hotels ----------
router.get("/hotels", getAdminHotels);

router.patch("/hotels/:id/approve", [param("id").isMongoId(), validateRequest], approveHotel);

router.patch(
  "/hotels/:id/reject",
  [param("id").isMongoId(), body("reason").optional().isString(), validateRequest],
  rejectHotel,
);

// ---------- Bookings ----------
router.get("/bookings", getAdminBookings);

router.patch(
  "/bookings/:hotelId/:bookingId/approve",
  [param("hotelId").isMongoId(), param("bookingId").isMongoId(), validateRequest],
  approveBooking,
);

router.patch(
  "/bookings/:hotelId/:bookingId/reject",
  [param("hotelId").isMongoId(), param("bookingId").isMongoId(), body("reason").optional().isString(), validateRequest],
  rejectBooking,
);

// ---------- Logs ----------
router.get("/audit-logs", getAuditLogs);

router.get("/access-logs", getAccessLogs);

export default router;
