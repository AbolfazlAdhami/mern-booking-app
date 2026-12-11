import { readFileSync } from "node:fs";
export function loadSecrets() {
  for (const name of ["JWT_SECRET_KEY", "SMTP_PASSWORD", "MONGO_PASSWORD"]) {
    const file = process.env[`${name}_FILE`];
    if (file) process.env[name] = readFileSync(file, "utf8").trim();
  }
  if (!process.env.MONGODB_CONNECTION_STRING && process.env.MONGO_HOST) {
    const username = encodeURIComponent(process.env.MONGO_USERNAME || "booking");
    const password = encodeURIComponent(process.env.MONGO_PASSWORD || "");
    process.env.MONGODB_CONNECTION_STRING = `mongodb://${username}:${password}@${process.env.MONGO_HOST}/${process.env.MONGO_DATABASE || "booking"}?authSource=admin`;
  }
  if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET_KEY || process.env.JWT_SECRET_KEY.length < 32)) throw new Error("Production requires a JWT secret of at least 32 characters.");
}
