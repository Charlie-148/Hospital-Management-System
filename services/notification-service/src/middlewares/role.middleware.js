export const isAdmin = (user) => user?.role === "ADMIN";

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({
      success: false,
      statusCode: 403,
      message: "Access denied. Insufficient permissions.",
      data: null,
    });
  }

  return next();
};