import crypto from "crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/jwt.js";
import { getRedisClient } from "../config/redis.js";
import { generateOTP, hashOTP, verifyOTPHash } from "../utils/otp.js";
import { sendEmail, sendVerificationEmail } from "../utils/email.js";
import { sendMobileOTP } from "../utils/sms.js";
import {
  isStrongPassword,
  PASSWORD_REQUIREMENTS,
} from "../utils/passwordValidator.js";

/* =========================================================================
   1. Send Email OTP (Pre-Verification)
========================================================================= */
export const sendEmailOtpService = async (email) => {
  const normalizedEmail = (email || "").trim().toLowerCase();

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new ApiError(400, "Please enter a valid email address");
  }

  // Check if account already exists
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, "An account with this email address is already registered");
  }

  const redis = getRedisClient();

  // Check 60-second cooldown in Redis
  try {
    if (redis?.isOpen) {
      const cooldown = await redis.get(`otp:email:cooldown:${normalizedEmail}`);
      if (cooldown) {
        const ttl = await redis.ttl(`otp:email:cooldown:${normalizedEmail}`);
        throw new ApiError(
          429,
          `Please wait ${ttl > 0 ? ttl : 60} seconds before requesting another Email OTP.`
        );
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }

  // Generate secure random 6-digit OTP
  const otp = generateOTP();
  const otpHash = hashOTP(otp);

  // Dispatch Email FIRST - if dispatch fails, do NOT store OTP or set cooldown in Redis
  try {
    await sendVerificationEmail({
      to: normalizedEmail,
      firstName: "User",
      otp,
    });
  } catch (err) {
    console.error("[Auth Service] Email dispatch error:", err.message);
    throw new ApiError(502, "Unable to send verification email");
  }

  // Store in Redis with TTL 600s (10 minutes) ONLY after successful email dispatch
  try {
    if (redis?.isOpen) {
      await redis.set(`otp:email:${normalizedEmail}`, otpHash, { EX: 600 });
      await redis.set(`otp:email:cooldown:${normalizedEmail}`, "1", { EX: 60 });
      await redis.del(`otp:email:attempts:${normalizedEmail}`);
    }
  } catch (err) {
    console.warn("[Auth Service] Redis Email OTP warning:", err.message);
  }

  return {
    message: "OTP sent successfully",
    email: normalizedEmail,
  };
};

/* =========================================================================
   2. Verify Email OTP
========================================================================= */
export const verifyEmailOtpService = async ({ email, otp }) => {
  const normalizedEmail = (email || "").trim().toLowerCase();
  const inputOtp = String(otp || "").trim();

  if (!inputOtp || inputOtp.length !== 6 || !/^\d{6}$/.test(inputOtp)) {
    throw new ApiError(400, "Email OTP must contain exactly 6 digits");
  }

  const redis = getRedisClient();
  let storedHash = null;
  let attempts = 0;

  try {
    if (redis?.isOpen) {
      storedHash = await redis.get(`otp:email:${normalizedEmail}`);
      const attemptsVal = await redis.get(`otp:email:attempts:${normalizedEmail}`);
      attempts = attemptsVal ? Number.parseInt(attemptsVal, 10) : 0;
    }
  } catch (err) {
    console.warn("[Auth Service] Redis retrieval error:", err.message);
  }

  if (!storedHash) {
    throw new ApiError(400, "Email OTP expired or invalid. Please request a new OTP.");
  }

  if (attempts >= 5) {
    try {
      if (redis?.isOpen) {
        await redis.del(`otp:email:${normalizedEmail}`);
      }
    } catch (e) {}
    throw new ApiError(429, "Maximum attempts reached. Please request a new Email OTP.");
  }

  const isMatch = verifyOTPHash(inputOtp, storedHash);

  if (!isMatch) {
    try {
      if (redis?.isOpen) {
        await redis.incr(`otp:email:attempts:${normalizedEmail}`);
        await redis.expire(`otp:email:attempts:${normalizedEmail}`, 600);
      }
    } catch (e) {}
    throw new ApiError(400, "Invalid email OTP");
  }

  // Mark email as verified in Redis for 30 minutes
  try {
    if (redis?.isOpen) {
      await redis.set(`verified:email:${normalizedEmail}`, "true", { EX: 1800 });
      await redis.del(`otp:email:${normalizedEmail}`);
      await redis.del(`otp:email:attempts:${normalizedEmail}`);
    }
  } catch (e) {}

  return {
    verified: true,
    message: "Email verified successfully",
  };
};

/* =========================================================================
   3. Send Mobile OTP (Pre-Verification)
========================================================================= */
export const sendMobileOtpService = async (mobile) => {
  const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);

  if (!cleanMobile || !/^[6-9]\d{9}$/.test(cleanMobile)) {
    throw new ApiError(400, "Please enter a valid 10-digit Indian mobile number");
  }

  // Check if mobile already registered
  const existingUser = await User.findOne({ phone: cleanMobile });
  if (existingUser) {
    throw new ApiError(409, "An account with this mobile number is already registered");
  }

  const redis = getRedisClient();

  // Check 60-second cooldown in Redis
  try {
    if (redis?.isOpen) {
      const cooldown = await redis.get(`otp:mobile:cooldown:${cleanMobile}`);
      if (cooldown) {
        const ttl = await redis.ttl(`otp:mobile:cooldown:${cleanMobile}`);
        throw new ApiError(
          429,
          `Please wait ${ttl > 0 ? ttl : 60} seconds before requesting another Mobile OTP.`
        );
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }

  // Generate secure random 6-digit OTP
  const otp = generateOTP();
  const otpHash = hashOTP(otp);

  // Store in Redis with TTL 600s (10 minutes)
  try {
    if (redis?.isOpen) {
      await redis.set(`otp:mobile:${cleanMobile}`, otpHash, { EX: 600 });
      await redis.set(`otp:mobile:cooldown:${cleanMobile}`, "1", { EX: 60 });
      await redis.del(`otp:mobile:attempts:${cleanMobile}`);
    }
  } catch (err) {
    console.warn("[Auth Service] Redis Mobile OTP warning:", err.message);
  }

  // Dispatch SMS OTP
  try {
    await sendMobileOTP({
      mobile: cleanMobile,
      otp,
    });
  } catch (err) {
    console.error("[Auth Service] SMS dispatch error:", err.message);
  }

  return {
    message: "Mobile OTP sent successfully",
    mobile: cleanMobile,
  };
};

/* =========================================================================
   4. Verify Mobile OTP
========================================================================= */
export const verifyMobileOtpService = async ({ mobile, otp }) => {
  const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);
  const inputOtp = String(otp || "").trim();

  if (!inputOtp || inputOtp.length !== 6 || !/^\d{6}$/.test(inputOtp)) {
    throw new ApiError(400, "Mobile OTP must contain exactly 6 digits");
  }

  const redis = getRedisClient();
  let storedHash = null;
  let attempts = 0;

  try {
    if (redis?.isOpen) {
      storedHash = await redis.get(`otp:mobile:${cleanMobile}`);
      const attemptsVal = await redis.get(`otp:mobile:attempts:${cleanMobile}`);
      attempts = attemptsVal ? Number.parseInt(attemptsVal, 10) : 0;
    }
  } catch (err) {
    console.warn("[Auth Service] Redis retrieval error:", err.message);
  }

  if (!storedHash) {
    throw new ApiError(400, "Mobile OTP expired or invalid. Please request a new OTP.");
  }

  if (attempts >= 5) {
    try {
      if (redis?.isOpen) {
        await redis.del(`otp:mobile:${cleanMobile}`);
      }
    } catch (e) {}
    throw new ApiError(429, "Maximum attempts reached. Please request a new Mobile OTP.");
  }

  const isMatch = verifyOTPHash(inputOtp, storedHash);

  if (!isMatch) {
    try {
      if (redis?.isOpen) {
        await redis.incr(`otp:mobile:attempts:${cleanMobile}`);
        await redis.expire(`otp:mobile:attempts:${cleanMobile}`, 600);
      }
    } catch (e) {}
    throw new ApiError(400, "Invalid mobile OTP");
  }

  // Mark mobile as verified in Redis for 30 minutes
  try {
    if (redis?.isOpen) {
      await redis.set(`verified:mobile:${cleanMobile}`, "true", { EX: 1800 });
      await redis.del(`otp:mobile:${cleanMobile}`);
      await redis.del(`otp:mobile:attempts:${cleanMobile}`);
    }
  } catch (e) {}

  return {
    verified: true,
    message: "Mobile number verified successfully",
  };
};

/* =========================================================================
   5. Register User / Create Account (Enforces Verified Email + Mobile)
========================================================================= */
export const registerUser = async (userData) => {
  const { firstName, lastName, email, mobile, phone, password, role } = userData;
  const normalizedEmail = (email || "").trim().toLowerCase();
  const cleanMobile = String(mobile || phone || "").replace(/\D/g, "").slice(-10);

  if (!isStrongPassword(password)) {
    throw new ApiError(400, PASSWORD_REQUIREMENTS);
  }

  const redis = getRedisClient();

  // Enforce both Email and Mobile are verified in Redis
  let isEmailVerified = false;
  let isMobileVerified = false;

  try {
    if (redis?.isOpen) {
      const emailStatus = await redis.get(`verified:email:${normalizedEmail}`);
      const mobileStatus = await redis.get(`verified:mobile:${cleanMobile}`);
      isEmailVerified = emailStatus === "true";
      isMobileVerified = mobileStatus === "true";
    }
  } catch (e) {}

  if (!isEmailVerified && !isMobileVerified) {
    throw new ApiError(400, "Please verify both your email and mobile number before creating an account.");
  }

  if (!isEmailVerified) {
    throw new ApiError(400, "Please verify your email first.");
  }

  if (!isMobileVerified) {
    throw new ApiError(400, "Please verify your mobile number first.");
  }

  // Check if account already exists
  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: cleanMobile }],
  });

  if (existingUser) {
    throw new ApiError(409, "User account with this email or mobile number already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    firstName: firstName?.trim(),
    lastName: lastName?.trim(),
    email: normalizedEmail,
    phone: cleanMobile,
    password: hashedPassword,
    passwordHistory: [hashedPassword],
    role: role || "PATIENT",
    isVerified: true,
  });

  // Purge verified markers from Redis
  try {
    if (redis?.isOpen) {
      await redis.del(`verified:email:${normalizedEmail}`);
      await redis.del(`verified:mobile:${cleanMobile}`);
    }
  } catch (e) {}

  return {
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
    },
  };
};

