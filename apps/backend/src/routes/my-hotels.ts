import express, { NextFunction, Request, Response } from "express";
import { validationResult } from "express-validator";
import Hotel from "../models/hotel";
import { verifyToken } from "../middleware/auth";
import { createHotelValidation, HotelType } from "@mern-booking/shared";
import { allFiles, filesFor, hotelMediaUpload, removeFiles, toPublicUrls, validateImageSizes } from "../utils/upload";
import { normalizeHotelBody } from "../middleware/validation";
import { createNewHotel, getHotelData, getHotelList, updateHotelData } from "../controller/my-hotels.controller";

const router = express.Router();

router.post("/", verifyToken, hotelMediaUpload, validateImageSizes, normalizeHotelBody, createHotelValidation, createNewHotel);

router.get("/", verifyToken, getHotelList);

router.get("/:id", verifyToken, getHotelData);

router.put("/:hotelId", verifyToken, hotelMediaUpload, validateImageSizes, normalizeHotelBody, updateHotelData);

export default router;
