import { z } from "zod";

export const messageFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export type MessageFormValues = z.infer<typeof messageFormSchema>;
