import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import { validateRequest } from "../../shared/middlewares/validate_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import {
  createMessageSchema,
  listMessagesQuerySchema,
  messageIdParamsSchema,
} from "../../shared/validators/message_validator";
import { roomSlugParamsSchema } from "../../shared/validators/room_validator";
import { messageController } from "./message_controller";

export const roomMessagesRouter = Router({ mergeParams: true });

roomMessagesRouter.use(authMiddleware);

roomMessagesRouter.get(
  "/",
  validateRequest(roomSlugParamsSchema, "params"),
  validateRequest(listMessagesQuerySchema, "query"),
  asyncHandler(messageController.listRoomMessages) // if asyncHandler pass vayo vaney controller run else global error handler run huney cha.
);

roomMessagesRouter.post(
  "/",
  validateRequest(roomSlugParamsSchema, "params"),
  validateRequest(createMessageSchema, "body"),
  asyncHandler(messageController.createRoomMessage)
);

export const messageRouter = Router();

messageRouter.use(authMiddleware);

messageRouter.delete(
  "/:id",
  validateRequest(messageIdParamsSchema, "params"),
  asyncHandler(messageController.deleteMessage)
);
