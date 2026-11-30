import mongoose from "mongoose";
import app from "./app";
import { serverConfig } from "./conf";

export async function startServer(): Promise<void> {
  const connectionString = serverConfig.mongodbConnectionString;
  if (!connectionString) {
    throw new Error("MONGODB_CONNECTION_STRING is required");
  }

  await mongoose.connect(connectionString);

  app.listen(serverConfig.port, () => {
    console.log(`✅ Server is running on http://localhost:${serverConfig.port}`);
  });
}