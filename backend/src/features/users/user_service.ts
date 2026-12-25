import type { FilterQuery } from "mongoose";
import {
  CACHE_KEYS,
  USER_ROLES,
  type UserRole,
} from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import { AppError } from "../../shared/utils/app_error";
import type {
  CreateUserInput,
  ListUsersQuery,
  UpdateUserInput,
} from "../../shared/validators/user_validator";
import {
  type IUser,
  toUserDTO,
  type UserDTO,
  UserModel,
} from "./user_model";

export interface PaginatedUsersResult {
  users: UserDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DirectoryUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureAnotherAdminExists(excludeUserId: string): Promise<void> {
  const remainingAdmins = await UserModel.countDocuments({
    _id: { $ne: excludeUserId },
    role: USER_ROLES.ADMIN,
  });

  if (remainingAdmins === 0) {
    throw new AppError(
      "Cannot remove or demote the last remaining admin account",
      400,
      "LAST_ADMIN_PROTECTED"
    );
  }
}

export async function listUsers(
  query: ListUsersQuery
): Promise<PaginatedUsersResult> {
  const filter: FilterQuery<IUser> = {};

  if (query.role) {
    filter.role = query.role;
  }

  if (query.search) {
    const safeSearch = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: safeSearch }, { email: safeSearch }];
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    UserModel.countDocuments(filter),
  ]);

  return {
    users: users.map(toUserDTO),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

// Minimal safe user directory so any authenticated user can start a 1-to-1 DM
export async function listDirectoryUsers(
  excludeUserId: string,
  search?: string
): Promise<DirectoryUserDTO[]> {
  const filter: FilterQuery<IUser> = {
    _id: { $ne: excludeUserId },
  };

  if (search && search.trim().length > 0) {
    const safeSearch = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: safeSearch }, { email: safeSearch }];
  }

  const users = await UserModel.find(filter)
    .select("_id name email role")
    .sort({ name: 1 })
    .limit(50)
    .lean();

  return users.map((user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  }));
}

export async function getUserById(userId: string): Promise<UserDTO> {
  const user = await UserModel.findById(userId).lean();

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return toUserDTO(user);
}

export async function createUser(input: CreateUserInput): Promise<UserDTO> {
  const existingUser = await UserModel.findOne({ email: input.email })
    .select("_id")
    .lean();

  if (existingUser) {
    throw new AppError(
      "A user with this email already exists",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    password: input.password,
    role: USER_ROLES.USER, // Admins can only create member accounts
    isEmailVerified: input.isEmailVerified,
  });

  await cacheService.del(CACHE_KEYS.STATS_OVERVIEW);

  return toUserDTO(user);
}

export async function updateUser(
  targetUserId: string,
  input: UpdateUserInput,
  actorRole: UserRole
): Promise<UserDTO> {
  const user = await UserModel.findById(targetUserId);

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  if (input.role !== undefined && actorRole !== USER_ROLES.ADMIN) {
    throw new AppError(
      "Only admins can change user roles",
      403,
      "FORBIDDEN"
    );
  }

  if (
    input.role &&
    input.role !== USER_ROLES.ADMIN &&
    user.role === USER_ROLES.ADMIN
  ) {
    await ensureAnotherAdminExists(user._id.toString());
  }

  // Email is immutable for all users (including admins)
  if (input.name !== undefined) user.name = input.name;
  if (input.avatar !== undefined) user.avatar = input.avatar;
  if (input.role !== undefined) user.role = input.role;

  await user.save();

  return toUserDTO(user);
}

export async function deleteUser(
  targetUserId: string,
  actorId: string,
  actorRole: UserRole
): Promise<void> {
  if (actorRole === USER_ROLES.ADMIN && targetUserId === actorId) {
    throw new AppError(
      "Admins cannot delete their own account",
      400,
      "ADMIN_CANNOT_DELETE_SELF"
    );
  }

  const user = await UserModel.findById(targetUserId).select("_id role").lean();

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  if (user.role === USER_ROLES.ADMIN) {
    await ensureAnotherAdminExists(user._id.toString());
  }

  await UserModel.findByIdAndDelete(targetUserId);
  await cacheService.del(CACHE_KEYS.STATS_OVERVIEW);
}

export const userService = {
  listUsers,
  listDirectoryUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
