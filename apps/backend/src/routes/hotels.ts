import express, { Request, Response } from "express";
import { param, validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { constructSearchQuery } from "@mern-booking/shared";
import type { HotelSearchQuery, HotelSearchResponse } from "@mern-booking/shared";
import verifyToken from "../middleware/auth";

const router = express.Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const hotels = await Hotel.find().sort("-lastUpdated");
    return res.json({ data: hotels, metadata: { total: hotels.length } });
  } catch (error) {
    console.error("errors", error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
});

// Keep /search before /:id, otherwise "search" is treated as a hotel id.
router.get("/search", async (req: Request, res: Response) => {
  try {
    const query = constructSearchQuery(req.query as unknown as HotelSearchQuery);
    let sortOptions: Record<string, 1 | -1> = {};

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
    const pageNumber = Math.max(1, Number(req.query.page) || 1);
    const skip = (pageNumber - 1) * pageSize;
    const hotels = await Hotel.find(query).sort(sortOptions).skip(skip).limit(pageSize);
    const total = await Hotel.countDocuments(query);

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
});

router.get("/:id", [param("id").notEmpty().withMessage("Hotel ID is Required")], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const id = req.params.id.toString();
  try {
    const hotel = await Hotel.findById(id);
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    return res.json(hotel);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong!" });
  }
});

router.post("/:hotelId/bookings", verifyToken, async (_req: Request, _res: Response) => {});

router.post("/:hotelId/bookings/payment-intent", verifyToken, async (_req: Request, _res: Response) => {});

export default router;
