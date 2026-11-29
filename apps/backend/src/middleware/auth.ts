import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import User from "../models/user";

type UserRole = "user" | "admin";

declare global {
  namespace Express {
    interface Request {
      userId: string;
      userRole?: UserRole;
    }
  }
}

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies["auth_token"];
  if (!token) {
    return res.status(401).json({ message: "unauthorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as JwtPayload & { userId: string };
    req.userId = decoded.userId;
    req.userRole = undefined;
    next();
  } catch (error) {
    return res.status(401).json({ message: "unauthorized" });
  }
};

const requireRole = (...allowedRoles: UserRole[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (allowedRoles.length === 0) {
      return res.status(403).json({ message: "No roles are authorized for this resource" });
    }

    try {
      const user = await User.findById(req.userId).select("role");
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      req.userRole = user.role;
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ message: "You do not have permission to access this resource" });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

const requireAdmin = requireRole("admin");

export { verifyToken, requireRole, requireAdmin };
export default verifyToken;