import User from "../../models/user";
import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      userId: string;
      userRole?: "user" | "admin";
    }
  }
}

export const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies["auth_token"];
  if (!token) {
    return res.status(401).json({ message: "unauthorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as JwtPayload & { userId: string };
    if (typeof decoded.userId !== "string") return res.status(401).json({ message: "unauthorized" });
    const user = await User.findById(decoded.userId).select("+sessionVersion");
    if (!user || (decoded.sessionVersion ?? 0) !== (user.sessionVersion ?? 0)) return res.status(401).json({ message: "Your session has expired. Please sign in again." });
    req.userId = decoded.userId;
    req.userRole = undefined;
    next();
  } catch (error) {
    return res.status(401).json({ message: "unauthorized" });
  }
};
