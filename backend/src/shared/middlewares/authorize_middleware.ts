import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { UserRole } from "../constants/app_constants";
import { AppError } from "../utils/app_error";

export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          "You do not have permission to perform this action",
          403,
          "FORBIDDEN"
        )
      );
      return;
    }

    next();
  };
}
