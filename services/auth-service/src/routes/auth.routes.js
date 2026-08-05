import express from "express";
import {
  register,
  login,
  verifyOTP,
  resendOTP,
  forgotPassword,
  refreshAccessToken,
  logout,
  resetPassword,
  changePassword,
} from "../controllers/auth.controller.js";
import verifyJWT from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/role.middleware.js";
import { sendEmail } from "../utils/email.js";
import validate from "../middlewares/validate.middleware.js";

import {
  registerSchema,
  loginSchema,
  verifyOTPSchema,
  resendOTPSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "../validations/auth.validation.js";


const router = express.Router();

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *               - role
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 */

router.post(
  "/register",
  validate(registerSchema),
  register
);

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

router.get("/test-email", async (req, res) => {
  await sendEmail({
    to: "suryansh9088@gmail.com",
    subject: "Hospital Management System - Test Email",
    html: "<h1>Your otp is 123456</h1>",
  });

  res.json({
    success: true,
    message: "Email sent successfully",
  });
});


router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  resetPassword
);
router.post(
  "/verify-otp",
  validate(verifyOTPSchema),
  verifyOTP
);
router.post(
  "/resend-otp",
  validate(resendOTPSchema),
  resendOTP
);
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  forgotPassword
);
router.post("/refresh-token", refreshAccessToken);
router.post("/logout", verifyJWT, logout);


router.post(
  "/change-password",
  verifyJWT,
  validate(changePasswordSchema),
  changePassword
);


router.get("/abc", (req, res) => {
  res.json({
    success: true,
    message: "Auth route working",
  });
});

export default router;