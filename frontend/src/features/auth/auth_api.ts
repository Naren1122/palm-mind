//contains all the API functions responsible for communicating with your backend's authentication endpoints.
import { apiClient } from "@/lib/api_client";
import type { ApiResponse } from "@/types/api_types";
import type {
  AuthSessionPayload,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  RegisterResponsePayload,
} from "./auth_types";

export async function registerRequest(
  payload: RegisterRequest
): Promise<RegisterResponsePayload> {
  const { data } = await apiClient.post<ApiResponse<RegisterResponsePayload>>(
    "/auth/register",
    payload
  );
  return data.data;
}

export async function loginRequest(
  payload: LoginRequest
): Promise<AuthSessionPayload> {
  const { data } = await apiClient.post<ApiResponse<AuthSessionPayload>>(
    "/auth/login",
    payload
  );
  return data.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post<ApiResponse<null>>("/auth/logout");
}

export async function getMeRequest(): Promise<AuthUser> {
  const { data } = await apiClient.get<ApiResponse<{ user: AuthUser }>>(
    "/auth/me"
  );
  return data.data.user;
}

export async function verifyEmailRequest(
  token: string
): Promise<AuthSessionPayload> {
  const { data } = await apiClient.get<ApiResponse<AuthSessionPayload>>(
    "/auth/verify-email",
    { params: { token } }
  );
  return data.data;
}

export async function resendVerificationRequest(email?: string): Promise<void> {
  await apiClient.post<ApiResponse<null>>(
    "/auth/resend-verification",
    email ? { email } : {}
  );
}

export const authApi = {
  register: registerRequest,
  login: loginRequest,
  logout: logoutRequest,
  getMe: getMeRequest,
  verifyEmail: verifyEmailRequest,
  resendVerification: resendVerificationRequest,
};
