import { loadSecrets } from "./secrets";
loadSecrets();
import path from "path";

const port = Number(process.env.PORT) || 8000;

export const serverConfig = {
  port,
  frontendUrl: process.env.FRONTEND_URL,
  mongodbConnectionString: process.env.MONGODB_CONNECTION_STRING,
  nodeEnvironment: process.env.NODE_ENV || "development",
};

export const uploadsDirectory = path.resolve(__dirname, "../../uploads");

export const publicBaseUrl = (process.env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, "");

export const databaseConfig = {
  connectionString: serverConfig.mongodbConnectionString,
};
