import rateLimit from "express-rate-limit";

function createRateLimitResponse(message: string) {
  return {
    success: false,
    message,
    code: "RATE_LIMIT_EXCEEDED",
  };
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: createRateLimitResponse(
    "Too many authentication attempts. Please try again after 15 minutes."
  ),
});

export const emailRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: createRateLimitResponse(
    "Too many verification email requests. Please wait before trying again."
  ),
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: createRateLimitResponse("Too many requests. Please slow down."),
});