/* =========================================================================
   6. Complete Registration (Alias for registration with ID/session)
========================================================================= */
export const completeRegistrationService = async (data) => {
  return await registerUser(data);
};

/* =========================================================================
   7. Login User
========================================================================= */
export const loginUser = async (email, password) => {
  const normalizedEmail = (email || "").trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Check if account is locked
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new ApiError(
      403,
      "Account is locked. Please try again after 15 minutes."
    );
  }

  // Check if account is verified
  if (!user.isVerified) {
    throw new ApiError(
      403,
      "Please verify your email before logging in.",
      { requiresVerification: true }
    );
  }

  // Compare password
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    user.failedLoginAttempts += 1;

    if (user.failedLoginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
      throw new ApiError(
        403,
        "Account locked for 15 minutes due to multiple failed login attempts."
      );
    }

    await user.save();
    throw new ApiError(401, "Invalid email or password");
  }

  // Reset login attempts on success
  user.failedLoginAttempts = 0;
  user.lockUntil = null;

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  user.refreshToken = hashedRefreshToken;
  await user.save();

  return {
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
    },
    accessToken,
    refreshToken,
  };
};

/* ===========================
   Refresh Access Token
=========================== */
export const refreshAccessTokenService = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch (error) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(decoded.id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (!user.refreshToken) {
    throw new ApiError(401, "Please login again.");
  }

  const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);

  if (!isMatch) {
    throw new ApiError(401, "Invalid refresh token");
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

/* ===========================
   Logout User
=========================== */
export const logoutUser = async (userId, accessToken) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.refreshToken = null;

  try {
    const redis = getRedisClient();
    if (redis?.isOpen && accessToken) {
      await redis.set(`blacklist:${accessToken}`, "true", { EX: 15 * 60 });
    }
  } catch (e) {}

  await user.save();
  return true;
};

