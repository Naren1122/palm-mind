import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { IS_PRODUCTION } from "../../config/env_config";
import { AppError } from "../utils/app_error";

interface ErrorResponseBody {
  success: false;
  message: string;
  code: string;
  details?: unknown;
  stack?: string;
}

interface MongoDuplicateKeyError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = 500;
  let message = "Internal server error";
  let code = "INTERNAL_ERROR";
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 422;
    message = "Validation failed";
    code = "VALIDATION_ERROR";
    details = err.flatten().fieldErrors;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier for field "${err.path}"`;
    code = "INVALID_ID";
  } else if (
    typeof err === "object" &&
    err !== null &&
    (err as MongoDuplicateKeyError).code === 11000
  ) {
    const keyValue = (err as MongoDuplicateKeyError).keyValue ?? {};
    const field = Object.keys(keyValue)[0] ?? "field";
    statusCode = 409;
    message = `A record with this ${field} already exists`;
    code = "DUPLICATE_RESOURCE";
  } else if (err instanceof Error) {
    if (err.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid authentication token";
      code = "INVALID_TOKEN";
    } else if (err.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Authentication token has expired";
      code = "TOKEN_EXPIRED";
    } else {
      console.error("[UnhandledError]", err);
    }
  } else {
    console.error("[UnhandledNonError]", err);
  }

  const body: ErrorResponseBody = {
    success: false,
    message,
    code,
    ...(details !== undefined ? { details } : {}),
    ...(!IS_PRODUCTION && err instanceof Error && statusCode === 500
      ? { stack: err.stack }
      : {}),
  };

  res.status(statusCode).json(body);
}
