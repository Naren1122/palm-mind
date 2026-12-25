import { z } from "zod";
import {
  DEFAULT_PAGINATION,
  USER_ROLES,
} from "../constants/app_constants";
import {
  emailSchema,
  nameSchema,
  objectIdSchema,
  strongPasswordSchema,
  userRoleSchema,
} from "./common_validator";

export const userIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(DEFAULT_PAGINATION.MAX_USERS_LIMIT)
    .default(DEFAULT_PAGINATION.USERS_LIMIT),
  search: z.string().trim().max(100).optional(),
  role: userRoleSchema.optional(),
});

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: strongPasswordSchema,
  role: z.literal(USER_ROLES.USER).default(USER_ROLES.USER),
  isEmailVerified: z.boolean().default(false),
});

// Email is intentionally immutable after account creation
export const updateUserSchema = z
  .object({
    name: nameSchema.optional(),
    role: userRoleSchema.optional(),
    avatar: z.string().trim().url("Avatar must be a valid URL").optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one editable field must be provided",
  });

export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