/* ===========================
   Forgot Password
=========================== */
export const forgotPasswordService = async (email) => {
  const normalizedEmail = (email || "").trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  try {
    const redis = getRedisClient();
    if (redis?.isOpen) {
      const cooldown = await redis.get(`reset-cooldown:${normalizedEmail}`);
      if (cooldown) {
        throw new ApiError(429, "Please wait 60 seconds before requesting another password reset OTP.");
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }

  const otp = generateOTP();

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Reset Your Password - Hospital Management System",
      html: `
        <div style="font-family: Arial, sans-serif;">
          <h2>Password Reset Request</h2>
          <p>Hello <b>${user.firstName}</b>,</p>
          <p>Your password reset OTP is:</p>
          <h1 style="letter-spacing:5px;color:#2563eb;">${otp}</h1>
          <p>This OTP is valid for <b>5 minutes</b>.</p>
          <p>If you did not request a password reset, you can safely ignore this email.</p>
          <hr>
          <small>Hospital Management System</small>
        </div>
      `,
    });
  } catch (err) {
    console.error("[Auth Service] Password reset email dispatch error:", err.message);
    throw new ApiError(502, "Unable to send password reset email");
  }

  try {
    const redis = getRedisClient();
    if (redis?.isOpen) {
      await redis.set(`reset:${normalizedEmail}`, otp, { EX: 300 });
      await redis.set(`reset-cooldown:${normalizedEmail}`, "1", { EX: 60 });
    }
  } catch (e) {}

  return {
    message: "Password reset OTP sent successfully.",
  };
};

