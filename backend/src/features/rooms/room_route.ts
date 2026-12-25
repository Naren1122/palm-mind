import { Router } from "express";
import { USER_ROLES } from "../../shared/constants/app_constants";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import { authorizeRoles } from "../../shared/middlewares/authorize_middleware";
import { validateRequest } from "../../shared/middlewares/validate_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import {
  createRoomSchema,
  roomSlugParamsSchema,
} from "../../shared/validators/room_validator";
import { roomController } from "./room_controller";

export const roomRouter = Router();

roomRouter.use(authMiddleware);

roomRouter.get("/", asyncHandler(roomController.listRooms));

roomRouter.get(
  "/:slug",
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.getRoom)
);

roomRouter.post(
  "/",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(createRoomSchema, "body"),
  asyncHandler(roomController.createRoom)
);

roomRouter.delete(
  "/:slug",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.deleteRoom)
);
