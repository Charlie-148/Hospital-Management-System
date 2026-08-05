import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import {
  registerUser,
  loginUser,
  refreshAccessTokenService,
  logoutUser,
  verifyOTPService,
  resendOTPService,
  forgotPasswordService,
  resetPasswordService,
  changePasswordService,
} from "../services/auth.service.js";


export const resendOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const result = await resendOTPService(email);

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "OTP sent successfully"
    )
  );
});

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);

  res
    .status(201)
    .json(new ApiResponse(201, user, "User registered successfully"));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const data = await loginUser(email, password);

res.cookie("refreshToken", data.refreshToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});

return res.status(200).json(
  new ApiResponse(
    200,
    {
      user: data.user,
      accessToken: data.accessToken,
    },
    "Login successful"
  )
);
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  const result = await refreshAccessTokenService(refreshToken);

  res.cookie("refreshToken", result.refreshToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

  return res.status(200).json(
  new ApiResponse(
    200,
    {
      accessToken: result.accessToken,
    },
    "Access token refreshed successfully"
  )
  );
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];

  await logoutUser(
    req.user.id,
    token
  );

  res.clearCookie("refreshToken", {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      null,
      "Logged out successfully"
    )
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const result = await forgotPasswordService(email);

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Password reset OTP sent successfully."
    )
  );
});

export const verifyOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const result = await verifyOTPService(email, otp);

  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Email verified successfully"
    )
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  const result = await resetPasswordService(
    email,
    otp,
    newPassword
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Password reset successfully"
    )
  );
});

export const changePassword = asyncHandler(
  async (req, res) => {

    const { oldPassword, newPassword } = req.body;

    const result = await changePasswordService(
      req.user.id,
      oldPassword,
      newPassword
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        result,
        "Password changed successfully"
      )
    );
  }
);