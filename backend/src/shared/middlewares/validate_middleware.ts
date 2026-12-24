import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/app_error";

type ValidationTarget = "body" | "query" | "params";

export function validateRequest(
  schema: ZodTypeAny,
  target: ValidationTarget = "body"
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      next(
        new AppError(
          "Validation failed",
          422,
          "VALIDATION_ERROR",
          result.error.flatten().fieldErrors
        )
      );
      return;
    }

    req[target] = result.data;
    next();
  };
}
