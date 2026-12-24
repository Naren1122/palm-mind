import mongoose from "mongoose";
import dns from "node:dns";
import { envConfig } from "./env_config";

dns.setDefaultResultOrder("ipv4first");
if (envConfig.MONGODB_URI.startsWith("mongodb+srv://")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => {
    console.info("✅ MongoDB Connected successfully.");
  });

  mongoose.connection.on("error", (error: Error) => {
    console.error("[MongoDB] Connection error:", error.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("❌[MongoDB] Disconnected");
  });

  await mongoose.connect(envConfig.MONGODB_URI);
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}
