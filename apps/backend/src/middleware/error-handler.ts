import { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";

/** Converts unmatched API requests to a predictable JSON 404 response. */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    message: "Route not found",
    path: req.originalUrl,
  });
};

/** Central error serializer; retain safe client errors while hiding internals. */
export const errorHandler: ErrorRequestHandler = (
  error: Error & { status?: number; statusCode?: number; type?: string },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const isMulterError = error.name === "MulterError";
  const isUnsupportedFile = error.message.startsWith("Unsupported file type");
  const isPayloadError = error.type === "entity.parse.failed";

  if (isMulterError || isUnsupportedFile) {
    return res.status(400).json({ message: error.message });
  }

  if (isPayloadError) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }

  const status = error.statusCode ?? error.status;
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
};