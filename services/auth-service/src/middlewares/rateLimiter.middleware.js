import rateLimit from "express-rate-limit";

const windowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 60 * 1000;

export const registerLimiter = rateLimit({
  windowMs,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many registration requests. Please try again later.",
    data: null,
  },
});

export const sendOtpLimiter = rateLimit({
  windowMs,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many OTP requests. Please wait a moment before trying again.",
    data: null,
  },
});

export const verifyOtpLimiter = rateLimit({
  windowMs,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many verification attempts. Please try again later.",
    data: null,
  },
});

export const resendOtpLimiter = rateLimit({
  windowMs,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many OTP resend requests. Please wait before trying again.",
    data: null,
  },
});

export const generalAuthLimiter = rateLimit({
  windowMs,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many requests",
    data: null,
  },
});
