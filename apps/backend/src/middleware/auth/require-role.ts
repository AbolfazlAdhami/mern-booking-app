import { NextFunction, Request, Response } from "express";
import User from "../../models/user";

type UserRole = "user" | "admin";

export const requireRole = (...allowedRoles: UserRole[]) => {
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

export const requireAdmin = requireRole("admin");
