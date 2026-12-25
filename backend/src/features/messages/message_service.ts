import mongoose, { type FilterQuery } from "mongoose";
import { CACHE_KEYS, USER_ROLES } from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import type { AuthenticatedUser } from "../../shared/types/express";
import { AppError } from "../../shared/utils/app_error";
import type {
  CreateMessageInput,
  ListMessagesQuery,
} from "../../shared/validators/message_validator";
import { canUserAccessRoom, RoomModel } from "../rooms/room_model";
import {
  type IMessage,
  MESSAGE_TYPES,
  type MessageDTO,
  MessageModel,
  toMessageDTO,
} from "./message_model";

export interface CursorPaginatedMessagesResult {
  messages: MessageDTO[];
  nextCursor: string | null;
  hasMore: boolean;
}

async function invalidateMessageCaches(): Promise<void> {
  await Promise.all([
    cacheService.del(CACHE_KEYS.STATS_OVERVIEW),
    cacheService.del(CACHE_KEYS.ROOMS_LIST),
  ]);
}

async function getAccessibleRoomOrThrow(
  slug: string,
  actor: Pick<AuthenticatedUser, "id" | "role">
) {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug })
    .select("_id slug isDefault roomType members")
    .lean();

  if (!room) {
    throw new AppError("Chat room not found", 404, "ROOM_NOT_FOUND");
  }

  if (!canUserAccessRoom(room, actor.id, actor.role)) {
    throw new AppError(
      "Admin approval is required to access this room",
      403,
      "ROOM_ACCESS_REQUIRED"
    );
  }

  return room;
}

export async function listMessagesByRoomSlug(
  slug: string,
  query: ListMessagesQuery,
  actor: Pick<AuthenticatedUser, "id" | "role">
): Promise<CursorPaginatedMessagesResult> {
  const room = await getAccessibleRoomOrThrow(slug, actor);

  const filter: FilterQuery<IMessage> = { roomSlug: room.slug };

  if (query.cursor) {
    filter.createdAt = { $lt: new Date(query.cursor) };
  }

  // Fetch limit + 1 to check whether older messages exist without an extra count query
  const rows = await MessageModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(query.limit + 1)
    .lean();

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const oldestRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && oldestRow ? oldestRow.createdAt.toISOString() : null;

  // Reverse so chat UI renders oldest -> newest chronologically
  const messages = pageRows.reverse().map(toMessageDTO);

  return {
    messages,
    nextCursor,
    hasMore,
  };
}

export async function createMessage(
  slug: string,
  input: CreateMessageInput,
  sender: Pick<AuthenticatedUser, "id" | "name" | "role">
): Promise<MessageDTO> {
  const room = await getAccessibleRoomOrThrow(slug, sender);

  const message = await MessageModel.create({
    room: room._id,
    roomSlug: room.slug,
    sender: new mongoose.Types.ObjectId(sender.id),
    senderName: sender.name,
    content: input.content,
    type: MESSAGE_TYPES.TEXT,
    ...(input.clientTempId ? { clientTempId: input.clientTempId } : {}),
  });

  await invalidateMessageCaches();

  return toMessageDTO(message);
}

export async function createSystemMessage(
  slug: string,
  content: string
): Promise<MessageDTO | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  const room = await RoomModel.findOne({ slug: normalizedSlug })
    .select("_id slug")
    .lean();

  if (!room) {
    return null;
  }

  const message = await MessageModel.create({
    room: room._id,
    roomSlug: room.slug,
    sender: null,
    senderName: "System",
    content,
    type: MESSAGE_TYPES.SYSTEM,
  });

  await invalidateMessageCaches();

  return toMessageDTO(message);
}

export async function deleteMessage(
  messageId: string,
  actor: Pick<AuthenticatedUser, "id" | "role">
): Promise<{ messageId: string; roomSlug: string }> {
  const message = await MessageModel.findById(messageId)
    .select("_id sender roomSlug")
    .lean();

  if (!message) {
    throw new AppError("Message not found", 404, "MESSAGE_NOT_FOUND");
  }

  const isAdmin = actor.role === USER_ROLES.ADMIN;
  const isOwner = message.sender?.toString() === actor.id;

  if (!isAdmin && !isOwner) {
    throw new AppError(
      "You do not have permission to delete this message",
      403,
      "FORBIDDEN"
    );
  }

  await MessageModel.findByIdAndDelete(message._id);
  await invalidateMessageCaches();

  return {
    messageId: message._id.toString(),
    roomSlug: message.roomSlug,
  };
}

export const messageService = {
  listMessagesByRoomSlug,
  createMessage,
  createSystemMessage,
  deleteMessage,
};
