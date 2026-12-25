import type { Request, Response } from "express";
import { AppError } from "../../shared/utils/app_error";
import type {
  CreateMessageInput,
  ListMessagesQuery,
  MessageIdParams,
} from "../../shared/validators/message_validator";
import type { RoomSlugParams } from "../../shared/validators/room_validator";
import {
  broadcastMessageDeleted,
  broadcastNewMessage,
  broadcastStatsUpdate,
} from "../../sockets/socket_manager";
import { messageService } from "./message_service";

export async function listRoomMessages(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const { slug } = req.params as unknown as RoomSlugParams;
  const query = req.query as unknown as ListMessagesQuery;

  const result = await messageService.listMessagesByRoomSlug(slug, query, {
    id: req.user.id,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: "Messages fetched successfully",
    data: result,
  });
}

export async function createRoomMessage(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const { slug } = req.params as unknown as RoomSlugParams;
  const input = req.body as CreateMessageInput;

  const message = await messageService.createMessage(slug, input, {
    id: req.user.id,
    name: req.user.name,
    role: req.user.role,
  });

  broadcastNewMessage(message.roomSlug, message);
  void broadcastStatsUpdate();

  res.status(201).json({
    success: true,
    message: "Message sent successfully",
    data: { message },
  });
}

export async function deleteMessage(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const { id } = req.params as unknown as MessageIdParams;
  const result = await messageService.deleteMessage(id, {
    id: req.user.id,
    role: req.user.role,
  });

  broadcastMessageDeleted(result.roomSlug, result.messageId);
  void broadcastStatsUpdate();

  res.status(200).json({
    success: true,
    message: "Message deleted successfully",
    data: result,
  });
}

export const messageController = {
  listRoomMessages,
  createRoomMessage,
  deleteMessage,
};
