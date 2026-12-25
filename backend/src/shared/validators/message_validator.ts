import { z } from "zod";
import { DEFAULT_PAGINATION } from "../constants/app_constants";
import { objectIdSchema } from "./common_validator";
import { roomSlugParamsSchema } from "./room_validator";

export const messageIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const listMessagesQuerySchema = z.object({
  cursor: z
    .string()
    .datetime({ offset: true, message: "Cursor must be a valid ISO timestamp" })
    .optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(DEFAULT_PAGINATION.MAX_MESSAGES_LIMIT)
    .default(DEFAULT_PAGINATION.MESSAGES_LIMIT),
});

export const createMessageSchema = z.object({
  content: z
    .string({ required_error: "Message content is required" })
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
  clientTempId: z.string().trim().max(100).optional(),
});

export const socketSendMessageSchema = createMessageSchema.extend({
  slug: roomSlugParamsSchema.shape.slug,
});

export type MessageIdParams = z.infer<typeof messageIdParamsSchema>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
export type SocketSendMessageInput = z.infer<typeof socketSendMessageSchema>;
