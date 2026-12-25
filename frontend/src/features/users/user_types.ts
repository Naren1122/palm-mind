import type { AuthUser } from "@/features/auth/auth_types";
import type { UserRole } from "@/types/api_types";

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface UsersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedUsersResponse {
  users: AuthUser[];
  pagination: UsersPagination;
}

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role?: "user";
  isEmailVerified?: boolean;
}

// Email is immutable and never sent in update requests
export interface UpdateUserPayload {
  name?: string;
  role?: UserRole;
  avatar?: string;
}
