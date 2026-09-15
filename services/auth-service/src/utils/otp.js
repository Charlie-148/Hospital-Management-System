import crypto from "node:crypto";

export const generateOTP = () => {
  // Cryptographically secure 6-digit OTP
  return crypto.randomInt(100000, 1000000).toString();
};

export const hashOTP = (otp) => {
  return crypto.createHash("sha256").update(String(otp)).digest("hex");
};

export const verifyOTPHash = (otp, hash) => {
  if (!otp || !hash) return false;
  const computedHash = hashOTP(otp);
  return crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(hash));
};