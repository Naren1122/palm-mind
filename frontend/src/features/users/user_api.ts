import { apiClient } from "@/lib/api_client";
import type { AuthUser } from "@/features/auth/auth_types";
import type { ApiResponse } from "@/types/api_types";
import type {
  CreateUserPayload,
  DirectoryUser,
  ListUsersParams,
  PaginatedUsersResponse,
  UpdateUserPayload,
} from "./user_types";

export async function listUsersRequest(
  params: ListUsersParams
): Promise<PaginatedUsersResponse> {
  const { data } = await apiClient.get<ApiResponse<PaginatedUsersResponse>>(
    "/users",
    { params }
  );
  return data.data;
}

export async function listDirectoryUsersRequest(
  search?: string
): Promise<DirectoryUser[]> {
  const { data } = await apiClient.get<ApiResponse<{ users: DirectoryUser[] }>>(
    "/users/directory",
    { params: search ? { search } : undefined }
  );
  return data.data.users;
}

export async function createUserRequest(
  payload: CreateUserPayload
): Promise<AuthUser> {
  const { data } = await apiClient.post<ApiResponse<{ user: AuthUser }>>(
    "/users",
    payload
  );
  return data.data.user;
}

export async function updateUserRequest(
  userId: string,
  payload: UpdateUserPayload
): Promise<AuthUser> {
  const { data } = await apiClient.patch<ApiResponse<{ user: AuthUser }>>(
    `/users/${encodeURIComponent(userId)}`,
    payload
  );
  return data.data.user;
}

export async function deleteUserRequest(userId: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(
    `/users/${encodeURIComponent(userId)}`
  );
}

export const userApi = {
  list: listUsersRequest,
  listDirectory: listDirectoryUsersRequest,
  create: createUserRequest,
  update: updateUserRequest,
  delete: deleteUserRequest,
};