/* ===========================
   Reset Password
=========================== */
export const resetPasswordService = async (email, otp, newPassword) => {
  const normalizedEmail = (email || "").trim().toLowerCase();

  if (!isStrongPassword(newPassword)) {
    throw new ApiError(400, PASSWORD_REQUIREMENTS);
  }

  let storedOTP = null;
  try {
    const redis = getRedisClient();
    if (redis?.isOpen) {
      storedOTP = await redis.get(`reset:${normalizedEmail}`);
    }
  } catch (e) {}

  if (!storedOTP) {
    throw new ApiError(400, "OTP has expired or does not exist");
  }

  if (storedOTP !== otp) {
    throw new ApiError(400, "Invalid OTP");
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  for (const oldPassword of user.passwordHistory || []) {
    const isSame = await bcrypt.compare(newPassword, oldPassword);
    if (isSame) {
      throw new ApiError(400, "You cannot reuse any of your last 5 passwords.");
    }
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;
  user.passwordHistory.push(hashedPassword);

  if (user.passwordHistory.length > 5) {
    user.passwordHistory = user.passwordHistory.slice(-5);
  }

  user.refreshToken = null;
  await user.save();

  try {
    const redis = getRedisClient();
    if (redis?.isOpen) {
      await redis.del(`reset:${normalizedEmail}`);
    }
  } catch (e) {}

  return {
    message: "Password reset successfully",
  };
};

/* ===========================
   Change Password
=========================== */
export const changePasswordService = async (userId, oldPassword, newPassword) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isOldPasswordCorrect = await bcrypt.compare(oldPassword, user.password);

  if (!isOldPasswordCorrect) {
    throw new ApiError(400, "Old password is incorrect");
  }

  const isSamePassword = await bcrypt.compare(newPassword, user.password);

  if (isSamePassword) {
    throw new ApiError(400, "New password cannot be the same as the old password");
  }

  if (user.passwordHistory?.length) {
    for (const oldHash of user.passwordHistory) {
      const matched = await bcrypt.compare(newPassword, oldHash);
      if (matched) {
        throw new ApiError(400, "You cannot reuse your previous passwords");
      }
    }
  }

  user.passwordHistory = [...(user.passwordHistory || []), user.password];

  if (user.passwordHistory.length > 5) {
    user.passwordHistory.shift();
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;
  user.refreshToken = null;

  await user.save();

  return {
    message: "Password changed successfully",
  };
};