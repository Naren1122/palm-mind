import {
  CACHE_KEYS,
  TOKEN_DURATIONS,
  USER_ROLES,
} from "../../shared/constants/app_constants";
import { cacheService } from "../../shared/services/cache_service";
import { emailService } from "../../shared/services/email_service";
import { AppError } from "../../shared/utils/app_error";
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../shared/utils/token_util";
import {
  type IUser,
  toUserDTO,
  type UserDTO,
  UserModel,
} from "../users/user_model";
import type {
  LoginInput,
  RegisterInput,
} from "../../shared/validators/auth_validator";

export interface AuthSessionResult {
  user: UserDTO;
  accessToken: string;
  refreshToken: string;
}

function createTokenPair(user: IUser): {
  accessToken: string;
  refreshToken: string;
} {
  const accessToken = signAccessToken({
    sub: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
  });

  const refreshToken = signRefreshToken(user._id.toString());

  return { accessToken, refreshToken };
}

export interface RegisterResult {
  user: UserDTO;
  requiresEmailVerification: true;
}

export async function registerUser(
  input: RegisterInput
): Promise<RegisterResult> {
  const existingUser = await UserModel.findOne({ email: input.email })
    .select("_id")
    .lean();

  if (existingUser) {
    throw new AppError(
      "An account with this email already exists",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  const rawVerificationToken = generateRandomToken();
  const verificationTokenHash = hashToken(rawVerificationToken);
  const verificationTokenExpires = new Date(
    Date.now() + TOKEN_DURATIONS.EMAIL_VERIFICATION_EXPIRES_MS
  );

  const user = new UserModel({
    name: input.name,
    email: input.email,
    password: input.password,
    role: USER_ROLES.USER, // Never trust role from client on public registration
    isEmailVerified: false,
    verificationTokenHash,
    verificationTokenExpires,
    lastSeenAt: null,
  });

  await user.save();
  await cacheService.del(CACHE_KEYS.STATS_OVERVIEW);

  // Fire-and-forget so email latency never blocks the HTTP response
  void emailService.sendVerificationEmail(
    user.email,
    user.name,
    rawVerificationToken
  );

  return {
    user: toUserDTO(user),
    requiresEmailVerification: true,
  };
}

export async function loginUser(input: LoginInput): Promise<AuthSessionResult> {
  const user = await UserModel.findOne({ email: input.email }).select(
    "+password"
  );

  if (!user) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  if (!user.isEmailVerified) {
    throw new AppError(
      "Please verify your email address before signing in",
      403,
      "EMAIL_NOT_VERIFIED"
    );
  }

  const { accessToken, refreshToken } = createTokenPair(user);
  user.refreshTokenHash = hashToken(refreshToken);
  user.lastSeenAt = new Date();
  await user.save();

  return {
    user: toUserDTO(user),
    accessToken,
    refreshToken,
  };
}

export async function refreshAuthSession(
  incomingRefreshToken: string | undefined
): Promise<AuthSessionResult> {
  if (!incomingRefreshToken) {
    throw new AppError("Refresh token required", 401, "REFRESH_REQUIRED");
  }

  const payload = verifyRefreshToken(incomingRefreshToken);
  const incomingHash = hashToken(incomingRefreshToken);

  const user = await UserModel.findById(payload.sub).select(
    "+refreshTokenHash"
  );

  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== incomingHash) {
    throw new AppError(
      "Refresh token is invalid or revoked",
      401,
      "INVALID_REFRESH_TOKEN"
    );
  }

  // Rotate refresh token on every refresh to limit replay risk
  const { accessToken, refreshToken } = createTokenPair(user);
  user.refreshTokenHash = hashToken(refreshToken);
  user.lastSeenAt = new Date();
  await user.save();

  return {
    user: toUserDTO(user),
    accessToken,
    refreshToken,
  };
}

export async function logoutUser(
  incomingRefreshToken?: string,
  userId?: string
): Promise<void> {
  if (incomingRefreshToken) {
    const tokenHash = hashToken(incomingRefreshToken);
    await UserModel.findOneAndUpdate(
      { refreshTokenHash: tokenHash },
      { $set: { refreshTokenHash: null } }
    );
    return;
  }

  if (userId) {
    await UserModel.findByIdAndUpdate(userId, {
      $set: { refreshTokenHash: null },
    });
  }
}

export async function getCurrentUser(userId: string): Promise<UserDTO> {
  const user = await UserModel.findById(userId).lean();

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return toUserDTO(user);
}

export async function verifyUserEmail(
  rawToken: string
): Promise<AuthSessionResult> {
  const tokenHash = hashToken(rawToken);

  const user = await UserModel.findOne({
    verificationTokenHash: tokenHash,
    verificationTokenExpires: { $gt: new Date() },
  }).select("+verificationTokenHash +verificationTokenExpires");

  if (!user) {
    throw new AppError(
      "Verification token is invalid or has expired",
      400,
      "INVALID_VERIFICATION_TOKEN"
    );
  }

  user.isEmailVerified = true;
  user.verificationTokenHash = null;
  user.verificationTokenExpires = null;
  user.lastSeenAt = new Date();

  const { accessToken, refreshToken } = createTokenPair(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    user: toUserDTO(user),
    accessToken,
    refreshToken,
  };
}

export async function resendVerificationEmail(params: {
  userId?: string;
  email?: string;
}): Promise<void> {
  const user = params.userId
    ? await UserModel.findById(params.userId)
    : params.email
      ? await UserModel.findOne({ email: params.email.trim().toLowerCase() })
      : null;

  // Return silently if email doesn't exist to prevent email enumeration
  if (!user) {
    if (params.userId) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }
    return;
  }

  if (user.isEmailVerified) {
    throw new AppError(
      "Email is already verified",
      400,
      "EMAIL_ALREADY_VERIFIED"
    );
  }

  const rawVerificationToken = generateRandomToken();
  user.verificationTokenHash = hashToken(rawVerificationToken);
  user.verificationTokenExpires = new Date(
    Date.now() + TOKEN_DURATIONS.EMAIL_VERIFICATION_EXPIRES_MS
  );
  await user.save();

  void emailService.sendVerificationEmail(
    user.email,
    user.name,
    rawVerificationToken
  );
}

export const authService = {
  register: registerUser,
  login: loginUser,
  refreshSession: refreshAuthSession,
  logout: logoutUser,
  getCurrentUser,
  verifyEmail: verifyUserEmail,
  resendVerificationEmail,
};
