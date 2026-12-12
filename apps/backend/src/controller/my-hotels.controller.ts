import { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { AuditLog } from "../models/log";
import { HotelType } from "@mern-booking/shared";
import { peakActiveBookings } from "../utils/availability";
import { allFiles, filesFor, removeFiles, toPublicUrls } from "../utils/upload";

const editableHotelFields = ["name", "city", "country", "description", "type", "adultCount", "childCount", "facilities", "pricePerNight", "starRating", "roomCount"] as const satisfies readonly (keyof HotelType)[];

function editableFields(body: Record<string, unknown> = {}) {
  return Object.fromEntries(editableHotelFields.filter((field) => Object.prototype.hasOwnProperty.call(body, field)).map((field) => [field, body[field]]));
}

export const createNewHotel = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    removeFiles(allFiles(req));
    return res.status(400).json({ message: errors.array() });
  }

  try {
    const hotel = new Hotel({
      ...editableFields(req.body),
      roomCount: req.body.roomCount,
      imageUrls: toPublicUrls(filesFor(req, "imageFiles")),
      videoUrls: toPublicUrls(filesFor(req, "videoFiles")),
      lastUpdated: new Date(),
      userId: req.userId,
    });
    await hotel.save();

    return res.status(201).json(hotel);
  } catch (error) {
    console.error(error);
    removeFiles(allFiles(req));
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getHotelList = async (req: Request, res: Response) => {
  try {
    const hotels = await Hotel.find({ userId: req.userId });
    return res.json(hotels);
  } catch (error) {
    return res.status(500).json({ message: "Error fetching hotels" });
  }
};

export const getHotelData = async (req: Request, res: Response) => {
  const id = req.params.id.toString();

  try {
    const hotel = await Hotel.findOne({
      _id: id,
      userId: req.userId,
    });
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });

    return res.json(hotel);
  } catch (error) {
    return res.status(500).json({ message: "Error fetching hotels" });
  }
};

export const updateHotelData = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    removeFiles(allFiles(req));
    return res.status(400).json({ message: errors.array() });
  }
  try {
    const hotelId = req.params.hotelId.toString();

    const hotel = await Hotel.findOne({
      _id: hotelId,
      userId: req.userId,
    }).lean();

    if (!hotel) {
      removeFiles(allFiles(req));
      return res.status(404).json({ message: "Hotel not found" });
    }

    if (hotel.roomTypes?.length && ["pricePerNight", "adultCount", "childCount", "roomCount"].some((key) => req.body[key] !== undefined && Number(req.body[key]) !== Number(hotel[key as keyof typeof hotel]))) {
      removeFiles(allFiles(req));
      return res.status(400).json({ message: "Manage room counts, guest capacity and rates in Inventory." });
    }
    const fields = editableFields(req.body);
    if (hotel.roomTypes?.length) for (const key of ["pricePerNight", "adultCount", "childCount", "roomCount"]) delete fields[key];
    const newImages = toPublicUrls(filesFor(req, "imageFiles"));
    let orderedImages: string[] | undefined;
    if (req.body.photoOrder !== undefined) {
      let order: unknown;
      try {
        order = typeof req.body.photoOrder === "string" ? JSON.parse(req.body.photoOrder) : req.body.photoOrder;
      } catch {
        order = null;
      }
      if (!Array.isArray(order) || order.some((item) => typeof item !== "string") || new Set(order).size !== order.length) {
        removeFiles(allFiles(req));
        return res.status(400).json({ message: "Photo order must be a list of unique photo references." });
      }
      let original: unknown;
      try {
        original = typeof req.body.originalPhotoUrls === "string" ? JSON.parse(req.body.originalPhotoUrls) : req.body.originalPhotoUrls;
      } catch {
        original = null;
      }
      if (!Array.isArray(original) || original.some((item) => typeof item !== "string")) {
        removeFiles(allFiles(req));
        return res.status(400).json({ message: "Include the original photo list when editing photos." });
      }
      if (JSON.stringify(original) !== JSON.stringify(hotel.imageUrls)) {
        removeFiles(allFiles(req));
        return res.status(409).json({ message: "The photo collection changed. Refresh the hotel before editing photos." });
      }
      const references = new Map(newImages.map((url, index) => [`new:${index}`, url]));
      if (order.some((item) => !hotel.imageUrls.includes(item) && !references.has(item)) || [...references.keys()].some((key) => !order.includes(key))) {
        removeFiles(allFiles(req));
        return res.status(400).json({ message: "Photo order may only contain this hotel's photos and the new uploads." });
      }
      orderedImages = order.map((item) => references.get(item) ?? item);
    }

    // MongoDB evaluates capacity against current bookings in the same write
    // used to change inventory, serializing it with reservation creation.
    const updated = await Hotel.findOneAndUpdate(
      {
        _id: hotelId,
        userId: req.userId,
        ...(orderedImages && { imageUrls: hotel.imageUrls }),
        ...(req.body.roomCount !== undefined && { $expr: { $lte: [peakActiveBookings(), Number(req.body.roomCount)] } }),
      },
      {
        $set: { ...fields, ...(orderedImages && { imageUrls: orderedImages }), lastUpdated: new Date() },
        $push: {
          ...(!orderedImages && { imageUrls: { $each: newImages } }),
          videoUrls: { $each: toPublicUrls(filesFor(req, "videoFiles")) },
        },
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!updated) {
      removeFiles(allFiles(req));
      return res.status(409).json({ message: "The photo list changed or the room count is below active bookings. Refresh the hotel and try again." });
    }
    return res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    removeFiles(allFiles(req));
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const resubmitHotel = async (req: Request, res: Response) => {
  try {
    const hotelId = String(req.params.hotelId);
    const owned = await Hotel.exists({ _id: hotelId, userId: req.userId });
    if (!owned) return res.status(404).json({ message: "Hotel not found." });
    const hotel = await Hotel.findOneAndUpdate(
      { _id: hotelId, userId: req.userId, status: "rejected" },
      {
        $set: { status: "pending", lastUpdated: new Date() },
        $unset: { rejectionReason: 1 },
      },
      { returnDocument: "after" },
    );
    if (!hotel) return res.status(409).json({ message: "Only rejected hotels can be resubmitted." });
    await AuditLog.create({ actorId: req.userId, action: "resubmit_hotel", targetType: "hotel", targetId: hotelId, details: hotel.name }).catch(() => undefined);
    return res.json(hotel);
  } catch {
    return res.status(500).json({ message: "Could not resubmit the hotel." });
  }
};
