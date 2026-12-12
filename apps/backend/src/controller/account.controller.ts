import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import User from "../models/user";
import { clearSessionCookie, setSessionCookie } from "../utils/session";
import { resetEmailConfigured, sendPasswordResetEmail } from "../utils/reset-email";

const clearReset = { resetTokenHash: 1, resetTokenExpiresAt: 1, resetTokenIssuedAt: 1 };
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const genericResetMessage = "If an account exists for that email, a password reset link will be sent. Check your inbox and spam folder.";

export async function updateProfile(req: Request, res: Response) {
  try {
    const user = await User.findById(req.userId).select("+sessionVersion");
    if (!user) return res.status(401).json({ message: "Please sign in again." });
    const emailChanged = req.body.email !== undefined && req.body.email !== user.email.toLowerCase();
    if (emailChanged && (!req.body.currentPassword || !(await bcrypt.compare(req.body.currentPassword, user.password)))) {
      return res.status(400).json({ message: "Enter your current password to change your email address." });
    }
    const fields = Object.fromEntries(["firstName", "lastName", "email"].filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
    const updated = await User.findOneAndUpdate(
      { _id: req.userId, password: user.password },
      {
        $set: fields,
        ...(emailChanged && { $inc: { sessionVersion: 1 }, $unset: clearReset }),
      },
      { returnDocument: "after", runValidators: true },
    ).select("+sessionVersion");
    if (!updated) return res.status(409).json({ message: "Your account changed. Sign in again before saving." });
    if (emailChanged) setSessionCookie(res, updated);
    const safe = await User.findById(req.userId).select("-password");
    return res.json(safe);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) return res.status(409).json({ message: "That email address is already in use." });
    return res.status(500).json({ message: "Could not save your profile." });
  }
}

export async function changePassword(req: Request, res: Response) {
  try {
    const user = await User.findById(req.userId);
    if (!user || !(await bcrypt.compare(req.body.currentPassword, user.password))) return res.status(400).json({ message: "Your current password is incorrect." });
    if (await bcrypt.compare(req.body.newPassword, user.password)) return res.status(400).json({ message: "Choose a password different from your current password." });
    const password = await bcrypt.hash(req.body.newPassword, 8);
    const updated = await User.updateOne(
      { _id: req.userId, password: user.password },
      {
        $set: { password },
        $inc: { sessionVersion: 1 },
        $unset: clearReset,
      },
    );
    if (!updated.matchedCount) return res.status(409).json({ message: "Your password changed. Please sign in again." });
    clearSessionCookie(res);
    return res.json({ message: "Password updated. Sign in again with your new password." });
  } catch {
    return res.status(500).json({ message: "Could not change your password." });
  }
}

export async function forgotPassword(req: Request, res: Response) {
  if (!resetEmailConfigured()) return res.status(503).json({ message: "Password recovery is temporarily unavailable. Please try again later." });
  try {
    const token = randomBytes(32).toString("hex");
    const hash = tokenHash(token);
    const now = new Date();
    const user = await User.findOneAndUpdate(
      { email: req.body.email, $or: [{ resetTokenIssuedAt: { $exists: false } }, { resetTokenIssuedAt: { $lte: new Date(now.getTime() - 60_000) } }] },
      { $set: { resetTokenHash: hash, resetTokenIssuedAt: now, resetTokenExpiresAt: new Date(now.getTime() + 30 * 60_000) } },
      { returnDocument: "after" },
    ).collation({ locale: "en", strength: 2 });
    // Deliver after responding so SMTP timing does not reveal whether the account exists.
    if (user)
      void sendPasswordResetEmail(user.email, token).catch(async () => {
        await User.updateOne({ _id: user._id, resetTokenHash: hash }, { $unset: clearReset }).catch(() => undefined);
        console.error("Password reset email delivery failed.");
      });
    return res.json({ message: genericResetMessage });
  } catch {
    return res.status(503).json({ message: "Password recovery is temporarily unavailable. Please try again later." });
  }
}

export async function resetPassword(req: Request, res: Response) {
  try {
    const hash = tokenHash(req.body.token);
    const user = await User.findOne({ resetTokenHash: hash, resetTokenExpiresAt: { $gt: new Date() } });
    if (!user) return res.status(400).json({ message: "This reset link is invalid or expired. Request a new link." });
    if (await bcrypt.compare(req.body.newPassword, user.password)) return res.status(400).json({ message: "Choose a password different from your current password." });
    const password = await bcrypt.hash(req.body.newPassword, 8);
    const updated = await User.updateOne(
      { _id: user._id, resetTokenHash: hash, resetTokenExpiresAt: { $gt: new Date() }, password: user.password },
      {
        $set: { password },
        $inc: { sessionVersion: 1 },
        $unset: clearReset,
      },
    );
    if (!updated.matchedCount) return res.status(400).json({ message: "This reset link is invalid or expired. Request a new link." });
    clearSessionCookie(res);
    return res.json({ message: "Password reset. Sign in with your new password." });
  } catch {
    return res.status(500).json({ message: "Could not reset your password." });
  }
}
