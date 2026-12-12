import type { Request, Response } from "express";
import User from "../models/user";
import Hotel from "../models/hotel";

export async function getFavorites(req: Request, res: Response) {
  res.setHeader("Cache-Control", "private, no-store");
  try {
    const user = await User.findById(req.userId).select("+savedHotelIds").lean();
    if (!user) return res.status(401).json({ message: "Please sign in again." });
    const savedHotelIds = [...new Set(user.savedHotelIds ?? [])].reverse();
    const hotels = await Hotel.find({ _id: { $in: savedHotelIds }, status: "approved", isPaused: { $ne: true } })
      .select("-bookings")
      .lean();
    const byId = new Map(hotels.map((hotel) => [hotel._id.toString(), hotel]));
    return res.json({
      hotels: savedHotelIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])),
      savedHotelIds,
      unavailableHotelIds: savedHotelIds.filter((id) => !byId.has(id)),
    });
  } catch {
    return res.status(500).json({ message: "Could not load your saved hotels." });
  }
}

export async function saveHotel(req: Request, res: Response) {
  try {
    const hotelId = String(req.params.hotelId).toLowerCase();
    if (!(await Hotel.exists({ _id: hotelId, status: "approved", isPaused: { $ne: true } }))) return res.status(404).json({ message: "This hotel is not available to save." });
    const result = await User.updateOne({ _id: req.userId }, { $addToSet: { savedHotelIds: hotelId } });
    if (!result.matchedCount) return res.status(401).json({ message: "Please sign in again." });
    return res.json({ hotelId, saved: true });
  } catch {
    return res.status(500).json({ message: "Could not save this hotel." });
  }
}

export async function unsaveHotel(req: Request, res: Response) {
  try {
    const hotelId = String(req.params.hotelId).toLowerCase();
    const result = await User.updateOne({ _id: req.userId }, { $pull: { savedHotelIds: hotelId } });
    if (!result.matchedCount) return res.status(401).json({ message: "Please sign in again." });
    return res.json({ hotelId, saved: false });
  } catch {
    return res.status(500).json({ message: "Could not remove this hotel from your favorites." });
  }
}
