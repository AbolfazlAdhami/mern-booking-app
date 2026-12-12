import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { databaseConfig, publicBaseUrl } from "../conf";
import Hotel from "../models/hotel";
import User from "../models/user";
import type { BookingType, HotelType } from "@mern-booking/shared";

type SeedUser = {
  _id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

type SeedBooking = Omit<BookingType, "_id" | "checkIn" | "checkOut"> & {
  checkIn: string;
  checkOut: string;
};

type SeedHotel = Omit<HotelType, "_id" | "lastUpdated" | "bookings"> & {
  lastUpdated: string;
  bookings: SeedBooking[];
};

const DATA_DIR = path.join(__dirname, "../../../../data");
const SEED_IMAGES_DIR = path.join(__dirname, "../../uploads/images/seed");

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")) as T;
}

// Mock files use http://localhost:8000; honour PUBLIC_BASE_URL when it changes.
function withPublicBaseUrl(url: string) {
  return url.replace(/^https?:\/\/localhost:\d+/, publicBaseUrl);
}

function stageImages() {
  const sourceDir = path.join(DATA_DIR, "hotel_images");
  fs.mkdirSync(SEED_IMAGES_DIR, { recursive: true });

  const images = fs.readdirSync(sourceDir).filter((file) => !file.startsWith("."));
  for (const image of images) {
    fs.copyFileSync(path.join(sourceDir, image), path.join(SEED_IMAGES_DIR, image));
  }

  return images.length;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Use seed-production.js for an insert-only production demo seed.");
  const users = readJson<SeedUser[]>("test-users.json");
  const hotels = readJson<SeedHotel[]>("test-hotels.json");

  const imageCount = stageImages();
  console.log(`📁 Staged ${imageCount} images in ${path.relative(process.cwd(), SEED_IMAGES_DIR)}`);

  await mongoose.connect(databaseConfig.connectionString as string);
  console.log("🔌 Connected to MongoDB");

  for (const seedUser of users) {
    const { _id, ...fields } = seedUser;
    await User.updateOne(
      { email: fields.email },
      { $set: fields, $setOnInsert: { _id: new mongoose.Types.ObjectId(_id) } },
      { upsert: true },
    );
  }

  for (const seedHotel of hotels) {
    const { lastUpdated, bookings, imageUrls, videoUrls, ...fields } = seedHotel;

    await Hotel.updateOne(
      { userId: seedHotel.userId, name: seedHotel.name },
      {
        $set: {
          ...fields,
          imageUrls: imageUrls.map(withPublicBaseUrl),
          videoUrls: videoUrls.map(withPublicBaseUrl),
          status: "approved",
          bookings: bookings.map((booking) => ({
            ...booking,
            status: booking.status || "pending",
            checkIn: new Date(booking.checkIn),
            checkOut: new Date(booking.checkOut),
          })),
          lastUpdated: new Date(lastUpdated),
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  const hotelCount = await Hotel.countDocuments({ userId: { $in: users.map((user) => user._id) } });

  console.log(`👤 Seeded ${users.length} users`);
  console.log(`🏨 Seeded ${hotels.length} hotels (${hotelCount} total for seed users)`);
  console.log(`🔑 Demo login: ${users[0].email} / Password123!`);
}

main()
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
