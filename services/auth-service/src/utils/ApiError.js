class ApiError extends Error {
  constructor(statusCode, message, data = null) {
    super(message);

    this.statusCode = statusCode;
    this.success = false;
    this.data = data;

    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;