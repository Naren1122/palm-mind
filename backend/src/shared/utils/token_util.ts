import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { envConfig } from "../../config/env_config";
import type { UserRole } from "../constants/app_constants";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  isEmailVerified: boolean;
  tokenType: "access";
}

export interface RefreshTokenPayload {
  sub: string;
  tokenType: "refresh";
}

export type AccessTokenInput = Omit<AccessTokenPayload, "tokenType">;

// create token
export function signAccessToken(input: AccessTokenInput): string {
  const payload: AccessTokenPayload = {
    ...input,
    tokenType: "access",
  };

  return jwt.sign(payload, envConfig.JWT_ACCESS_SECRET, {
    expiresIn: envConfig.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function signRefreshToken(userId: string): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    tokenType: "refresh",
  };

  return jwt.sign(payload, envConfig.JWT_REFRESH_SECRET, {
    expiresIn: envConfig.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

// check whether token is expired or not, whther token is sign by our server or fake token
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(
    token,
    envConfig.JWT_ACCESS_SECRET
  ) as AccessTokenPayload;

  if (decoded.tokenType !== "access" || !decoded.sub) {
    throw new jwt.JsonWebTokenError("Invalid access token payload");
  }

  return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(
    token,
    envConfig.JWT_REFRESH_SECRET
  ) as RefreshTokenPayload;

  if (decoded.tokenType !== "refresh" || !decoded.sub) {
    throw new jwt.JsonWebTokenError("Invalid refresh token payload");
  }

  return decoded;
}

//hash the token.
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateRandomToken(): string {
  return crypto.randomBytes(32).toString("hex");
}
