import { Request, Response, RequestHandler } from "express";

/** Converts unmatched API requests to a predictable JSON 404 response. */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    message: "Route not found",
    path: req.originalUrl,
  });
};