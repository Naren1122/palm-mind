import { z } from "zod";

export const roomSlugParamsSchema = z.object({
  slug: z
    .string({ required_error: "Room slug is required" })
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Room slug must contain lowercase letters, numbers, and hyphens only"
    )
    .max(80, "Room slug cannot exceed 80 characters"),
});

export const createRoomSchema = z.object({
  name: z
    .string({ required_error: "Room name is required" })
    .trim()
    .min(2, "Room name must be at least 2 characters")
    .max(60, "Room name cannot exceed 60 characters"),
  description: z
    .string()
    .trim()
    .max(200, "Description cannot exceed 200 characters")
    .optional()
    .default(""),
});

export type RoomSlugParams = z.infer<typeof roomSlugParamsSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
