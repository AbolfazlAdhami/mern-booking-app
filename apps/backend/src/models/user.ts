import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { UserType } from "@mern-booking/shared";

const userSchema = new mongoose.Schema<UserType>({
  email: { type: String, required: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true },
  avatar: { type: String },
});

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 8);
  }
});

const User = mongoose.model<UserType>("User", userSchema);

export default User;
