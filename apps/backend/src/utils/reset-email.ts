import nodemailer from "nodemailer";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export function resetEmailConfigured() {
  if (process.env.NODE_ENV !== "production") return true;
  try {
    return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM && process.env.FRONTEND_URL && new URL(process.env.FRONTEND_URL).protocol === "https:");
  } catch { return false; }
}
export async function sendPasswordResetEmail(to: string, token: string) {
  const origin = process.env.FRONTEND_URL || "http://localhost:3000";
  const url = new URL("/reset-password", origin);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("Password reset requires an HTTPS frontend URL");
  // Fragments are not sent to the server or included in HTTP access logs.
  url.hash = new URLSearchParams({ token }).toString();
  const message = { to, subject: "Reset your MernBooking password", text: `Open this link to choose a new password:\n\n${url.href}\n\nThis link expires in 30 minutes and can be used once. If you did not request it, you can ignore this email.` };
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = port === 465;
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure,
      requireTLS: process.env.NODE_ENV === "production" && !secure,
      ...(process.env.SMTP_USER && { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }),
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
    });
    await transport.sendMail({ from: process.env.MAIL_FROM, ...message });
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
  const directory = path.resolve(process.env.MAIL_OUTBOX_DIR || path.join(__dirname, "../../.local/mail"));
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const destination = path.join(directory, `${randomUUID()}.json`);
  await fs.writeFile(`${destination}.tmp`, JSON.stringify(message, null, 2), { mode: 0o600, flag: "wx" });
  await fs.rename(`${destination}.tmp`, destination);
}
