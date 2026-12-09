import type { Request, Response } from "express";
import User from "../models/user";
import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import { publicBaseUrl, uploadsDirectory } from "../conf";
import { removeLocalUpload } from "../utils/upload";
import path from "path";

export const getMyInfo = async (req: Request, res: Response) => {
  const { userId } = req;
  try {
    const user = await User.findById(userId).select("-password");
    if (!user) return res.status(400).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went Wrong! try later." });
  }
};

export const createNewUser = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array() });
  }

  try {
    let user = await User.findOne({ email: req.body.email });

    if (user) return res.status(400).json({ message: "User already exists" });

    const { firstName, lastName, email, password } = req.body;
    user = new User({ firstName, lastName, email, password, role: "user" });
    await user.save();

    const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET_KEY as string, {
      expiresIn: "1d",
    });

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 86400000,
    });
    return res.status(200).json({ message: "User registered Successfully", userId: user.id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went Wrong! try later." });
  }
};

export const uploadUserAvatar = async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: "Avatar file is required" });
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    removeLocalUpload(user.avatar);

    const relative = path.relative(uploadsDirectory, req.file.path).split(path.sep).join("/");
    user.avatar = `${publicBaseUrl}/uploads/${relative}`;
    await user.save();

    const safeUser = await User.findById(req.userId).select("-password");
    return res.status(200).json({ avatar: user.avatar, user: safeUser });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const deleteUserAvatar = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    removeLocalUpload(user.avatar);
    user.avatar = undefined;
    await user.save();

    const safeUser = await User.findById(req.userId).select("-password");
    return res.status(200).json({ user: safeUser });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
