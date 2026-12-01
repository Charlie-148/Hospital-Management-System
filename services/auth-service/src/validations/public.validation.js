import { z } from "zod";

export const careerApplicationSchema = z
  .object({
    role: z.enum(
      [
        "DOCTOR",
        "NURSE",
        "RECEPTIONIST",
        "PHARMACIST",
        "LAB_TECHNICIAN",
        "ADMIN_STAFF",
        "OTHER",
      ],
      { errorMap: () => ({ message: "Please select a valid career role" }) }
    ),
    otherRoleTitle: z.string().trim().max(80).optional().default(""),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name cannot exceed 100 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Please enter a valid 10-digit phone number"),
    department: z.string().trim().max(100).optional().default("General"),
    qualification: z
      .string()
      .trim()
      .min(2, "Please provide your qualification or degree")
      .max(120),
    experienceYears: z.coerce
      .number()
      .min(0, "Experience cannot be negative")
      .max(60, "Experience cannot exceed 60 years")
      .default(0),
    licenseNumber: z.string().trim().max(80).optional().default(""),
    availability: z
      .enum(["FULL_TIME", "PART_TIME", "ON_CALL", "SHIFT_BASED"])
      .optional()
      .default("FULL_TIME"),
    coverNote: z.string().trim().max(1500).optional().default(""),
  })
  .refine(
    (data) => data.role !== "OTHER" || (data.otherRoleTitle && data.otherRoleTitle.length >= 2),
    {
      message: "Please specify the role title when applying under Other Roles",
      path: ["otherRoleTitle"],
    }
  );

export const approveCareerSchema = z.object({
  adminRemarks: z.string().trim().max(500).optional().default(""),
  appointmentCharges: z.coerce.number().min(5).max(30).optional().default(15),
  customPassword: z.string().min(8).max(100).optional(),
});

export const rejectCareerSchema = z.object({
  adminRemarks: z.string().trim().max(500).optional().default(""),
});

export const createLeaveSchema = z
  .object({
    leaveType: z.enum(
      ["CASUAL", "SICK", "ANNUAL", "EMERGENCY", "MATERNITY_PATERNITY", "UNPAID"],
      { errorMap: () => ({ message: "Please select a valid leave type" }) }
    ),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    halfDay: z.boolean().optional().default(false),
    department: z.string().trim().max(100).optional().default("General"),
    reason: z
      .string()
      .trim()
      .min(5, "Please provide a brief reason (at least 5 characters)")
      .max(1000),
    handoverNotes: z.string().trim().max(1000).optional().default(""),
    emergencyContact: z.string().trim().max(40).optional().default(""),
  })
  .refine(
    (data) => {
      const s = new Date(data.startDate);
      const e = new Date(data.endDate);
      return !isNaN(s.getTime()) && !isNaN(e.getTime()) && e >= s;
    },
    {
      message: "End date must be on or after the start date",
      path: ["endDate"],
    }
  );

export const reviewLeaveSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"], {
    errorMap: () => ({ message: "Decision must be APPROVED or REJECTED" }),
  }),
  adminRemarks: z.string().trim().max(500).optional().default(""),
});
