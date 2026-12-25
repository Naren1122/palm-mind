import { z } from "zod";
import {
  emailFieldSchema,
  nameFieldSchema,
  strongPasswordFieldSchema,
} from "@/features/auth/auth_schema";

export const createUserFormSchema = z.object({
  name: nameFieldSchema,
  email: emailFieldSchema,
  password: strongPasswordFieldSchema,
  isEmailVerified: z.boolean(),
});

// Email is intentionally immutable after account creation
export const editUserFormSchema = z.object({
  name: nameFieldSchema,
  role: z.enum(["user", "admin"]),
});

export const profileFormSchema = z.object({
  name: nameFieldSchema,
});

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;
export type EditUserFormValues = z.infer<typeof editUserFormSchema>;
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
