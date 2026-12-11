import type { Request, Response } from "express";
import { validationResult } from "express-validator";
import User from "../models/user";
import bcrypt from "bcryptjs";
import { setSessionCookie, clearSessionCookie } from "../utils/session";

export const login = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array() });

  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email }).collation({ locale: "en", strength: 2 }).select("+sessionVersion");
    if (!user) return res.status(400).json({ message: "Invalid Credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid Credentials" });

    setSessionCookie(res, user);

    return res.status(200).json({ userId: user._id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something is wrong!" });
  }
};

export const validateToken = async (req: Request, res: Response) => {
  res.status(200).send({ userId: req.userId });
};

export const logout = async (_req: Request, res: Response) => {
  clearSessionCookie(res);
  res.send();
};
