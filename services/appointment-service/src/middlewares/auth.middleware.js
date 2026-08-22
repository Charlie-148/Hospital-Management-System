import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import env from "../config/env.js";

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new ApiError(401, "Access token is missing"));
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role,
      email: decoded.email,
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(new ApiError(401, "Access token has expired"));
    }

    if (error.name === "JsonWebTokenError") {
      return next(new ApiError(401, "Invalid access token"));
    }

    return next(new ApiError(401, error.message || "Authentication failed"));
  }
};

export default authenticate;
