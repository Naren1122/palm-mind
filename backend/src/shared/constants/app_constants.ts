// for magic values (most repeated strings and numbers) for DRY.
export const USER_ROLES = {
  USER: "user",
  ADMIN: "admin",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: "accessToken",
  REFRESH_TOKEN: "refreshToken",
} as const;

export const CACHE_KEYS = {
  STATS_OVERVIEW: "stats:overview",
  ROOMS_LIST: "rooms:list",
} as const;

export const CACHE_TTL_SECONDS = {
  STATS_OVERVIEW: 60,
  ROOMS_LIST: 60,
} as const;

export const TOKEN_DURATIONS = {
  ACCESS_COOKIE_MAX_AGE_MS: 15 * 60 * 1000, // 15 minutes
  REFRESH_COOKIE_MAX_AGE_MS: 7 * 24 * 60 * 60 * 1000, // 7 days
  EMAIL_VERIFICATION_EXPIRES_MS: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export const BCRYPT_SALT_ROUNDS = 12;

export const DEFAULT_PAGINATION = {
  USERS_LIMIT: 20,
  MAX_USERS_LIMIT: 50,
  MESSAGES_LIMIT: 30,
  MAX_MESSAGES_LIMIT: 50,
} as const;
