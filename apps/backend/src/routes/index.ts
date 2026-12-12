import express from "express";

import userRoutes from "./users";
import authRoutes from "./auth";
import hotelsRoutes from "./hotels";
import myHotelsRoutes from "./my-hotels";
import bookingRoutes from "./my-booking";
import adminRoutes from "./admin";

export const router = express.Router();

router.use("/admin", adminRoutes);
router.use("/auth", authRoutes);
router.use("/hotels", hotelsRoutes);
router.use("/my-bookings", bookingRoutes);
router.use("/my-hotels", myHotelsRoutes);
router.use("/users", userRoutes);
