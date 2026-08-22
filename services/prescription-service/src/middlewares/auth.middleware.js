import jwt from "jsonwebtoken";
import env from "../config/env.js";

const authenticate = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "Access token is required",
        data: null,
      });
    }

    const token = authorization.slice(7).trim();
    const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET);

    req.user = decoded;
    return next();
  } catch (error) {
    const message = error.name === "TokenExpiredError" ? "Access token has expired" : "Invalid access token";

    return res.status(401).json({
      success: false,
      statusCode: 401,
      message,
      data: null,
    });
  }
};

export default authenticate;