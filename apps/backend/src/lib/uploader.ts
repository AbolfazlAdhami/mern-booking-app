import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

// Resolves to apps/backend/uploads both in dev (src/shared) and after build (dist/shared).
export const UPLOAD_DIR = path.join(__dirname, "../../uploads");

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
]);

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/ogg": ".ogv",
};

const isVideo = (mimetype: string) => VIDEO_MIME_TYPES.has(mimetype);

const storage = multer.diskStorage({
  destination(_req, file, cb) {
    const folder = isVideo(file.mimetype) ? "videos" : "images";
    const destination = path.join(UPLOAD_DIR, folder);
    fs.mkdirSync(destination, { recursive: true });
    cb(null, destination);
  },
  filename(_req, file, cb) {
    const extension =
      path.extname(file.originalname).toLowerCase() ||
      MIME_EXTENSIONS[file.mimetype] ||
      "";
    cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  },
});

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

const upload = multer({
  storage,
  limits: {
    // Multer can only enforce one size for the whole request, so videos get the
    // larger cap and images are re-checked by validateImageSizes below.
    fileSize: MAX_VIDEO_SIZE,
    files: 9,
  },
  fileFilter(_req, file, cb) {
    if (IMAGE_MIME_TYPES.has(file.mimetype) || VIDEO_MIME_TYPES.has(file.mimetype)) {
      return cb(null, true);
    }
    cb(
      new Error(
        "Unsupported file type. Allowed images: JPEG, PNG, WebP, GIF, AVIF. Allowed videos: MP4, WebM, MOV, OGG.",
      ),
    );
  },
});

// imageFiles: up to 6 images, videoFiles: up to 3 videos.
export const hotelMediaUpload = upload.fields([
  { name: "imageFiles", maxCount: 6 },
  { name: "videoFiles", maxCount: 3 },
]);

export function filesFor(req: { files?: Express.Multer.File[] | { [field: string]: Express.Multer.File[] } }, field: string) {
  if (!req.files || Array.isArray(req.files)) return [];
  return req.files[field] ?? [];
}

export function allFiles(req: { files?: Express.Multer.File[] | { [field: string]: Express.Multer.File[] } }) {
  if (!req.files) return [];
  return Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
}

function publicBaseUrl() {
  const base = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 8000}`;
  return base.replace(/\/+$/, "");
}

// Turns multer file paths into URLs the frontend can render directly.
export function toPublicUrls(files: Express.Multer.File[] = []) {
  return files.map((file) => {
    const relativePath = path.relative(UPLOAD_DIR, file.path).split(path.sep).join("/");
    return `${publicBaseUrl()}/uploads/${relativePath}`;
  });
}

export function removeFiles(files: Express.Multer.File[] = []) {
  for (const file of files) {
    fs.promises.unlink(file.path).catch(() => undefined);
  }
}

export function validateImageSizes(
  req: { files?: Express.Multer.File[] | { [field: string]: Express.Multer.File[] } },
  res: { status: (code: number) => { json: (body: unknown) => unknown } },
  next: () => void,
) {
  const oversized = filesFor(req, "imageFiles").filter((file) => file.size > MAX_IMAGE_SIZE);
  if (oversized.length > 0) {
    removeFiles(allFiles(req));
    return res.status(400).json({ message: "Each image must be 5 MB or smaller" });
  }
  next();
}

export { upload, MAX_IMAGE_SIZE, MAX_VIDEO_SIZE };
