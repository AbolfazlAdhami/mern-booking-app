import type { Response } from "express";
import jwt from "jsonwebtoken";

export function setSessionCookie(res: Response, user: { id: string; role: string; sessionVersion?: number }) {
  const token = jwt.sign({ userId: user.id, role: user.role, sessionVersion: user.sessionVersion ?? 0 }, process.env.JWT_SECRET_KEY as string, { expiresIn: "1d" });
  res.cookie("auth_token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 86400000 });
}
export function clearSessionCookie(res: Response) {
  res.clearCookie("auth_token", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
}
