import "dotenv/config";
import { loadSecrets } from "../conf/secrets";
loadSecrets();
import mongoose from "mongoose";
import User from "../models/user";
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 8 || Buffer.byteLength(password) > 72) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (8–72 UTF-8 bytes) for this command.");
  await mongoose.connect(process.env.MONGODB_CONNECTION_STRING!);
  const existing = await User.findOne({ email }).collation({ locale: "en", strength: 2 });
  if (existing) { existing.role = "admin"; await existing.save(); }
  else await new User({ email, password, firstName: process.env.ADMIN_FIRST_NAME || "Site", lastName: process.env.ADMIN_LAST_NAME || "Administrator", role: "admin" }).save();
  console.log("Administrator account is ready. No demo accounts were installed.");
  await mongoose.disconnect();
}
main().catch(() => { console.error("Could not create administrator. Check credentials and database configuration."); process.exitCode = 1; });
