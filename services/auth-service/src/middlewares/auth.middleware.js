import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import getRedisClient from "../config/redis.js";

const verifyJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    console.log("Authorization Header:", authHeader);

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Access token is missing");
    }

    const token = authHeader.split(" ")[1];

    console.log("Token:", token);


    // Check blacklist if Redis is available
    try {
      const redis = getRedisClient();
      if (redis?.isOpen) {
        const isBlacklisted = await redis.get(`blacklist:${token}`);
        if (isBlacklisted) {
          throw new ApiError(
            401,
            "Token has been blacklisted. Please login again."
          );
        }
      }
    } catch (redisErr) {
      if (redisErr instanceof ApiError) throw redisErr;
      // Redis unavailable: proceed with JWT cryptographic verification
    }

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET
    );

    req.user = decoded;

    // console.log(req.user);
    next();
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

export default verifyJWT;