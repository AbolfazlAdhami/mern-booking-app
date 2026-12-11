import { expirePendingBookings } from "../utils/booking-rules";
import { Types } from "mongoose";
import { moderateBooking } from "./booking-review";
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

function paging(req: Request) { const page = Math.max(1, Number(req.query.page) || 1); return { page, skip: (page - 1) * 12 }; }
function searchText(req: Request) { const value = typeof req.query.q === "string" ? req.query.q.trim() : ""; return value ? new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : undefined; }
function pageResult(data: unknown[], total: number, page: number) { return { data, pagination: { total, page, pages: Math.ceil(total / 12) } }; }

// ---------- Users ----------
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const q = searchText(req);
    const filter: Record<string, unknown> = { ...(req.query.role && { role: String(req.query.role) }), ...(q && { $or: [{ firstName: q }, { lastName: q }, { email: q }] }) };
    const { page, skip } = paging(req);
    const users = await User.find(filter).select("-password").sort("-_id").skip(req.query.page ? skip : 0).limit(req.query.page ? 12 : 200);
    return res.json(req.query.page ? pageResult(users, await User.countDocuments(filter), page) : users);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    if (String(req.params.id) === req.userId && req.body.role !== "admin") return res.status(409).json({ message: "You cannot remove your own admin access." });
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
    const q = searchText(req);
    const filter: Record<string, unknown> = { ...(req.query.status && { status: String(req.query.status) }), ...(q && { $or: [{ name: q }, { city: q }, { country: q }] }) };
    const { page, skip } = paging(req);
    const hotels = await Hotel.find(filter).select("-bookings").sort({ lastUpdated: -1, _id: 1 }).skip(req.query.page ? skip : 0).limit(req.query.page ? 12 : 200);
    return res.json(req.query.page ? pageResult(hotels, await Hotel.countDocuments(filter), page) : hotels);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getAdminHotelDetails = async (req: Request, res: Response) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) return res.status(404).json({ message: "Hotel not found." });
  const owner = await User.findById(hotel.userId).select("firstName lastName email");
  return res.json({ hotel, owner });
};
async function reviewHotel(req: Request, res: Response, status: "approved" | "rejected") {
  const hotel = await Hotel.findOneAndUpdate({ _id: req.params.id, ...(req.body?.expectedStatus && { status: req.body.expectedStatus }) }, {
    $set: { status, lastUpdated: new Date(), ...(status === "rejected" && { rejectionReason: req.body.reason }) },
    ...(status === "approved" && { $unset: { rejectionReason: 1 } }),
  }, { returnDocument: "after" });
  if (!hotel) return res.status(await Hotel.exists({ _id: req.params.id }) ? 409 : 404).json({ message: "Listing changed or was removed. Refresh before reviewing." });
  await logAction(req.userId, status === "approved" ? "approve_hotel" : "reject_hotel", "hotel", hotel._id.toString(), req.body?.reason || hotel.name);
  return res.json(hotel);
}
export const approveHotel = (req: Request, res: Response) => reviewHotel(req, res, "approved");
export const rejectHotel = (req: Request, res: Response) => reviewHotel(req, res, "rejected");

// ---------- Bookings ----------
export const getAdminBookings = async (req: Request, res: Response) => {
  try {
    await expirePendingBookings();
    const q = searchText(req);
    const reference = typeof req.query.q === "string" ? req.query.q.replace(/^MB-/i, "") : "";
    const filter: Record<string, unknown> = { ...(req.query.status && { "bookings.status": String(req.query.status) }), ...(q && { $or: [{ name: q }, { "bookings.firstName": q }, { "bookings.lastName": q }, { "bookings.email": q }, ...(Types.ObjectId.isValid(reference) ? [{ "bookings._id": new Types.ObjectId(reference) }] : [])] }) };
    const { page, skip } = paging(req);
    const result = await Hotel.aggregate([
      { $unwind: "$bookings" }, { $match: filter }, { $sort: { "bookings.checkIn": 1, "bookings._id": 1 } },
      { $facet: { data: [{ $skip: req.query.page ? skip : 0 }, { $limit: req.query.page ? 12 : 200 }, { $project: { _id: 0, hotelId: { $toString: "$_id" }, hotelName: "$name", booking: "$bookings" } }], total: [{ $count: "count" }] } },
    ]);
    return res.json(req.query.page ? pageResult(result[0].data, result[0].total[0]?.count || 0, page) : result[0].data);
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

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