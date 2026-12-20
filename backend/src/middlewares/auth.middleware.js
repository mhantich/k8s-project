import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/token.js";
import * as userModel from "../models/user.model.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw ApiError.unauthorized("Access token missing");
  }
  const token = header.slice(7).trim();
  if (!token) {
    throw ApiError.unauthorized("Access token missing");
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Access token expired");
    }
    throw ApiError.unauthorized("Invalid access token");
  }

  const user = await userModel.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized("User no longer exists");
  }

  req.user = { id: user.id, username: user.username, email: user.email };
  next();
});
