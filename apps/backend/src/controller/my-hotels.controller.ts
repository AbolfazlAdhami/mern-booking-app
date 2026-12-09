import { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { HotelType } from "@mern-booking/shared";
import { parseStay, ROOM_HOLDING_STATUSES } from "../utils/availability";
import { allFiles, filesFor, removeFiles, toPublicUrls } from "../utils/upload";

const editableHotelFields = [
  "name", "city", "country", "description", "type", "adultCount", "childCount",
  "facilities", "pricePerNight", "starRating", "roomCount",
] as const satisfies readonly (keyof HotelType)[];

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
  try {
    const hotelId = req.params.hotelId.toString();

    const hotel = await Hotel.findOne({
      _id: hotelId,
      userId: req.userId,
    });

    if (!hotel) {
      removeFiles(allFiles(req));
      return res.status(404).json({ message: "Hotel not found" });
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "roomCount")) {
      const roomCount = Number(req.body.roomCount);
      if (!Number.isInteger(roomCount) || roomCount < 1 || roomCount > 10000) {
        removeFiles(allFiles(req));
        return res.status(400).json({ message: "Room count must be between 1 and 10,000." });
      }

      const activeBookings = hotel.bookings.filter((booking) => ROOM_HOLDING_STATUSES.includes(booking.status as typeof ROOM_HOLDING_STATUSES[number]));
      const maxConcurrentBookings = new Map<number, number>();
      for (const booking of activeBookings) {
        const stay = parseStay(new Date(booking.checkIn).toISOString().slice(0, 10), new Date(booking.checkOut).toISOString().slice(0, 10));
        for (const night of stay?.days ?? []) {
          const key = night.start.getTime();
          maxConcurrentBookings.set(key, (maxConcurrentBookings.get(key) ?? 0) + 1);
        }
      }

      if ([...maxConcurrentBookings.values()].some((count) => count > roomCount)) {
        removeFiles(allFiles(req));
        return res.status(409).json({ message: "Room count cannot be lower than the number of active bookings on any night." });
      }
    }

    hotel.set({ ...editableFields(req.body), lastUpdated: new Date() });

    // Keep existing media and append the newly uploaded files.
    hotel.imageUrls = [...hotel.imageUrls, ...toPublicUrls(filesFor(req, "imageFiles"))];
    hotel.videoUrls = [...(hotel.videoUrls ?? []), ...toPublicUrls(filesFor(req, "videoFiles"))];

    await hotel.save();
    return res.status(200).json(hotel);
  } catch (error) {
    console.error(error);
    removeFiles(allFiles(req));
    return res.status(500).json({ message: "Something went wrong" });
  }
};
