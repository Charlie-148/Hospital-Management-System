import mongoose from "mongoose";

const staffLeaveSchema = new mongoose.Schema(
  {
    leaveRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    staffUserId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    staffName: {
      type: String,
      required: true,
      trim: true,
    },
    staffEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    staffRole: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: "General",
    },
    leaveType: {
      type: String,
      enum: [
        "CASUAL",
        "SICK",
        "ANNUAL",
        "EMERGENCY",
        "MATERNITY_PATERNITY",
        "UNPAID",
      ],
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      required: true,
      index: true,
    },
    totalDays: {
      type: Number,
      required: true,
      min: 0.5,
    },
    halfDay: {
      type: Boolean,
      default: false,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    handoverNotes: {
      type: String,
      trim: true,
      default: "",
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"],
      default: "PENDING",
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
  },
  { timestamps: true }
);

/**
 * Uses dedicated HR database `hospital-hr-db` and collection `staff_leaves`.
 */
export const getStaffLeaveModel = () => {
  const hrDb = mongoose.connection.useDb("hospital-hr-db", { useCache: true });
  return (
    hrDb.models.StaffLeave ||
    hrDb.model("StaffLeave", staffLeaveSchema, "staff_leaves")
  );
};

export default getStaffLeaveModel;
