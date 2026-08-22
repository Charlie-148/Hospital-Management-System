import { z } from "zod";

export const createAppointmentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  doctorId: z.string().min(1, "Doctor ID is required"),
  scheduledAt: z.coerce.date({ message: "A valid appointment date is required" }),
  reason: z.string().trim().min(1, "Reason is required").max(500).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export const updateAppointmentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required").optional(),
  doctorId: z.string().min(1, "Doctor ID is required").optional(),
  scheduledAt: z.coerce.date({ message: "A valid appointment date is required" }).optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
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
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
});
