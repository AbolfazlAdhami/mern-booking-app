import express, { Request, Response } from "express";
import { validationResult } from "express-validator";
import { body, param } from "express-validator";
import Hotel from "../models/hotel";
import User from "../models/user";
import { AuditLog, AccessLog } from "../models/log";
import { verifyToken, requireAdmin } from "../middleware/auth";
import { AuditLogType } from "@mern-booking/shared";

const router = express.Router();

router.use(verifyToken, requireAdmin);

// ---------- Users ----------
router.get("/users", async (_req: Request, res: Response) => {
  try {
    const users = await User.find().select("-password").sort("-_id");
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.patch(
  "/users/:id/role",
  [param("id").notEmpty(), body("role").isIn(["user", "admin"])],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select("-password");
      if (!user) return res.status(404).json({ message: "User not found" });
      await logAction(req.userId, "set_role", "user", user._id.toString(), `role=${req.body.role}`);
      return res.json(user);
    } catch (error) {
      return res.status(500).json({ message: "Something went wrong" });
    }
  },
);

router.delete("/users/:id", [param("id").notEmpty()], async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await logAction(req.userId, "delete_user", "user", user._id.toString(), user.email);
    return res.json({ message: "User deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

// ---------- Hotels ----------
router.get("/hotels", async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const hotels = await Hotel.find(filter).sort("-lastUpdated");
    return res.json(hotels);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.patch("/hotels/:id/approve", [param("id").notEmpty()], async (req: Request, res: Response) => {
  try {
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, { status: "approved", rejectionReason: undefined }, { new: true });
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    await logAction(req.userId, "approve_hotel", "hotel", hotel._id.toString(), hotel.name);
    return res.json(hotel);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.patch("/hotels/:id/reject", [param("id").notEmpty(), body("reason").optional().isString()], async (req: Request, res: Response) => {
  try {
    const hotel = await Hotel.findByIdAndUpdate(
      req.params.id,
      { status: "rejected", rejectionReason: req.body.reason },
      { new: true },
    );
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    await logAction(req.userId, "reject_hotel", "hotel", hotel._id.toString(), req.body.reason || hotel.name);
    return res.json(hotel);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

// ---------- Bookings ----------
router.get("/bookings", async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const hotels = await Hotel.find({});
    const bookings: { hotelId: string; hotelName: string; booking: unknown }[] = [];
    for (const hotel of hotels) {
      for (const booking of hotel.bookings) {
        if (status && (booking as { status?: string }).status !== status) continue;
        bookings.push({ hotelId: hotel._id.toString(), hotelName: hotel.name, booking });
      }
    }
    return res.json(bookings);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.patch("/bookings/:hotelId/:bookingId/approve", async (req: Request, res: Response) => {
  try {
    const hotel = await Hotel.findById(req.params.hotelId);
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    const booking = hotel.bookings.find((b) => b._id.toString() === req.params.bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    booking.status = "approved";
    booking.rejectionReason = undefined;
    await hotel.save();
    await logAction(req.userId, "approve_booking", "booking", booking._id.toString(), `${hotel.name}`);
    return res.json({ hotel, booking });
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.patch("/bookings/:hotelId/:bookingId/reject", async (req: Request, res: Response) => {
  try {
    const hotel = await Hotel.findById(req.params.hotelId);
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    const booking = hotel.bookings.find((b) => b._id.toString() === req.params.bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    booking.status = "rejected";
    booking.rejectionReason = req.body?.reason;
    await hotel.save();
    await logAction(req.userId, "reject_booking", "booking", booking._id.toString(), req.body?.reason);
    return res.json({ hotel, booking });
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

// ---------- Logs ----------
router.get("/audit-logs", async (_req: Request, res: Response) => {
  try {
    const logs = await AuditLog.find().sort("-createdAt").limit(200);
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.get("/access-logs", async (_req: Request, res: Response) => {
  try {
    const logs = await AccessLog.find().sort("-createdAt").limit(500);
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
});

async function logAction(actorId: string, action: string, targetType: string, targetId: string, details?: string) {
  try {
    await AuditLog.create({ actorId, action, targetType, targetId, details, createdAt: new Date() });
  } catch (error) {
    console.error("Audit log failed", error);
  }
}

export default router;
export { logAction };
