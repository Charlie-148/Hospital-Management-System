import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/jwt.js";
import { getRedisClient } from "../config/redis.js";
import { generateOTP } from "../utils/otp.js";
import { sendEmail } from "../utils/email.js";
import {
  isStrongPassword,
  PASSWORD_REQUIREMENTS,
} from "../utils/passwordValidator.js";


/* ===========================
   Register User
=========================== */
export const registerUser = async (userData) => {
  const { firstName, lastName, email, password, role } = userData;

  if (!isStrongPassword(password)) {// Check if password meets strength requirements
    throw new ApiError(400, PASSWORD_REQUIREMENTS);
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, "User already exists");
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

 

const user = await User.create({
  firstName,
  lastName,
  email,
  password: hashedPassword,
  passwordHistory: [hashedPassword],
  role,
  isVerified: false,
});

  // Generate OTP
 // Generate OTP

 const cooldown = await getRedisClient().get(
  `otp-cooldown:${email}`
);

if (cooldown) {
  throw new ApiError(
    429,
    "Please wait 60 seconds before requesting another OTP."
  );
}
const otp = generateOTP();

console.log("OTP Generated:", otp);

const redis = getRedisClient();

console.log("Redis Client Connected:", redis.isOpen);

await redis.set(`otp:${email}`, otp, {
  EX: 300,
});

await getRedisClient().set(//to set the cooldwown for 60 seconds
  `otp-cooldown:${email}`,
  "1",
  {
    EX: 60,
  }
);

console.log("OTP Stored Successfully");

const value = await redis.get(`otp:${email}`);

console.log("Stored OTP:", value);

  // Send OTP email
  await sendEmail({
    to: email,
    subject: "Verify Your Email - Hospital Management System",
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Email Verification</h2>

        <p>Hello ${firstName},</p>

        <p>Your OTP for email verification is:</p>

        <h1 style="letter-spacing:5px;color:#2563eb;">
          ${otp}
        </h1>

        <p>This OTP will expire in <b>5 minutes</b>.</p>

        <p>If you did not create this account, please ignore this email.</p>

        <hr>

        <small>Hospital Management System</small>
      </div>
    `,
  });

  return {
    message:
      "Registration successful. Please verify your email using the OTP sent to your email.",
  };
};
/* ===========================
   Login User
=========================== */

export const loginUser = async (email, password) => {
  // Find user
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Check if account is locked
if (
  user.lockUntil &&
  user.lockUntil > new Date()
) {
  throw new ApiError(
    403,
    "Account is locked. Please try again after 15 minutes."
  );
}

  if (!user.isVerified) {
  throw new ApiError(
    403,
    "Please verify your email before logging in."
  );
}
// console.log("Password from request:", password);
// console.log("User:", user);
// console.log("Stored Password:", user.password);
  // Compare password
  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

 if (!isPasswordValid) {

    user.failedLoginAttempts += 1;

    if (user.failedLoginAttempts >= 5) {

        user.lockUntil = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await user.save();

        throw new ApiError(
            403,
            "Account locked for 15 minutes due to multiple failed login attempts."
        );
    }

    await user.save();

    throw new ApiError(
        401,
        `Invalid email or password. ${
            5 - user.failedLoginAttempts
        } attempt(s) remaining.`
    );
}
  user.failedLoginAttempts = 0;
  user.lockUntil = null;

  // Generate Tokens
  const accessToken = generateAccessToken(user);

  const refreshToken = generateRefreshToken(user);

  // Hash Refresh Token before saving
  const hashedRefreshToken = await bcrypt.hash(
    refreshToken,
    10
  );

  user.refreshToken = hashedRefreshToken;

  await user.save();

  // Remove sensitive fields
  const userResponse = user.toObject();

  delete userResponse.password;
  delete userResponse.refreshToken;
  delete userResponse.__v;

  return {
    user: userResponse,
    accessToken,
    refreshToken,
  };
};

/* ===========================
   Refresh Access Token
=========================== */

export const refreshAccessTokenService = async (
  refreshToken
) => {
  if (!refreshToken) {
    throw new ApiError(
      401,
      "Refresh token is required"
    );
  }

  let decoded;

  // Verify Refresh Token
  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch (error) {
    throw new ApiError(
      401,
      "Invalid or expired refresh token"
    );
  }

  // Find User
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new ApiError(
      404,
      "User not found"
    );
  }

  // User logged out
  if (!user.refreshToken) {
    throw new ApiError(
      401,
      "Please login again."
    );
  }

  // Compare Refresh Token
  const isMatch = await bcrypt.compare(
    refreshToken,
    user.refreshToken
  );

  if (!isMatch) {
    throw new ApiError(
      401,
      "Invalid refresh token"
    );
  }

  // Generate New Tokens (Rotation)
  const newAccessToken = generateAccessToken(user);

  const newRefreshToken = generateRefreshToken(user);

  // Hash New Refresh Token
  const hashedRefreshToken = await bcrypt.hash(
    newRefreshToken,
    10
  );

  // Save New Refresh Token
  user.refreshToken = hashedRefreshToken;

  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

export const logoutUser = async (
    userId,
    accessToken
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Remove refresh token
  user.refreshToken = null;

  const redis = getRedisClient();

  await redis.set(
    `blacklist:${accessToken}`,
    "true",
    {
        EX: 15 * 60
    }
  );

  await user.save();

  return true;
};

export const resendOTPService = async (email) => {//function to resend the otp to the user
  // Find user
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Already verified
  if (user.isVerified) {
    throw new ApiError(400, "User is already verified");
  }

  const cooldown = await getRedisClient().get(
  `otp-cooldown:${email}`
);

if (cooldown) {
  throw new ApiError(
    429,
    "Please wait 60 seconds before requesting another OTP."
  );
}

  // Generate new OTP
  const otp = generateOTP();

  // Store in Redis (5 min)
  await getRedisClient().set(
    `otp:${email}`,
    otp,
    {
      EX: 300,
    }
  );

  await getRedisClient().set(
  `otp-cooldown:${email}`,
  "1",
  {
    EX: 60,
  }
  );

  // Send Email
  await sendEmail({
    to: email,
    subject: "Resend OTP - Hospital Management System",
    html: `
      <h2>Email Verification</h2>

      <p>Hello ${user.firstName},</p>

      <p>Your new OTP is:</p>

      <h1>${otp}</h1>

      <p>This OTP expires in 5 minutes.</p>
    `,
  });

  return {
    message: "OTP sent successfully",
  };
};

export const forgotPasswordService = async (email) => {
  // Find user
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const cooldown = await getRedisClient().get(
  `reset-cooldown:${email}`
);

if (cooldown) {
  throw new ApiError(
    429,
    "Please wait 60 seconds before requesting another password reset OTP."
  );
}

  // Generate OTP
  const otp = generateOTP();

  // Store OTP in Redis (5 minutes)
  await getRedisClient().set(
    `reset:${email}`,
    otp,
    {
      EX: 300,
    }
  );

  await getRedisClient().set(
  `reset-cooldown:${email}`,
  "1",
  {
    EX: 60,
  }
  );

  // Send Email
  await sendEmail({
    to: email,
    subject: "Reset Your Password - Hospital Management System",
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Password Reset Request</h2>

        <p>Hello <b>${user.firstName}</b>,</p>

        <p>Your password reset OTP is:</p>

        <h1 style="letter-spacing:5px;color:#2563eb;">
          ${otp}
        </h1>

        <p>This OTP is valid for <b>5 minutes</b>.</p>

        <p>If you did not request a password reset, you can safely ignore this email.</p>

        <hr>

        <small>Hospital Management System</small>
      </div>
    `,
  });

  return {
    message: "Password reset OTP sent successfully.",
  };
};

