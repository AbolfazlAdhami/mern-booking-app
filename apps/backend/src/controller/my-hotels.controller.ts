import { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { HotelType } from "@mern-booking/shared";
import { allFiles, filesFor, removeFiles, toPublicUrls } from "../utils/uploader";

export const createNewHotel = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    removeFiles(allFiles(req));
    return res.status(400).json({ message: errors.array() });
  }

  try {
    const newHotel: HotelType = req.body;

    newHotel.imageUrls = toPublicUrls(filesFor(req, "imageFiles"));
    newHotel.videoUrls = toPublicUrls(filesFor(req, "videoFiles"));
    newHotel.lastUpdated = new Date();
    newHotel.userId = req.userId;

    const hotel = new Hotel(newHotel);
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

    const updates = { ...req.body };
    delete updates._id;
    delete updates.userId;
    delete updates.bookings;
    delete updates.imageUrls;
    delete updates.videoUrls;

    Object.assign(hotel, updates, { lastUpdated: new Date() });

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
