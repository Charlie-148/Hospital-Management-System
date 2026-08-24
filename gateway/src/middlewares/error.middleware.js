const errorHandler = (error, req, res, next) => {
  console.error(`[Gateway] [${req.id}] ${error.message}`);

  if (res.headersSent) return next(error);

  return res.status(500).json({
    success: false,
    statusCode: 500,
    message: "Internal server error",
    data: null,
  });
};

export default errorHandler;