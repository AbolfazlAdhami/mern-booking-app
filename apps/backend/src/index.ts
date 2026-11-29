import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import "dotenv/config";
import cookieParser from "cookie-parser";
import path from "path";
import mongoose from "mongoose";

import userRoutes from "./routes/users";
import authRoutes from "./routes/auth";
import hotelsRoutes from "./routes/hotels";
import myHotelsRoutes from "./routes/my-hotels";
import bookingRoutes from "./routes/my-booking";
import adminRoutes from "./routes/admin";
import { AccessLog } from "./models/log";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import openApiDocument from "./openapi";

const PORT = process.env.PORT || 8000;

mongoose
  .connect(process.env.MONGODB_CONNECTION_STRING as string)
  .catch((error) => console.error("❌ MongoDB connection error:", error.message));

const app = express();
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use(express.static(path.join(__dirname, "../../frontend/dist")));
// Uploaded images and videos (apps/backend/uploads), in dev and after build.
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Access log: record every request after it finishes.
app.use((req: Request, res: Response, next: NextFunction) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    AccessLog.create({
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      userId: req.userId,
      ip: req.ip,
      durationMs: Date.now() - startedAt,
      createdAt: new Date(),
    }).catch(() => undefined);
  });
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/hotels", hotelsRoutes);
app.use("/api/my-hotels", myHotelsRoutes);
app.use("/api/my-bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

// Keep upload errors (wrong type, too large, too many files) as JSON responses.
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (error.name === "MulterError" || error.message.startsWith("Unsupported file type")) {
    return res.status(400).json({ message: error.message });
  }
  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
});
