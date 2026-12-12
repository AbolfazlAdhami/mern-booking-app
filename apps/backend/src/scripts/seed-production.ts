import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { databaseConfig, publicBaseUrl, uploadsDirectory } from "../conf";
import Hotel from "../models/hotel";
import User from "../models/user";
import type { HotelType } from "@mern-booking/shared";

type DemoUser = { _id: string; email: string; firstName: string; lastName: string; role: "user" | "admin"; avatar?: string };
const dataDirectory = path.resolve(__dirname, "../../../../data");
const publicUrl = (url: string) => url.replace(/^https?:\/\/localhost:\d+/, publicBaseUrl);

async function main() {
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password || password.length < 12 || Buffer.byteLength(password) > 72 || password === "Password123!") {
    throw new Error("Set SEED_DEMO_PASSWORD to a private password of at least 12 characters and at most 72 UTF-8 bytes.");
  }
  const users: DemoUser[] = JSON.parse(fs.readFileSync(path.join(dataDirectory, "test-users.json"), "utf8"));
  const hotels: HotelType[] = JSON.parse(fs.readFileSync(path.join(dataDirectory, "test-hotels.json"), "utf8"));
  const images = path.join(uploadsDirectory, "images/seed");
  fs.mkdirSync(images, { recursive: true });
  for (const file of fs.readdirSync(path.join(dataDirectory, "hotel_images"))) {
    if (file.startsWith(".")) continue;
    try { fs.copyFileSync(path.join(dataDirectory, "hotel_images", file), path.join(images, file), fs.constants.COPYFILE_EXCL); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  }
  await mongoose.connect(databaseConfig.connectionString as string);
  await User.init();
  const passwordHash = await bcrypt.hash(password, 12);
  const ownerIds = new Map<string, string>();
  let addedUsers = 0, addedHotels = 0;
  for (const user of users) {
    // Insert only: never reset an existing account's password, role or profile.
    const result = await User.updateOne({ email: user.email }, { $setOnInsert: {
      email: user.email, firstName: user.firstName, lastName: user.lastName,
      password: passwordHash, role: user.role,
      ...(user.avatar && { avatar: publicUrl(user.avatar) }),
    } }, { upsert: true, runValidators: true }).collation({ locale: "en", strength: 2 });
    addedUsers += result.upsertedCount;
    const owner = await User.findOne({ email: user.email }).collation({ locale: "en", strength: 2 }).orFail();
    ownerIds.set(user._id, String(owner._id));
  }
  for (const hotel of hotels) {
    const userId = ownerIds.get(hotel.userId);
    if (!userId) throw new Error("Demo hotel has no matching owner.");
    // Preserve all existing bookings, moderation decisions, inventory and host edits.
    const id = createHash("sha256").update(`production-demo:${userId}:${hotel.name}`).digest("hex").slice(0, 24);
    if (await Hotel.exists({ $or: [{ _id: id }, { userId, name: hotel.name }] })) continue;
    const standard = { id: "standard", name: "Standard room", roomCount: 2, pricePerNight: hotel.pricePerNight, adultCount: hotel.adultCount, childCount: hotel.childCount };
    const suite = { ...standard, id: "suite", name: "Suite", roomCount: 1, pricePerNight: Math.round(hotel.pricePerNight * 1.5 * 100) / 100 };
    try { await Hotel.create({ ...hotel, _id: id, userId,
      imageUrls: hotel.imageUrls.map(publicUrl), videoUrls: hotel.videoUrls.map(publicUrl),
      description: `[Demo property] ${hotel.description}`,
      status: "approved", bookings: [], lastUpdated: new Date(), roomCount: 3,
      roomTypes: [standard, suite], blockedDates: [], isPaused: false, inventoryVersion: 0,
    }); addedHotels++; }
    catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
  }
  console.log(`Demo seed complete: added ${addedUsers} accounts and ${addedHotels} hotels. Existing records were preserved.`);
  console.log("Demo administrator: demo@booking.dev. Guest: sara@booking.dev. New accounts use the password you supplied; it is never printed.");
}

main().catch((error) => { console.error("Demo seed failed:", error instanceof Error ? error.message : "Unknown error"); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect(); });
