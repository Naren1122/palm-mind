import { Router } from "express";
import { USER_ROLES } from "../../shared/constants/app_constants";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import { authorizeRoles } from "../../shared/middlewares/authorize_middleware";
import { validateRequest } from "../../shared/middlewares/validate_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import {
  createDirectRoomSchema,
  createRoomSchema,
  roomMemberParamsSchema,
  roomSlugParamsSchema,
} from "../../shared/validators/room_validator";
import { roomController } from "./room_controller";

export const roomRouter = Router();

roomRouter.use(authMiddleware);

roomRouter.get("/", asyncHandler(roomController.listRooms));

// Start or open a 1-to-1 direct conversation
roomRouter.post(
  "/direct",
  validateRequest(createDirectRoomSchema, "body"),
  asyncHandler(roomController.createDirectRoom)
);

roomRouter.post(
  "/",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(createRoomSchema, "body"),
  asyncHandler(roomController.createRoom)
);

roomRouter.get(
  "/:slug",
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.getRoom)
);

roomRouter.post(
  "/:slug/request-join",
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.requestJoinRoom)
);

roomRouter.post(
  "/:slug/leave",
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.leaveRoom)
);

// Admin room membership & approval routes
roomRouter.get(
  "/:slug/members",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.getRoomMembers)
);

roomRouter.post(
  "/:slug/requests/:userId/approve",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomMemberParamsSchema, "params"),
  asyncHandler(roomController.approveJoinRequest)
);

roomRouter.post(
  "/:slug/requests/:userId/reject",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomMemberParamsSchema, "params"),
  asyncHandler(roomController.rejectJoinRequest)
);

roomRouter.delete(
  "/:slug/members/:userId",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomMemberParamsSchema, "params"),
  asyncHandler(roomController.removeRoomMember)
);

roomRouter.delete(
  "/:slug",
  authorizeRoles(USER_ROLES.ADMIN),
  validateRequest(roomSlugParamsSchema, "params"),
  asyncHandler(roomController.deleteRoom)
);
