import type { Request, Response } from "express";
import { USER_ROLES } from "../../shared/constants/app_constants";
import type { AuthenticatedUser } from "../../shared/types/express";
import { AppError } from "../../shared/utils/app_error";
import type {
  CreateUserInput,
  ListUsersQuery,
  UpdateUserInput,
  UserIdParams,
} from "../../shared/validators/user_validator";
import {
  broadcastStatsUpdate,
  disconnectUserSockets,
} from "../../sockets/socket_manager";
import { userService } from "./user_service";

function ensureAdminOrSelf(
  req: Request,
  targetUserId: string
): AuthenticatedUser {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const isAdmin = req.user.role === USER_ROLES.ADMIN;
  const isSelf = req.user.id === targetUserId;

  if (!isAdmin && !isSelf) {
    throw new AppError(
      "You do not have permission to access this user",
      403,
      "FORBIDDEN"
    );
  }

  return req.user;
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as ListUsersQuery;
  const result = await userService.listUsers(query);

  res.status(200).json({
    success: true,
    message: "Users fetched successfully",
    data: result,
  });
}

export async function listDirectory(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const rawSearch = req.query.search;
  const search = typeof rawSearch === "string" ? rawSearch : undefined;
  const users = await userService.listDirectoryUsers(req.user.id, search);

  res.status(200).json({
    success: true,
    message: "Directory users fetched successfully",
    data: { users },
  });
}

export async function getUser(req: Request, res: Response): Promise<void> {
  const { id } = req.params as unknown as UserIdParams;
  ensureAdminOrSelf(req, id);

  const user = await userService.getUserById(id);

  res.status(200).json({
    success: true,
    message: "User fetched successfully",
    data: { user },
  });
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const input = req.body as CreateUserInput;
  const user = await userService.createUser(input);
  void broadcastStatsUpdate();

  res.status(201).json({
    success: true,
    message: "User created successfully",
    data: { user },
  });
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const { id } = req.params as unknown as UserIdParams;
  const actor = ensureAdminOrSelf(req, id);
  const input = req.body as UpdateUserInput;

  const user = await userService.updateUser(id, input, actor.role);

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    data: { user },
  });
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const { id } = req.params as unknown as UserIdParams;
  const actor = ensureAdminOrSelf(req, id);

  await userService.deleteUser(id, actor.id, actor.role);
  disconnectUserSockets(id);
  void broadcastStatsUpdate();

  res.status(200).json({
    success: true,
    message: "User deleted successfully",
    data: null,
  });
}

export const userController = {
  listUsers,
  listDirectory,
  getUser,
  createUser,
  updateUser,
  deleteUser,
};
