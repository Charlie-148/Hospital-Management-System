import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // MongoDB TTL Index automatically deletes expired documents
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookups by email
otpSchema.index({ email: 1, createdAt: -1 });

const Otp = mongoose.model("Otp", otpSchema);

export default Otp;
