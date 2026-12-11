import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { UserType } from "@mern-booking/shared";

type AccountRecord = UserType & {
  savedHotelIds?: string[];
  sessionVersion?: number;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
  resetTokenIssuedAt?: Date;
};
const userSchema = new mongoose.Schema<AccountRecord>({
  email: { type: String, required: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true },
  avatar: { type: String },
  savedHotelIds: { type: [String], default: [], select: false },
  sessionVersion: { type: Number, default: 0, select: false },
  resetTokenHash: { type: String, select: false },
  resetTokenExpiresAt: { type: Date, select: false },
  resetTokenIssuedAt: { type: Date, select: false },
});

userSchema.index({ email: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

userSchema.index({ resetTokenHash: 1 }, { sparse: true });

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 8);
  }
});

const User = mongoose.model<AccountRecord>("User", userSchema);

export default User;
