import type { CookieOptions, Request, Response } from "express";
import { IS_PRODUCTION } from "../../config/env_config";
import {
  AUTH_COOKIE_NAMES,
  TOKEN_DURATIONS,
} from "../../shared/constants/app_constants";
import { AppError } from "../../shared/utils/app_error";
import { broadcastStatsUpdate } from "../../sockets/socket_manager";
import { authService } from "./auth_service";
import type {
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  VerifyEmailQuery,
} from "../../shared/validators/auth_validator";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: IS_PRODUCTION ? "none" : "lax",
  secure: IS_PRODUCTION,
  path: "/",
};

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string
): void {
  res.cookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
    ...baseCookieOptions,
    maxAge: TOKEN_DURATIONS.ACCESS_COOKIE_MAX_AGE_MS,
  });

  res.cookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
    ...baseCookieOptions,
    maxAge: TOKEN_DURATIONS.REFRESH_COOKIE_MAX_AGE_MS,
  });
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, baseCookieOptions);
  res.clearCookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, baseCookieOptions);
}

export async function register(req: Request, res: Response): Promise<void> {
  const input = req.body as RegisterInput;
  const { user, requiresEmailVerification } = await authService.register(input);

  // Do not issue session cookies until the user verifies their email
  void broadcastStatsUpdate();

  res.status(201).json({
    success: true,
    message:
      "Account created! Please verify your email address before signing in.",
    data: { user, requiresEmailVerification },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = req.body as LoginInput;
  const { user, accessToken, refreshToken } = await authService.login(input);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: { user, accessToken },
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] as
    | string
    | undefined;
  const bodyToken = (req.body as { refreshToken?: string } | undefined)
    ?.refreshToken;
  const incomingToken = cookieToken ?? bodyToken;

  const { user, accessToken, refreshToken } =
    await authService.refreshSession(incomingToken);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: "Session refreshed successfully",
    data: { user, accessToken },
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] as
    | string
    | undefined;
  const bodyToken = (req.body as { refreshToken?: string } | undefined)
    ?.refreshToken;
  const incomingToken = cookieToken ?? bodyToken;

  await authService.logout(incomingToken, req.user?.id);
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
    data: null,
  });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const user = await authService.getCurrentUser(req.user.id);

  res.status(200).json({
    success: true,
    message: "Profile fetched successfully",
    data: { user },
  });
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const { token } = req.query as unknown as VerifyEmailQuery;
  const { user, accessToken, refreshToken } =
    await authService.verifyEmail(token);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: "Email verified successfully",
    data: { user, accessToken },
  });
}

export async function resendVerification(
  req: Request,
  res: Response
): Promise<void> {
  const { email } = (req.body ?? {}) as ResendVerificationInput;
  const userId = req.user?.id;

  if (!userId && !email) {
    throw new AppError(
      "Email address is required to resend verification",
      400,
      "EMAIL_REQUIRED"
    );
  }

  await authService.resendVerificationEmail({ userId, email });

  res.status(200).json({
    success: true,
    message: "If an unverified account exists, a verification email has been sent.",
    data: null,
  });
}

export const authController = {
  register,
  login,
  refresh,
  logout,
  getMe,
  verifyEmail,
  resendVerification,
};
