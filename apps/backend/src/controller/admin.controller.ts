import type { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import User from "../models/user";
import { AuditLog, AccessLog } from "../models/log";

async function logAction(actorId: string, action: string, targetType: string, targetId: string, details?: string) {
  try {
    await AuditLog.create({ actorId, action, targetType, targetId, details, createdAt: new Date() });
  } catch (error) {
    console.error("Audit log failed", error);
  }
}

// ---------- Users ----------
export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find().select("-password").sort("-_id");
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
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
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await logAction(req.userId, "delete_user", "user", user._id.toString(), user.email);
    return res.json({ message: "User deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

// ---------- Hotels ----------
export const getAdminHotels = async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const hotels = await Hotel.find(filter).sort("-lastUpdated");
    return res.json(hotels);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const approveHotel = async (req: Request, res: Response) => {
  try {
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, { status: "approved", rejectionReason: undefined }, { new: true });
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    await logAction(req.userId, "approve_hotel", "hotel", hotel._id.toString(), hotel.name);
    return res.json(hotel);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const rejectHotel = async (req: Request, res: Response) => {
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
};

// ---------- Bookings ----------
export const getAdminBookings = async (req: Request, res: Response) => {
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
};

async function moderateBooking(req: Request, res: Response, status: "approved" | "rejected") {
  try {
    const { hotelId, bookingId } = req.params;
    const existing = await Hotel.findById(hotelId);
    const booking = existing?.bookings.find((item) => item._id.toString() === bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const rejected = status === "rejected";
    const hotel = await Hotel.findOneAndUpdate(
      { _id: hotelId, bookings: { $elemMatch: { _id: bookingId, status: "pending" } } },
      {
        $set: {
          "bookings.$.status": status,
          ...(rejected && req.body?.reason && { "bookings.$.rejectionReason": req.body.reason }),
          ...(rejected && booking.payment && { "bookings.$.payment.status": "refunded" }),
        },
      },
      { returnDocument: "after" },
    );
    if (!hotel) return res.status(409).json({ message: "Only pending bookings can be reviewed." });

    const action = rejected ? "reject_booking" : "approve_booking";
    await logAction(req.userId, action, "booking", booking._id.toString(), rejected ? req.body?.reason : hotel.name);
    return res.json({ hotel, booking: hotel.bookings.find((item) => item._id.toString() === bookingId) });
  } catch {
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export const approveBooking = (req: Request, res: Response) => moderateBooking(req, res, "approved");
export const rejectBooking = (req: Request, res: Response) => moderateBooking(req, res, "rejected");

// ---------- Logs ----------
export const getAuditLogs = async (_req: Request, res: Response) => {
  try {
    const logs = await AuditLog.find().sort("-createdAt").limit(200);
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getAccessLogs = async (_req: Request, res: Response) => {
  try {
    const logs = await AccessLog.find().sort("-createdAt").limit(500);
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};