import jwt from "jsonwebtoken";
import env from "../config/env.js";

export default function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      message: "Authorization token required",
      data: null,
    });
  }

  try {
    req.user = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      message: "Invalid or expired token",
      data: null,
    });
  }
}