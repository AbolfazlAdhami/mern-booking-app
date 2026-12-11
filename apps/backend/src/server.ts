import { expirePendingBookings } from "./utils/booking-rules";
import "dotenv/config";
import mongoose from "mongoose";
import app from "./app";
import { serverConfig } from "./conf";

export async function startServer(): Promise<void> {
  const connectionString = serverConfig.mongodbConnectionString;
  if (!connectionString) {
    throw new Error("MONGODB_CONNECTION_STRING is required");
  }

  await mongoose.connect(connectionString);

  await expirePendingBookings();
  setInterval(() => { void expirePendingBookings().catch(() => console.error("Booking expiry check failed")); }, 60000).unref();

  app.listen(serverConfig.port, () => {
    console.log(`✅ Server is running on http://localhost:${serverConfig.port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("❌ Failed to start server:", error);
  process.exitCode = 1;
});
