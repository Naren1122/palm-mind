export type UserRole = "user" | "admin";

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  details?: Record<string, string[] | undefined>;
}
