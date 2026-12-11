import express from "express";
import { param, body, query } from "express-validator";
import { verifyToken, requireAdmin } from "../middleware/auth";
import { validateRequest } from "../middleware/validation";
import {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAdminHotels,
  getAdminHotelDetails,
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
const listValidation = [query("q").optional().isString().bail().trim().isLength({ max: 100 }), query("page").optional().isInt({ min: 1, max: 100000 })];

// ---------- Users ----------
router.get("/users", [query("role").optional().isIn(["user", "admin"]), ...listValidation, validateRequest], getAllUsers);

router.patch(
  "/users/:id/role",
  [param("id").isMongoId(), body("role").isIn(["user", "admin"]), validateRequest],
  updateUserRole,
);

router.delete("/users/:id", [param("id").isMongoId(), validateRequest], deleteUser);

// ---------- Hotels ----------
router.get("/hotels", [query("status").optional().isIn(["pending", "approved", "rejected"]), ...listValidation, validateRequest], getAdminHotels);
router.get("/hotels/:id", [param("id").isMongoId(), validateRequest], getAdminHotelDetails);

router.patch("/hotels/:id/approve", [param("id").isMongoId(), body("expectedStatus").optional().isIn(["pending", "approved", "rejected"]), validateRequest], approveHotel);

router.patch(
  "/hotels/:id/reject",
  [param("id").isMongoId(), body("reason").isString().bail().trim().isLength({ min: 1, max: 500 }), body("expectedStatus").optional().isIn(["pending", "approved", "rejected"]), validateRequest],
  rejectHotel,
);

// ---------- Bookings ----------
router.get("/bookings", [query("status").optional().isIn(["pending", "approved", "rejected", "cancelled", "expired"]), ...listValidation, validateRequest], getAdminBookings);

router.patch(
  "/bookings/:hotelId/:bookingId/approve",
  [param("hotelId").isMongoId(), param("bookingId").isMongoId(), validateRequest],
  approveBooking,
);

router.patch(
  "/bookings/:hotelId/:bookingId/reject",
  [param("hotelId").isMongoId(), param("bookingId").isMongoId(), body("reason").optional().isString().bail().trim().isLength({ max: 500 }), validateRequest],
  rejectBooking,
);

// ---------- Logs ----------
router.get("/audit-logs", getAuditLogs);

router.get("/access-logs", getAccessLogs);

export default router;
