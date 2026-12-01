import { z } from "zod";

export const createAppointmentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  doctorId: z.string().min(1, "Doctor ID is required"),
  scheduledAt: z.coerce.date({ message: "A valid appointment date is required" }),
  reason: z.string().trim().min(1, "Reason is required").max(500).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
  patientEmail: z.string().optional().default(""),
  patientPhone: z.string().optional().default(""),
  patientName: z.string().optional().default(""),
  doctorName: z.string().optional().default(""),
  doctorSpecialization: z.string().optional().default(""),
  doctorDepartment: z.string().optional().default(""),
  appointmentCharges: z.coerce.number().min(5, "Appointment charges must be at least 5 dollars ($5)").max(30, "Appointment charges cannot be higher than 30 dollars ($30)").optional().default(15),
});

export const updateAppointmentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required").optional(),
  doctorId: z.string().min(1, "Doctor ID is required").optional(),
  scheduledAt: z.coerce.date({ message: "A valid appointment date is required" }).optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW", "EXPIRED"]).optional(),
  reason: z.string().trim().min(1, "Reason is required").max(500).optional(),
  notes: z.string().trim().max(500).optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field is required",
});

export const appointmentIdSchema = z.object({
  id: z.string().min(1, "Appointment ID is required"),
});

export const appointmentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW", "EXPIRED"]).optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
});
