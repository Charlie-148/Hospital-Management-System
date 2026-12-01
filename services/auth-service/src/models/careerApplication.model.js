import mongoose from "mongoose";

const careerApplicationSchema = new mongoose.Schema(
  {
    applicationRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    role: {
      type: String,
      enum: [
        "DOCTOR",
        "NURSE",
        "RECEPTIONIST",
        "PHARMACIST",
        "LAB_TECHNICIAN",
        "ADMIN_STAFF",
        "OTHER",
      ],
      required: true,
      index: true,
    },
    otherRoleTitle: {
      type: String,
      trim: true,
      default: "",
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
      default: "General",
    },
    qualification: {
      type: String,
      required: true,
      trim: true,
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: "",
    },
    availability: {
      type: String,
      enum: ["FULL_TIME", "PART_TIME", "ON_CALL", "SHIFT_BASED"],
      default: "FULL_TIME",
    },
    coverNote: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: [
        "SUBMITTED",
        "UNDER_REVIEW",
        "SHORTLISTED",
        "INTERVIEW",
        "APPROVED",
        "HIRED",
        "REJECTED",
      ],
      default: "SUBMITTED",
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    reviewedByName: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    provisionedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    provisionedRole: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

/**
 * Uses dedicated HR database `hospital-hr-db` and collection `career_applications`.
 */
export const getCareerApplicationModel = () => {
  const hrDb = mongoose.connection.useDb("hospital-hr-db", { useCache: true });
  return (
    hrDb.models.CareerApplication ||
    hrDb.model("CareerApplication", careerApplicationSchema, "career_applications")
  );
};

export default getCareerApplicationModel;
