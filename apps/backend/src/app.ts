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

app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;