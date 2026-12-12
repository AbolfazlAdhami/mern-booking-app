import mongoose from "mongoose";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "path";
import swaggerUi from "swagger-ui-express";
import { AccessLog } from "./models/log";
import { errorHandler, notFoundHandler } from "./middleware/error-handling";
import openApiDocument from "./openapi-document";
import { router as apiRouter } from "./routes";
import { serverConfig, uploadsDirectory } from "./conf";

const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const frontendDirectory = path.join(__dirname, "../../frontend/dist");

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: serverConfig.frontendUrl,
    credentials: true,
  }),
);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use(express.static(frontendDirectory));
app.use("/uploads", express.static(uploadsDirectory));

app.use((req: Request, res: Response, next: NextFunction) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    void AccessLog.create({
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

app.get("/api/health", (_req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ status: mongoose.connection.readyState === 1 ? "ok" : "unavailable" }));
app.use("/api", apiRouter);
app.get(
  [
    "/search",
    "/details/:hotelId",
    "/details/:hotelId/booking",
    "/my-bookings/:hotelId/:bookingId",
    "/host-bookings",
    "/my-bookings",
    "/my-hotels",
    "/my-hotels/new",
    "/my-hotels/:hotelId/edit",
    "/my-hotels/:hotelId/inventory",
    "/favorites",
    "/account",
    "/forgot-password",
    "/reset-password",
    "/sign-in",
    "/register",
    "/admin",
    "/admin/hotels/:hotelId",
  ],
  (_req, res) => res.sendFile(path.join(frontendDirectory, "index.html")),
);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
