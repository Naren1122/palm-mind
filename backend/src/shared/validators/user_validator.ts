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
  role: userRoleSchema.default(USER_ROLES.USER),
  isEmailVerified: z.boolean().default(false),
});

export const updateUserSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
    role: userRoleSchema.optional(),
    avatar: z.string().trim().url("Avatar must be a valid URL").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
