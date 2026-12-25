import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth_middleware";
import {
  authRateLimiter,
  emailRateLimiter,
} from "../../shared/middlewares/rate_limit_middleware";
import { validateRequest } from "../../shared/middlewares/validate_middleware";
import { asyncHandler } from "../../shared/utils/async_handler";
import { authController } from "./auth_controller";
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailQuerySchema,
} from "../../shared/validators/auth_validator";

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  validateRequest(registerSchema, "body"),
  asyncHandler(authController.register)
);

authRouter.post(
  "/login",
  authRateLimiter,
  validateRequest(loginSchema, "body"),
  asyncHandler(authController.login)
);

authRouter.post(
  "/refresh",
  authRateLimiter,
  asyncHandler(authController.refresh)
);

authRouter.post("/logout", asyncHandler(authController.logout));

authRouter.get("/me", authMiddleware, asyncHandler(authController.getMe));

authRouter.get(
  "/verify-email",
  validateRequest(verifyEmailQuerySchema, "query"),
  asyncHandler(authController.verifyEmail)
);

authRouter.post(
  "/resend-verification",
  emailRateLimiter,
  validateRequest(resendVerificationSchema, "body"),
  asyncHandler(authController.resendVerification)
);
