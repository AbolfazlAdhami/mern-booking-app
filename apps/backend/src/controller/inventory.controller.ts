import type { Request, Response } from "express";
import { hotelRoomTypes, type RoomType, type BlockedDates } from "@mern-booking/shared";
import Hotel from "../models/hotel";
import { AuditLog } from "../models/log";
import { parseStay, peakActiveBookings } from "../utils/availability";

export async function updateInventory(req: Request, res: Response) {
  try {
    const hotelId = String(req.params.hotelId);
    const hotel = await Hotel.findOne({ _id: hotelId, userId: req.userId }).lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found." });
    const { roomTypes, blockedDates, isPaused, version } = req.body ?? {};
    const idValid = (id: unknown): id is string => typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id);
    const integer = (value: unknown, min: number, max: number) => Number.isInteger(value) && Number(value) >= min && Number(value) <= max;
    if (
      !Number.isInteger(version) ||
      version < 0 ||
      typeof isPaused !== "boolean" ||
      !Array.isArray(roomTypes) ||
      roomTypes.length < 1 ||
      roomTypes.length > 20 ||
      !Array.isArray(blockedDates) ||
      blockedDates.length > 100
    )
      return res.status(400).json({ message: "Provide a version, listing pause state, 1–20 room types, and up to 100 blocked ranges." });
    const types: RoomType[] = [];
    for (const room of roomTypes) {
      if (
        !room ||
        !idValid(room.id) ||
        typeof room.name !== "string" ||
        !room.name.trim() ||
        room.name.length > 100 ||
        !integer(room.roomCount, 1, 10000) ||
        !integer(room.adultCount, 1, 100) ||
        !integer(room.childCount, 0, 100) ||
        typeof room.pricePerNight !== "number" ||
        !Number.isFinite(room.pricePerNight) ||
        room.pricePerNight < 0 ||
        room.pricePerNight > 1000000 ||
        Math.abs(room.pricePerNight * 100 - Math.round(room.pricePerNight * 100)) > 0.00001
      )
        return res.status(400).json({ message: "Room types need a unique ID, name, valid guest/room counts, and a non-negative rate with at most two decimals." });
      types.push({ id: room.id, name: room.name.trim(), roomCount: room.roomCount, adultCount: room.adultCount, childCount: room.childCount, pricePerNight: room.pricePerNight });
    }
    if (new Set(types.map((room) => room.id)).size !== types.length || types.reduce((sum, room) => sum + room.roomCount, 0) > 10000)
      return res.status(400).json({ message: "Room IDs must be unique and total room count cannot exceed 10,000." });
    const blocks: BlockedDates[] = [];
    for (const block of blockedDates) {
      const stay = block && parseStay(block.checkIn, block.checkOut, 366);
      if (!stay || !idValid(block.id) || (block.roomTypeId && !types.some((room) => room.id === block.roomTypeId)) || (block.note !== undefined && (typeof block.note !== "string" || block.note.length > 200)))
        return res.status(400).json({ message: "Blocked ranges need valid dates (up to 366 nights), an existing room type, and a note of at most 200 characters." });
      blocks.push({ id: block.id, checkIn: stay.checkIn, checkOut: stay.checkOut, ...(block.roomTypeId && { roomTypeId: block.roomTypeId }), ...(block.note && { note: block.note.trim() }) });
    }
    if (new Set(blocks.map((block) => block.id)).size !== blocks.length) return res.status(400).json({ message: "Blocked range IDs must be unique." });
    const removed = hotelRoomTypes(hotel).filter((room) => !types.some((candidate) => candidate.id === room.id));
    const updated = await Hotel.findOneAndUpdate(
      {
        _id: hotelId,
        userId: req.userId,
        $or: version === 0 ? [{ inventoryVersion: 0 }, { inventoryVersion: { $exists: false } }] : [{ inventoryVersion: version }],
        $expr: { $and: [...types.map((room) => ({ $lte: [peakActiveBookings(room.id), room.roomCount] })), ...removed.map((room) => ({ $eq: [peakActiveBookings(room.id), 0] }))] },
      },
      {
        $set: {
          roomTypes: types,
          blockedDates: blocks,
          isPaused,
          roomCount: types.reduce((sum, room) => sum + room.roomCount, 0),
          pricePerNight: Math.min(...types.map((room) => room.pricePerNight)),
          adultCount: Math.max(...types.map((room) => room.adultCount)),
          childCount: Math.max(...types.map((room) => room.childCount)),
          lastUpdated: new Date(),
        },
        $inc: { inventoryVersion: 1 },
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!updated) return res.status(409).json({ message: "Inventory changed or a room type has active bookings above its new capacity. Refresh and keep enough rooms for each type." });
    await AuditLog.create({ actorId: req.userId, action: "update_inventory", targetType: "hotel", targetId: hotelId, details: isPaused ? "Listing paused" : "Room types, rates and blocked dates updated" }).catch(
      () => undefined,
    );
    return res.json(updated);
  } catch {
    return res.status(500).json({ message: "Could not update inventory." });
  }
}
