import { z } from "zod";

export const createRoomFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Room name must be at least 2 characters")
    .max(60, "Room name cannot exceed 60 characters"),
  description: z
    .string()
    .trim()
    .max(200, "Description cannot exceed 200 characters")
    .optional(),
});

export type CreateRoomFormValues = z.infer<typeof createRoomFormSchema>;
