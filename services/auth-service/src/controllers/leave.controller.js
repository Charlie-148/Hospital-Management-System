import crypto from "crypto";
import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/user.model.js";
import getStaffLeaveModel from "../models/staffLeave.model.js";
import { sendEmail } from "../utils/email.js";

const ANNUAL_LEAVE_ALLOWANCE_DAYS = 24;

const calculateLeaveDays = (startDate, endDate, halfDay) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  if (diffDays <= 1 && halfDay) {
    return 0.5;
  }
  return Math.max(1, diffDays);
};

/* =========================================================================
   POST /api/auth/leaves
   Staff submits a new leave request (saved in hospital-hr-db.staff_leaves)
========================================================================= */
export const applyForLeave = asyncHandler(async (req, res) => {
  const StaffLeave = getStaffLeaveModel();
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    throw new ApiError(401, "Authenticated staff session required");
  }

  const {
    leaveType,
    startDate,
    endDate,
    halfDay = false,
    department = "General",
    reason,
    handoverNotes = "",
    emergencyContact = "",
  } = req.body;

  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  if (end < start) {
    throw new ApiError(400, "End date cannot be earlier than start date");
  }

  // Prevent overlapping active leave requests
  const overlapping = await StaffLeave.findOne({
    staffUserId: userId,
    status: { $in: ["PENDING", "APPROVED"] },
    startDate: { $lte: end },
    endDate: { $gte: start },
  });

  if (overlapping) {
    throw new ApiError(
      409,
      `You already have a ${overlapping.status.toLowerCase()} leave request (${overlapping.leaveRef}) overlapping these dates`
    );
  }

  const totalDays = calculateLeaveDays(startDate, endDate, halfDay);
  const staffDoc = await User.findById(userId).select("firstName lastName email role").lean().catch(() => null);
  const staffName = staffDoc?.firstName
    ? `${staffDoc.firstName} ${staffDoc.lastName || ""}`.trim()
    : req.user?.email || "Staff Member";

  const leaveRef = `LV-${String(req.user?.role || "STF").slice(0, 3)}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  const leave = await StaffLeave.create({
    leaveRef,
    staffUserId: userId,
    staffName,
    staffEmail: req.user.email,
    staffRole: req.user.role,
    department,
    leaveType,
    startDate: start,
    endDate: end,
    totalDays,
    halfDay: Boolean(halfDay && totalDays === 0.5),
    reason,
    handoverNotes,
    emergencyContact,
    status: "PENDING",
  });

  return res.status(201).json(
    new ApiResponse(201, leave, "Leave request submitted successfully")
  );
});

/* =========================================================================
   GET /api/auth/leaves/my
   Staff views their own leave history & allowance summary
========================================================================= */
export const getMyLeaves = asyncHandler(async (req, res) => {
  const StaffLeave = getStaffLeaveModel();
  const userId = req.user?._id || req.user?.id;

  const leaves = await StaffLeave.find({ staffUserId: userId })
    .sort({ createdAt: -1 })
    .lean();

  const currentYear = new Date().getFullYear();
  let usedDaysThisYear = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;

  leaves.forEach((lv) => {
    if (lv.status === "PENDING") pendingCount += 1;
    if (lv.status === "APPROVED") {
      approvedCount += 1;
      if (new Date(lv.startDate).getFullYear() === currentYear && lv.leaveType !== "UNPAID") {
        usedDaysThisYear += lv.totalDays || 0;
      }
    }
    if (lv.status === "REJECTED") rejectedCount += 1;
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        leaves,
        summary: {
          allowanceDays: ANNUAL_LEAVE_ALLOWANCE_DAYS,
          usedDays: usedDaysThisYear,
          remainingDays: Math.max(0, ANNUAL_LEAVE_ALLOWANCE_DAYS - usedDaysThisYear),
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
        },
      },
      "Staff leave records retrieved"
    )
  );
});

/* =========================================================================
   PATCH /api/auth/leaves/:id/cancel
   Staff cancels their own PENDING leave request
========================================================================= */
export const cancelMyLeave = asyncHandler(async (req, res) => {
  const StaffLeave = getStaffLeaveModel();
  const { id } = req.params;
  const userId = req.user?._id || req.user?.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid leave request ID");
  }

  const leave = await StaffLeave.findById(id);
  if (!leave) {
    throw new ApiError(404, "Leave request not found");
  }

  if (String(leave.staffUserId) !== String(userId) && req.user?.role !== "ADMIN") {
    throw new ApiError(403, "You can only cancel your own leave requests");
  }

  if (leave.status !== "PENDING") {
    throw new ApiError(400, `Only pending leave requests can be cancelled (current: ${leave.status})`);
  }

  leave.status = "CANCELLED";
  await leave.save();

  return res.status(200).json(
    new ApiResponse(200, leave, "Leave request cancelled")
  );
});

/* =========================================================================
   GET /api/auth/leaves
   Admin views all staff leave requests across the hospital
========================================================================= */
export const getAllLeaves = asyncHandler(async (req, res) => {
  const StaffLeave = getStaffLeaveModel();
  const { status, role } = req.query;

  const filter = {};
  if (status && status !== "ALL") {
    filter.status = String(status).toUpperCase();
  }
  if (role && role !== "ALL") {
    filter.staffRole = String(role).toUpperCase();
  }

  const [leaves, totalCount, pendingCount, approvedCount, rejectedCount] =
    await Promise.all([
      StaffLeave.find(filter).sort({ createdAt: -1 }).limit(200).lean(),
      StaffLeave.countDocuments(),
      StaffLeave.countDocuments({ status: "PENDING" }),
      StaffLeave.countDocuments({ status: "APPROVED" }),
      StaffLeave.countDocuments({ status: "REJECTED" }),
    ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        leaves,
        summary: {
          total: totalCount,
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
        },
      },
      "All staff leave requests retrieved"
    )
  );
});

/* =========================================================================
   PATCH /api/auth/leaves/:id/review
   Admin approves or rejects a staff leave request
========================================================================= */
export const reviewLeaveRequest = asyncHandler(async (req, res) => {
  const StaffLeave = getStaffLeaveModel();
  const { id } = req.params;
  const { status, adminRemarks = "" } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid leave request ID");
  }

  const leave = await StaffLeave.findById(id);
  if (!leave) {
    throw new ApiError(404, "Leave request not found");
  }

  if (leave.status === "CANCELLED") {
    throw new ApiError(400, "Cannot review a cancelled leave request");
  }

  const reviewerId = req.user?._id || req.user?.id || null;
  let reviewerName = req.user?.email || "Admin";
  if (reviewerId) {
    const reviewerDoc = await User.findById(reviewerId).select("firstName lastName email").lean().catch(() => null);
    if (reviewerDoc?.firstName) {
      reviewerName = `${reviewerDoc.firstName} ${reviewerDoc.lastName || ""}`.trim();
    }
  }

  leave.status = status;
  leave.reviewedBy = reviewerId;
  leave.reviewedByName = reviewerName;
  leave.reviewedAt = new Date();
  leave.adminRemarks = adminRemarks;
  await leave.save();

  sendEmail({
    to: leave.staffEmail,
    subject: `Leave Request ${status} (${leave.leaveRef}) - MediFlow HMS`,
    text: `Hello ${leave.staffName},\n\nYour ${leave.leaveType} leave request (${leave.leaveRef}) for ${leave.totalDays} day(s) has been ${status} by ${reviewerName}.\n${
      adminRemarks ? `\nRemarks: ${adminRemarks}\n` : ""
    }\nMediFlow Medical Centre HR`,
  }).catch((err) => {
    console.warn("[Leave Review] Email notification skipped:", err.message);
  });

  return res.status(200).json(
    new ApiResponse(200, leave, `Leave request ${status.toLowerCase()} successfully`)
  );
});
