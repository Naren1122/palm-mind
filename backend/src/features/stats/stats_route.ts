import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import { statsController } from "./stats_controller";

export const statsRouter = Router();

statsRouter.use(authMiddleware);

statsRouter.get("/overview", asyncHandler(statsController.getOverview));
