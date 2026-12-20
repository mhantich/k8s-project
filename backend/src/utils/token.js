import crypto from "node:crypto";
import jwt from "jsonwebtoken";

export const REFRESH_COOKIE_NAME = "refreshToken";

const isProduction = () => process.env.NODE_ENV === "production";

const requireEnv = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

// ---------- Access token (short-lived, sent in Authorization header) ----------

export const generateAccessToken = (user) =>
  jwt.sign({ sub: user.id }, requireEnv("JWT_ACCESS_SECRET"), {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, requireEnv("JWT_ACCESS_SECRET"));


export const generateRefreshToken = (user) => {
  const token = jwt.sign(
    { sub: user.id, jti: crypto.randomUUID() },
    requireEnv("JWT_REFRESH_SECRET"),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
  const { exp } = jwt.decode(token);
  return { token, expiresAt: new Date(exp * 1000) };
};

export const verifyRefreshToken = (token) =>
  jwt.verify(token, requireEnv("JWT_REFRESH_SECRET"));


export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// ---------- Cookie helpers ----------

const cookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: process.env.COOKIE_SAMESITE || "lax",
  path: "/api/auth",
});

export const setRefreshTokenCookie = (res, token, expiresAt) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: Math.max(expiresAt.getTime() - Date.now(), 0),
  });
};

export const clearRefreshTokenCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions());
};
