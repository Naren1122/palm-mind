import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import { envConfig } from "./config/env_config";
import { isRedisConnected } from "./config/redis_config";
import { authRouter } from "./features/auth/auth_route";
import {
  messageRouter,
  roomMessagesRouter,
} from "./features/messages/message_route";
import { roomRouter } from "./features/rooms/room_route";
import { statsRouter } from "./features/stats/stats_route";
import { userRouter } from "./features/users/user_route";
import { errorMiddleware } from "./shared/middlewares/error_middleware";
import { apiRateLimiter } from "./shared/middlewares/rate_limit_middleware";
import { AppError } from "./shared/utils/app_error";

export function createApp(): Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: envConfig.CLIENT_URL,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "PalmPulse API is healthy",
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
        cache: isRedisConnected() ? "redis" : "in-memory-fallback",
      },
    });
  });

  app.use("/api", apiRateLimiter);
  app.use("/api/auth", authRouter);
  app.use("/api/users", userRouter);
  app.use("/api/rooms/:slug/messages", roomMessagesRouter);
  app.use("/api/rooms", roomRouter);
  app.use("/api/messages", messageRouter);
  app.use("/api/stats", statsRouter);

  app.use((_req: Request, _res: Response, next) => {
    next(new AppError("Route not found", 404, "NOT_FOUND"));
  });

  app.use(errorMiddleware);

  return app;
}
