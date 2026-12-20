import bcrypt from "bcryptjs";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { validateLogin, validateRegister } from "../utils/validate.js";
import {
  REFRESH_COOKIE_NAME,
  clearRefreshTokenCookie,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  setRefreshTokenCookie,
  verifyRefreshToken,
} from "../utils/token.js";
import * as userModel from "../models/user.model.js";
import * as refreshTokenModel from "../models/refreshToken.model.js";

const BCRYPT_ROUNDS = 12;

const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

const issueTokens = async (res, user) => {
  const accessToken = generateAccessToken(user);
  const { token, expiresAt } = generateRefreshToken(user);

  await refreshTokenModel.create({
    tokenHash: hashToken(token),
    userId: user.id,
    expiresAt,
  });

  setRefreshTokenCookie(res, token, expiresAt);
  return accessToken;
};

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { username, email, password } = validateRegister(req.body);

  if (await userModel.findByEmail(email)) {
    throw ApiError.conflict("Email is already registered");
  }
  if (await userModel.findByUsername(username)) {
    throw ApiError.conflict("Username is already taken");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await userModel.create({ username, email, password: hashedPassword });

  const accessToken = await issueTokens(res, user);

  return sendSuccess(res, 201, "User registered successfully", { user, accessToken });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const user = await userModel.findByEmail(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatches) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const accessToken = await issueTokens(res, user);

  return sendSuccess(res, 200, "Logged in successfully", {
    user: userModel.toPublicUser(user),
    accessToken,
  });
});

// POST /api/auth/refresh  (refresh token rotation)
export const refresh = asyncHandler(async (req, res) => {
  const oldToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!oldToken) {
    throw ApiError.unauthorized("Refresh token missing");
  }

  // 1. Verify signature + expiration.
  let payload;
  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    clearRefreshTokenCookie(res);
    throw ApiError.unauthorized("Invalid or expired refresh token");
  }

  const oldHash = hashToken(oldToken);


  const revoked = await refreshTokenModel.revokeIfActive(oldHash);

  if (revoked === 0) {
    const stored = await refreshTokenModel.findByHash(oldHash);
    if (stored) {
      await refreshTokenModel.revokeAllForUser(stored.userId);
    }
    clearRefreshTokenCookie(res);
    throw ApiError.unauthorized("Refresh token is no longer valid");
  }

  const user = await userModel.findById(payload.sub);
  if (!user) {
    clearRefreshTokenCookie(res);
    throw ApiError.unauthorized("User no longer exists");
  }

  const accessToken = await issueTokens(res, user);

  return sendSuccess(res, 200, "Token refreshed successfully", { user, accessToken });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];

  if (token) {
    await refreshTokenModel.revokeIfActive(hashToken(token));
  }

  clearRefreshTokenCookie(res);
  return sendSuccess(res, 200, "Logged out successfully");
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, "Current user fetched successfully", { user: req.user });
});
