import type { Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { constructSearchQuery } from "@mern-booking/shared";
import type { HotelSearchQuery, HotelSearchResponse } from "@mern-booking/shared";

export const getAllHotels = async (_req: Request, res: Response) => {
  try {
    const hotels = await Hotel.find({ status: "approved" }).select("-bookings").sort({ lastUpdated: -1, _id: 1 });
    return res.json({ data: hotels, metadata: { total: hotels.length } });
  } catch (error) {
    console.error("errors", error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

export const searchHotels = async (req: Request, res: Response) => {
  try {
    const query = constructSearchQuery(req.query as unknown as HotelSearchQuery);
    let sortOptions: Record<string, 1 | -1> = { lastUpdated: -1 };

    switch (req.query.sortOption) {
      case "starRating":
        sortOptions = { starRating: -1 };
        break;
      case "pricePerNightAsc":
        sortOptions = { pricePerNight: 1 };
        break;
      case "pricePerNightDesc":
        sortOptions = { pricePerNight: -1 };
        break;
    }

    const pageSize = 5;
    const requestedPage = Number(req.query.page);
    const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 100000) : 1;
    const skip = (pageNumber - 1) * pageSize;
    const approvedQuery = { ...query, status: "approved" } as Record<string, unknown>;
    const hotels = await Hotel.find(approvedQuery).select("-bookings").sort({ ...sortOptions, _id: 1 }).skip(skip).limit(pageSize);
    const total = await Hotel.countDocuments(approvedQuery as never);

    const response: HotelSearchResponse = {
      data: hotels,
      pagination: {
        total,
        page: pageNumber,
        pages: Math.ceil(total / pageSize),
      },
    };
    return res.json(response);
  } catch (error) {
    console.error("errors", error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

export const getHotelById = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const id = req.params.id.toString();
  try {
    const hotel = await Hotel.findOne({ _id: id, status: "approved" }).select("-bookings");
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    return res.json(hotel);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

export const createBooking = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const hotel = await Hotel.findById(req.params.hotelId);
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    if (hotel.status !== "approved") {
      return res.status(400).json({ message: "Hotel is not available for booking" });
    }

    const { firstName, lastName, email, adultCount, childCount, checkIn, checkOut, totalCount } = req.body;
    if (adultCount > hotel.adultCount || childCount > hotel.childCount) {
      return res.status(400).json({ message: "The guest count exceeds this hotel’s capacity." });
    }

    const booking = {
      userId: req.userId,
      firstName,
      lastName,
      email,
      adultCount,
      childCount,
      checkIn,
      checkOut,
      totalCount,
      status: "pending",
    };

    hotel.bookings.push(booking as never);
    await hotel.save();
    const saved = hotel.bookings[hotel.bookings.length - 1];
    return res.status(201).json(saved);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const paymentIntent = async (_req: Request, res: Response) => {
  return res.status(501).json({ message: "Payment intent is not implemented" });
};
