import http from "http";
import { createApp } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db_config";
import { envConfig } from "./config/env_config";
import { disconnectRedis, initRedis } from "./config/redis_config";
import { closeSocketServer, initSocketServer } from "./sockets/socket_manager";

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await initRedis();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(envConfig.PORT, () => {
    console.info(
      `[Server] PalmPulse API running on http://localhost:${envConfig.PORT} (${envConfig.NODE_ENV})`
    );
  });

  const gracefulShutdown = async (signal: string): Promise<void> => {
    console.info(`[Server] ${signal} received — shutting down gracefully`);
    httpServer.close(async () => {
      await Promise.all([
        closeSocketServer(),
        disconnectRedis(),
        disconnectDatabase(),
      ]);
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
}

bootstrap().catch((error: unknown) => {
  console.error("[Server] Failed to start:", error);
  process.exit(1);
});
