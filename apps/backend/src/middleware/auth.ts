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

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies["auth_token"];
  if (!token) {
    return res.status(401).json({ message: "unauthorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as JwtPayload & { role?: "user" | "admin" };
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ message: "unauthorized" });
  }
};

const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const User = (await import("../models/user")).default;
    const user = await User.findById(req.userId).select("role");
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    req.userRole = user.role;
    next();
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export { verifyToken, requireAdmin };
export default verifyToken;