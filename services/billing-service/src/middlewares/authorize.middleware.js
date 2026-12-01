const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "Authentication required",
        data: null,
      });
    }

    const userRole = (req.user.role || "").toUpperCase();
    const normalizedRoles = roles.map((r) => r.toUpperCase());

    if (!normalizedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: "Access denied. Only authorized staff (Cashier/Admin) can perform this action.",
        data: null,
      });
    }

    return next();
  };
};

export default authorizeRoles;

