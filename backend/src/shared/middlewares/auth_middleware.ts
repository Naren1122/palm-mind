import type { NextFunction, Request, Response } from "express";
import { AUTH_COOKIE_NAMES } from "../constants/app_constants";
import { AppError } from "../utils/app_error";
import { verifyAccessToken } from "../utils/token_util";

function extractAccessToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAMES.ACCESS_TOKEN] as
    | string
    | undefined;
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    return bearerToken.length > 0 ? bearerToken : null;
  }

  return null;
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractAccessToken(req);

  if (!token) {
    next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      isEmailVerified: payload.isEmailVerified,
    };
    next();
  } catch (error) {
    next(error);
  }
}
