import type { Request, Response } from "express";
import { validationResult } from "express-validator";
import { createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { bookingToday, invalidStayMessage, parseStay, roomsAvailable, roomTypesExpression, roomRateExpression } from "../utils/availability";
import Hotel from "../models/hotel";
import { constructSearchQuery, hotelRoomTypes } from "@mern-booking/shared";
import type { HotelAvailability, HotelSearchQuery, HotelSearchResponse, PaymentIntentResponse } from "@mern-booking/shared";

export const getAllHotels = async (_req: Request, res: Response) => {
  try {
    const hotels = await Hotel.find({ status: "approved", isPaused: { $ne: true } })
      .select("-bookings")
      .sort({ lastUpdated: -1, _id: 1 });
    return res.json({ data: hotels, metadata: { total: hotels.length } });
  } catch (error) {
    console.error("errors", error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

export const searchHotels = async (req: Request, res: Response) => {
  try {
    const { checkIn, checkOut } = req.query;
    const stay = parseStay(checkIn, checkOut);
    if ((checkIn !== undefined || checkOut !== undefined) && (!stay || stay.checkIn < bookingToday())) {
      return res.status(400).json({ message: invalidStayMessage });
    }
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
    const approvedQuery = {
      ...query,
      status: "approved" as const,
      isPaused: { $ne: true },
      ...(stay && {
        $expr: {
          $gt: [
            roomsAvailable(stay, undefined, Math.max(1, Number(req.query.adultCount) || 1), Math.max(0, Number(req.query.childCount) || 0), req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : 1000000),
            0,
          ],
        },
      }),
    };
    const hotels = await Hotel.find(approvedQuery)
      .select("-bookings")
      .sort({ ...sortOptions, _id: 1 })
      .skip(skip)
      .limit(pageSize);
    const total = await Hotel.countDocuments(approvedQuery);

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
    const hotel = await Hotel.findOne({ _id: id, status: "approved", isPaused: { $ne: true } }).select("-bookings");
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    return res.json(hotel);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
};

type MockQuote = {
  purpose: "mock-booking";
  userId: string;
  hotelId: string;
  checkIn: string;
  checkOut: string;
  bookingId: string;
  nightlyRate: number;
  amount: number;
  roomTypeId?: string;
  roomTypeName?: string;
  exp?: number;
};

function mockPaymentKey() {
  return createHmac("sha256", process.env.JWT_SECRET_KEY as string)
    .update("mock-booking-payment")
    .digest();
}

const soldOut = "No rooms are available for the full stay. Please choose different dates.";

export const getHotelAvailability = async (req: Request, res: Response) => {
  const hotelId = String(req.params.hotelId);
  const stay = parseStay(req.query.checkIn, req.query.checkOut);
  if (!Types.ObjectId.isValid(hotelId)) return res.status(400).json({ message: "Invalid hotel ID." });
  if (!stay || stay.checkIn < bookingToday()) return res.status(400).json({ message: invalidStayMessage });

  const [availability] = await Hotel.aggregate<HotelAvailability>([
    { $match: { _id: new Types.ObjectId(hotelId), status: "approved", isPaused: { $ne: true } } },
    {
      $project: {
        _id: 0,
        roomsAvailable: roomsAvailable(stay),
        roomTypes: { $map: { input: roomTypesExpression(), as: "offered", in: { $mergeObjects: ["$$offered", { roomsAvailable: roomsAvailable(stay, "$$offered.id") }] } } },
      },
    },
  ]);
  if (!availability) return res.status(404).json({ message: "Hotel not found." });
  return res.json(availability);
};

export const paymentIntent = async (req: Request, res: Response) => {
  const hotelId = String(req.params.hotelId);
  const { checkIn, checkOut } = req.body ?? {};
  const stay = parseStay(checkIn, checkOut);
  if (!Types.ObjectId.isValid(hotelId)) return res.status(400).json({ message: "Invalid hotel ID." });
  if (!stay || stay.checkIn < bookingToday()) return res.status(400).json({ message: invalidStayMessage });

  const roomTypeId = req.body.roomTypeId || "standard";
  if (typeof roomTypeId !== "string" || !/^[a-z0-9-]{1,60}$/.test(roomTypeId)) return res.status(400).json({ message: "Choose a valid room type." });
  const hotel = await Hotel.findOne({
    _id: hotelId,
    status: "approved",
    isPaused: { $ne: true },
    $expr: { $gt: [roomsAvailable(stay, roomTypeId, Number(req.body.adultCount) || 1, Number(req.body.childCount) || 0), 0] },
  });
  if (!hotel) return res.status(409).json({ message: soldOut });

  const selected = hotelRoomTypes(hotel).find((room) => room.id === roomTypeId);
  if (!selected) return res.status(400).json({ message: "Choose an available room type." });
  const amount = Math.round(selected.pricePerNight * 100) * stay.nights;
  if (!Number.isSafeInteger(amount) || amount < 0) {
    return res.status(409).json({ message: "The nightly price is unavailable." });
  }
  const quote: MockQuote = {
    purpose: "mock-booking",
    userId: req.userId,
    hotelId,
    checkIn,
    checkOut,
    bookingId: new Types.ObjectId().toHexString(),
    nightlyRate: selected.pricePerNight,
    roomTypeId,
    roomTypeName: selected.name,
    amount,
  };
  const response: PaymentIntentResponse = {
    roomTypeId,
    roomTypeName: selected.name,
    paymentIntentId: quote.bookingId,
    clientSecret: jwt.sign(quote, mockPaymentKey(), { expiresIn: "15m", algorithm: "HS256" }),
    totalCost: amount / 100,
    currency: "USD",
    nights: stay.nights,
  };
  return res.json(response);
};

export const createBooking = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const hotelId = String(req.params.hotelId);
  const { firstName, lastName, email, adultCount, childCount, checkIn, checkOut, totalCount, clientSecret, paymentOutcome } = req.body;
  const stay = parseStay(checkIn, checkOut);
  if (!stay) return res.status(400).json({ message: invalidStayMessage });

  let quote: MockQuote;
  try {
    quote = jwt.verify(clientSecret, mockPaymentKey(), { algorithms: ["HS256"], ignoreExpiration: true }) as MockQuote;
  } catch {
    return res.status(400).json({ message: "Your mock payment quote is invalid or expired. Request a new quote." });
  }
  if (quote.purpose !== "mock-booking" || quote.userId !== req.userId || quote.hotelId !== hotelId || quote.checkIn !== checkIn || quote.checkOut !== checkOut) {
    return res.status(400).json({ message: "The mock payment quote does not match this stay." });
  }

  const roomTypeId = quote.roomTypeId || "standard";
  if ((req.body.roomTypeId || "standard") !== roomTypeId || !Types.ObjectId.isValid(quote.bookingId)) return res.status(400).json({ message: "The quote does not match this room type." });
  const bookingId = new Types.ObjectId(quote.bookingId);
  const stayIdentity = { _id: hotelId, bookings: { $elemMatch: { _id: bookingId, userId: req.userId } } };
  const findExisting = () => Hotel.findOne(stayIdentity, { "bookings.$": 1 });
  const prior = await findExisting();
  if (prior) return res.status(200).json(prior.bookings[0]);
  if (!quote.exp || quote.exp * 1000 <= Date.now()) return res.status(400).json({ message: "Your mock payment quote expired. Refresh your total." });
  if (stay.checkIn < bookingToday()) return res.status(400).json({ message: invalidStayMessage });
  if (paymentOutcome === "declined") {
    const existing = await findExisting();
    if (existing) return res.status(200).json(existing.bookings[0]);
    return res.status(402).json({ message: "Mock payment declined. You can try again." });
  }

  const booking = {
    _id: bookingId,
    userId: req.userId,
    firstName,
    lastName,
    email,
    adultCount,
    childCount,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    totalCount,
    status: "pending" as const,
    roomTypeId,
    roomTypeName: quote.roomTypeName || "Standard room",
    nightlyRate: quote.nightlyRate,
    createdAt: new Date(),
    expiresAt: new Date(Math.min(Date.now() + 86400000, stay.checkIn.getTime() + 86400000)),
    payment: { amount: quote.amount, currency: "USD" as const, status: "paid" as const },
  };

  // Inventory and the simulated payment are committed in the same single-document write.
  const updated = await Hotel.findOneAndUpdate(
    {
      _id: hotelId,
      status: "approved",
      isPaused: { $ne: true },
      "bookings._id": { $ne: bookingId.toHexString() },
      $expr: { $and: [{ $gt: [roomsAvailable(stay, roomTypeId, adultCount, childCount), 0] }, { $eq: [roomRateExpression(roomTypeId), quote.nightlyRate] }] },
    },
    { $push: { bookings: booking } },
    { returnDocument: "after", projection: { bookings: { $elemMatch: { _id: bookingId } } } },
  );

  if (updated) return res.status(201).json(updated.bookings[0]);

  const existing = await findExisting();
  if (existing) return res.status(200).json(existing.bookings[0]);

  return res.status(409).json({ message: "The room count, guest capacity, or price changed. Check availability and request a new quote." });
};
