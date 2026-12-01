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
import User from "../models/user.model.js";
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
import {
  getPublicStats,
  submitCareerApplication,
  listCareerApplications,
  approveCareerApplication,
  rejectCareerApplication,
} from "../controllers/public.controller.js";
import {
  applyForLeave,
  getMyLeaves,
  cancelMyLeave,
  getAllLeaves,
  reviewLeaveRequest,
} from "../controllers/leave.controller.js";
import {
  careerApplicationSchema,
  approveCareerSchema,
  rejectCareerSchema,
  createLeaveSchema,
  reviewLeaveSchema,
} from "../validations/public.validation.js";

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

router.get("/users/:id", verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password -refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, data: user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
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

/* =========================================================================
   Public Hospital Telemetry & Careers Endpoints
========================================================================= */

router.get("/public-stats", getPublicStats);

router.post(
  "/careers/apply",
  registerLimiter,
  validate(careerApplicationSchema),
  submitCareerApplication
);

router.get(
  "/careers",
  verifyJWT,
  authorizeRoles("ADMIN"),
  listCareerApplications
);

router.patch(
  "/careers/:id/approve",
  verifyJWT,
  authorizeRoles("ADMIN"),
  validate(approveCareerSchema),
  approveCareerApplication
);

router.patch(
  "/careers/:id/reject",
  verifyJWT,
  authorizeRoles("ADMIN"),
  validate(rejectCareerSchema),
  rejectCareerApplication
);

/* =========================================================================
   Staff Leave Management Endpoints (hospital-hr-db.staff_leaves)
========================================================================= */

const STAFF_ROLES = [
  "ADMIN",
  "DOCTOR",
  "RECEPTIONIST",
  "NURSE",
  "PHARMACIST",
  "LAB_TECHNICIAN",
  "STAFF",
];

router.post(
  "/leaves",
  verifyJWT,
  authorizeRoles(...STAFF_ROLES),
  validate(createLeaveSchema),
  applyForLeave
);

router.get(
  "/leaves/my",
  verifyJWT,
  authorizeRoles(...STAFF_ROLES),
  getMyLeaves
);

router.patch(
  "/leaves/:id/cancel",
  verifyJWT,
  authorizeRoles(...STAFF_ROLES),
  cancelMyLeave
);

router.get(
  "/leaves",
  verifyJWT,
  authorizeRoles("ADMIN"),
  getAllLeaves
);

router.patch(
  "/leaves/:id/review",
  verifyJWT,
  authorizeRoles("ADMIN"),
  validate(reviewLeaveSchema),
  reviewLeaveRequest
);

export default router;