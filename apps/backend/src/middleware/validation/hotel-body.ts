import { NextFunction, Request, Response } from "express";

/**
 * Normalizes multipart/form-data hotel request body fields.
 * - Parses `facilities` from JSON string or comma-separated string to string array
 * - Converts numeric string fields to numbers
 */
export const normalizeHotelBody = (req: Request, _res: Response, next: NextFunction) => {
  if (typeof req.body.facilities === "string") {
    try {
      const parsed = JSON.parse(req.body.facilities);
      req.body.facilities = Array.isArray(parsed) ? parsed : [req.body.facilities];
    } catch {
      req.body.facilities = req.body.facilities
        .split(",")
        .map((value: string) => value.trim())
        .filter(Boolean);
    }
  }

  for (const field of ["adultCount", "childCount", "pricePerNight", "starRating"]) {
    if (typeof req.body[field] === "string" && req.body[field].trim() !== "") {
      req.body[field] = Number(req.body[field]);
    }
  }

  next();
};