export const verifyOTPService = async (email, otp) => {
  // Read OTP from Redis
  const storedOTP = await getRedisClient().get(`otp:${email}`);

  if (!storedOTP) {
    throw new ApiError(400, "OTP has expired or does not exist");
  }

  // Compare OTP
  if (storedOTP !== otp) {
    throw new ApiError(400, "Invalid OTP");
  }

  // Find user
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Already verified
  if (user.isVerified) {
    throw new ApiError(400, "User is already verified");
  }

  // Verify user
  user.isVerified = true;
  await user.save();

  // Delete OTP from Redis
  await getRedisClient().del(`otp:${email}`);

  return {
    message: "Email verified successfully",
  };
};

export const resetPasswordService = async (
  email,
  otp,
  newPassword
) => {

   if (!isStrongPassword(newPassword)) {// Check if password meets strength requirements
    throw new ApiError(400, PASSWORD_REQUIREMENTS);
  }
  // Read OTP from Redis
  const storedOTP = await getRedisClient().get(`reset:${email}`);

  if (!storedOTP) {
    throw new ApiError(400, "OTP has expired or does not exist");
  }

  if (storedOTP !== otp) {
    throw new ApiError(400, "Invalid OTP");
  }

  // Find user
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Check against last 5 passwords
for (const oldPassword of user.passwordHistory) {
  const isSame = await bcrypt.compare(
    newPassword,
    oldPassword
  );
1
  if (isSame) {
    throw new ApiError(
      400,
      "You cannot reuse any of your last 5 passwords."
    );
  }
}

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  user.password = hashedPassword;

  user.passwordHistory.push(hashedPassword);

// Keep only the latest 5 passwords
if (user.passwordHistory.length > 5) {
  user.passwordHistory =
    user.passwordHistory.slice(-5);
}

  // Remove refresh token (forces re-login)
  user.refreshToken = null;

  await user.save();

  // Delete OTP
  await getRedisClient().del(`reset:${email}`);

  return {
    message: "Password reset successfully",
  };
};

export const changePasswordService = async (
  userId,
  oldPassword,
  newPassword
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Verify old password
  const isOldPasswordCorrect = await bcrypt.compare(
    oldPassword,
    user.password
  );

  if (!isOldPasswordCorrect) {
    throw new ApiError(400, "Old password is incorrect");
  }

  // Prevent using the same password
  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.password
  );

  if (isSamePassword) {
    throw new ApiError(
      400,
      "New password cannot be the same as the old password"
    );
  }

  // Password history check
  if (user.passwordHistory?.length) {
    for (const oldHash of user.passwordHistory) {
      const matched = await bcrypt.compare(
        newPassword,
        oldHash
      );

      if (matched) {
        throw new ApiError(
          400,
          "You cannot reuse your previous passwords"
        );
      }
    }
  }

  // Save current password to history
  user.passwordHistory = [
    ...(user.passwordHistory || []),
    user.password,
  ];

  // Keep only last 5 passwords
  if (user.passwordHistory.length > 5) {
    user.passwordHistory.shift();
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(
    newPassword,
    10
  );

  user.password = hashedPassword;

  // Force logout on all devices
  user.refreshToken = null;

  await user.save();

  return {
    message: "Password changed successfully",
  };
};