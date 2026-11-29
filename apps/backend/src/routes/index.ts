const express = require("express");

import userRoutes from "./users";
import authRoutes from "./auth";
import hotelsRoutes from "./hotels";
import myHotelsRoutes from "./my-hotels";
import bookingRoutes from "./my-booking";
import adminRoutes from "./admin";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/hotels", hotelsRoutes);
router.use("/my-hotels", myHotelsRoutes);
router.use("/my-bookings", bookingRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
