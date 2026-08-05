import ApiError from "../utils/ApiError.js";

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    // Check if user exists
    if (!req.user) {
      return next(new ApiError(401, "Unauthorized"));
    }

    // Check if role is allowed
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Required role: ${roles.join(", ")}`
        )
      );
    }

    next();
  };
};

export default authorizeRoles;