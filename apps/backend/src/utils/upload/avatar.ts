import crypto from "crypto";
import { uploadsDirectory } from "../../conf";
import fs from "fs";
import multer from "multer";
import path from "path";

const AVATAR_DIR = path.join(uploadsDirectory, "avatars");
const AVATAR_MAX_SIZE = 2 * 1024 * 1024;

export const avatarUpload = multer({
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

export function removeLocalUpload(url?: string) {
  if (!url) return;
  const marker = "/uploads/";
  const index = url.indexOf(marker);
  if (index === -1) return;
  const relative = url.slice(index + marker.length);
  const filePath = path.join(uploadsDirectory, relative);
  fs.promises.unlink(filePath).catch(() => undefined);
}
