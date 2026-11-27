import crypto from "crypto";
import express, { Request, Response } from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import User from "../models/user";
import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import { verifyToken } from "../middleware/auth";
import { registerValidation } from "@mern-booking/shared";

const router = express.Router();

router.get("/me", verifyToken, async (req, res) => {
  const { userId } = req;
  try {
    const user = await User.findById(userId).select("-password");
    if (!user) return res.status(400).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went Wrong! try later." });
  }
});

router.post("/register", registerValidation, async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array() });
  }

  try {
    let user = await User.findOne({ email: req.body.email });

    if (user) return res.status(400).json({ message: "User already exists" });

    user = new User(req.body);
    await user.save();

    const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET_KEY as string, {
      expiresIn: "1d",
    });

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV == "production",
      maxAge: 86400000,
    });
    return res.status(200).json({ message: "User registered Successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went Wrong! try later." });
  }
});

const AVATAR_DIR = path.join(__dirname, "../../uploads/avatars");
const AVATAR_MAX_SIZE = 2 * 1024 * 1024;

const avatarUpload = multer({
  storage: multer.diskStorage({
    destination(_req, file, cb) {
      fs.mkdirSync(AVATAR_DIR, { recursive: true });
      cb(null, AVATAR_DIR);
    },
    filename(_req, file, cb) {
      const extension = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: AVATAR_MAX_SIZE, files: 1 },
  fileFilter(_req, file, cb) {
    if (file.mimetype === "image/jpeg" || file.mimetype === "image/png") {
      return cb(null, true);
    }
    cb(new Error("Unsupported file type. Only JPEG and PNG images are allowed (max 2 MB)."));
  },
});

function publicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 8000}`).replace(/\/+$/, "");
}

function removeLocalUpload(url?: string) {
  if (!url) return;
  const marker = "/uploads/";
  const index = url.indexOf(marker);
  if (index === -1) return;
  const relative = url.slice(index + marker.length);
  const filePath = path.join(__dirname, "../../uploads", relative);
  fs.promises.unlink(filePath).catch(() => undefined);
}

router.post("/me/avatar", verifyToken, avatarUpload.single("avatar"), async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: "Avatar file is required" });
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    removeLocalUpload(user.avatar);

    const relative = path.relative(path.join(__dirname, "../../uploads"), req.file.path).split(path.sep).join("/");
    user.avatar = `${publicBaseUrl()}/uploads/${relative}`;
    await user.save();

    const safeUser = await User.findById(req.userId).select("-password");
    return res.status(200).json({ avatar: user.avatar, user: safeUser });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
});

router.delete("/me/avatar", verifyToken, async (req: Request, res: Response) => {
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
});

export default router;