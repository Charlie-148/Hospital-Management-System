import express from "express";
import {
  sendEmailOtp,
  verifyEmailOtp,
  sendMobileOtp,
  verifyMobileOtp,
  register,
  login,
  forgotPassword,
  refreshAccessToken,
  logout,
  resetPassword,
  changePassword,
} from "../controllers/auth.controller.js";
import verifyJWT from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/role.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  registerLimiter,
  sendOtpLimiter,
  verifyOtpLimiter,
  resendOtpLimiter,
} from "../middlewares/rateLimiter.middleware.js";

import {
  sendEmailOtpSchema,
  verifyEmailOtpSchema,
  sendMobileOtpSchema,
  verifyMobileOtpSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "../validations/auth.validation.js";

const router = express.Router();

/* =========================================================================
   Pre-Password Email & Mobile OTP Verification Routes
========================================================================= */

/**
 * @swagger
 * /api/auth/send-email-otp:
 *   post:
 *     summary: Send OTP to Email
 *     tags:
 *       - Authentication
 */
router.post(
  "/send-email-otp",
  sendOtpLimiter,
  validate(sendEmailOtpSchema),
  sendEmailOtp
);

/**
 * @swagger
 * /api/auth/verify-email-otp:
 *   post:
 *     summary: Verify Email OTP
 *     tags:
 *       - Authentication
 */
router.post(
  "/verify-email-otp",
  verifyOtpLimiter,
  validate(verifyEmailOtpSchema),
  verifyEmailOtp
);

/**
 * @swagger
 * /api/auth/send-mobile-otp:
 *   post:
 *     summary: Send OTP to Mobile
 *     tags:
 *       - Authentication
 */
router.post(
  "/send-mobile-otp",
  sendOtpLimiter,
  validate(sendMobileOtpSchema),
  sendMobileOtp
);

/**
 * @swagger
 * /api/auth/verify-mobile-otp:
 *   post:
 *     summary: Verify Mobile OTP
 *     tags:
 *       - Authentication
 */
router.post(
  "/verify-mobile-otp",
  verifyOtpLimiter,
  validate(verifyMobileOtpSchema),
  verifyMobileOtp
);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Create account after Email and Mobile verification
 *     tags:
 *       - Authentication
 */
router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  register
);

/* =========================================================================
   Standard Authentication Endpoints
========================================================================= */

router.post(
  "/login",
  validate(loginSchema),
  login
);

router.get("/me", verifyJWT, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

router.get(
  "/admin",
  verifyJWT,
  authorizeRoles("ADMIN"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Admin",
      user: req.user,
    });
  }
);

router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  resetPassword
);

router.post("/refresh-token", refreshAccessToken);

router.post("/logout", verifyJWT, logout);

router.post(
  "/change-password",
  verifyJWT,
  validate(changePasswordSchema),
  changePassword
);

export default router;