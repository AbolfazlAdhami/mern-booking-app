import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import "dotenv/config";
import cookieParser from "cookie-parser";
import path from "path";
import mongoose from "mongoose";
import { router as indexRouter } from "./routes";
import { serverConfig, uploadsDirectory } from "./conf";

import { AccessLog } from "./models/log";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import openApiDocument from "./openapi";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

mongoose
  .connect(serverConfig.mongodbConnectionString as string)
  .catch((error) => console.error("❌ MongoDB connection error:", error.message));

const app = express();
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
app.use(express.static(path.join(__dirname, "../../frontend/dist")));
// Uploaded images and videos (apps/backend/uploads), in dev and after build.
app.use("/uploads", express.static(uploadsDirectory));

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

app.use("/api", indexRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(serverConfig.port, () => {
  console.log(`✅ Server is running on http://localhost:${serverConfig.port}`);
});
