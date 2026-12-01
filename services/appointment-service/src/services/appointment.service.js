import jwt from "jsonwebtoken";
import Appointment from "../models/appointment.model.js";
import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";
import env from "../config/env.js";
import { sendAppointmentBookingConfirmation } from "../utils/appointmentNotifier.js";

const doctorProfileCache = new Map();
const patientProfileCache = new Map();

const getDoctorProfileId = async (userId) => {
  if (!userId) return null;
  const key = String(userId);
  if (doctorProfileCache.has(key)) return doctorProfileCache.get(key);

  try {
    const token = jwt.sign({ id: key, role: "ADMIN" }, env.ACCESS_TOKEN_SECRET, { expiresIn: "5m" });
    const response = await fetch(`${env.DOCTOR_SERVICE_URL}/api/doctors/user/${key}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const json = await response.json();
      const profile = json.data || json;
      if (profile?._id) {
        doctorProfileCache.set(key, String(profile._id));
        return String(profile._id);
      }
    }
  } catch (e) {
    console.warn(`[Appointment Service] Could not fetch doctor profile for userId ${userId}:`, e.message);
  }
  return null;
};

const getPatientProfileId = async (userId) => {
  if (!userId) return null;
  const key = String(userId);
  if (patientProfileCache.has(key)) return patientProfileCache.get(key);

  try {
    const token = jwt.sign({ id: key, role: "ADMIN" }, env.ACCESS_TOKEN_SECRET, { expiresIn: "5m" });
    const response = await fetch(`${env.PATIENT_SERVICE_URL}/api/patients/user/${key}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const json = await response.json();
      const profile = json.data || json;
      if (profile?._id) {
        patientProfileCache.set(key, String(profile._id));
        return String(profile._id);
      }
    }
  } catch (e) {
    console.warn(`[Appointment Service] Could not fetch patient profile for userId ${userId}:`, e.message);
  }
  return null;
};

const isActorAppointmentOwnerOrDoctor = async (appointment, actor) => {
  if ([ROLES.ADMIN, ROLES.RECEPTIONIST].includes(actor.role)) {
    return true;
  }

  if (actor.role === ROLES.PATIENT) {
    const patientProfileId = await getPatientProfileId(actor.id);
    return (
      String(appointment.patientId) === String(actor.id) ||
      String(appointment.createdBy) === String(actor.id) ||
      (patientProfileId && String(appointment.patientId) === String(patientProfileId))
    );
  }

  if (actor.role === ROLES.DOCTOR) {
    const doctorProfileId = await getDoctorProfileId(actor.id);
    return (
      String(appointment.doctorId) === String(actor.id) ||
      String(appointment.createdBy) === String(actor.id) ||
      (doctorProfileId && String(appointment.doctorId) === String(doctorProfileId))
    );
  }

  return false;
};

const ensureObjectId = (value, label) => {
  if (!value || typeof value !== "string" || !value.match(/^[0-9a-fA-F]{24}$/)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
};

const normalizeQuery = (query = {}) => {
  const filters = {};

  if (query.status) filters.status = query.status;
  if (query.patientId) filters.patientId = query.patientId;
  if (query.doctorId) filters.doctorId = query.doctorId;

  return filters;
};

const hasSchedulingConflict = async (doctorId, scheduledAt, excludeId = null) => {
  const targetTime = new Date(scheduledAt).getTime();
  // For 15-minute intervals, check +/- 14 minutes to allow adjacent slots
  const startTime = new Date(targetTime - 14 * 60 * 1000);
  const endTime = new Date(targetTime + 14 * 60 * 1000);

  const query = {
    doctorId,
    scheduledAt: { $gt: startTime, $lt: endTime },
    status: { $ne: "CANCELLED" },
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existing = await Appointment.findOne(query).lean();
  return Boolean(existing);
};

export const createAppointmentService = async (data, actor) => {
  if (![ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.PATIENT].includes(actor.role)) {
    throw new ApiError(403, "You are not allowed to create appointments");
  }

  ensureObjectId(data.patientId, "patient ID");
  ensureObjectId(data.doctorId, "doctor ID");

  const appointmentDate = new Date(data.scheduledAt);
  if (Number.isNaN(appointmentDate.getTime())) {
    throw new ApiError(400, "Appointment date is invalid");
  }

  const conflict = await hasSchedulingConflict(data.doctorId, appointmentDate);
  if (conflict) {
    throw new ApiError(409, "This doctor is already booked at the selected time");
  }

  const charges = Math.min(30, Math.max(5, Number(data.appointmentCharges ?? 15)));

  const appointment = await Appointment.create({
    ...data,
    appointmentCharges: charges,
    patientEmail: data.patientEmail || actor.email || "",
    patientPhone: data.patientPhone || "",
    patientName: data.patientName || "",
    createdBy: actor.id,
    scheduledAt: appointmentDate,
  });

  // Asynchronously dispatch Email and SMS notification to patient
  sendAppointmentBookingConfirmation(appointment, actor).catch((err) => {
    console.error("[Appointment Service] Booking confirmation notification failed:", err.message);
  });

  return appointment;
};

export const getAppointmentsService = async (query, actor) => {
  // Proactively expire past unattended appointments (> 2 hours past)
  Appointment.updateMany(
    { status: "SCHEDULED", scheduledAt: { $lt: new Date(Date.now() - 2 * 60 * 60 * 1000) } },
    { $set: { status: "EXPIRED" } }
  ).catch(() => {});

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;
  const filters = normalizeQuery(query);

  if (actor.role === ROLES.PATIENT) {
    const patientProfileId = await getPatientProfileId(actor.id);
    const patientIds = [actor.id];
    if (patientProfileId) patientIds.push(patientProfileId);
    if (query.patientId && !patientIds.includes(query.patientId)) {
      patientIds.push(query.patientId);
    }
    filters.$or = [
      { patientId: { $in: patientIds } },
      { createdBy: actor.id },
    ];
    delete filters.patientId;
  }

  if (actor.role === ROLES.DOCTOR) {
    const doctorProfileId = await getDoctorProfileId(actor.id);
    const doctorIds = [actor.id];
    if (doctorProfileId) doctorIds.push(doctorProfileId);
    if (query.doctorId && !doctorIds.includes(query.doctorId)) {
      doctorIds.push(query.doctorId);
    }
    filters.$or = [
      { doctorId: { $in: doctorIds } },
      { createdBy: actor.id },
    ];
    delete filters.doctorId;
  }

  const [appointments, total] = await Promise.all([
    Appointment.find(filters)
      .sort({ scheduledAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Appointment.countDocuments(filters),
  ]);

  return {
    data: appointments,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

export const getAppointmentByIdService = async (appointmentId, actor) => {
  ensureObjectId(appointmentId, "appointment ID");

  const appointment = await Appointment.findById(appointmentId).lean();

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  const authorized = await isActorAppointmentOwnerOrDoctor(appointment, actor);
  if (!authorized) {
    throw new ApiError(403, "You can only view your own appointments");
  }

  return appointment;
};

export const updateAppointmentService = async (appointmentId, updateData, actor) => {
  ensureObjectId(appointmentId, "appointment ID");

  const appointment = await Appointment.findById(appointmentId);

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  const authorized = await isActorAppointmentOwnerOrDoctor(appointment, actor);
  if (!authorized) {
    throw new ApiError(403, "You can only update appointments scheduled with or created by you");
  }

  // Strict Role Security: Patients can NEVER mark appointments as COMPLETED or NO_SHOW
  if (actor.role === ROLES.PATIENT) {
    if (updateData.status === "COMPLETED") {
      throw new ApiError(
        403,
        "Patients are not authorized to mark appointments as completed. Only attending doctors or hospital staff can complete consultations."
      );
    }
    if (updateData.status === "NO_SHOW") {
      throw new ApiError(
        403,
        "Patients cannot set appointment status to No Show."
      );
    }
  }

  if (updateData.patientId) ensureObjectId(updateData.patientId, "patient ID");
  if (updateData.doctorId) ensureObjectId(updateData.doctorId, "doctor ID");

  if (updateData.doctorId || updateData.scheduledAt) {
    const doctorId = updateData.doctorId || appointment.doctorId;
    const scheduledAt = updateData.scheduledAt || appointment.scheduledAt;

    const conflict = await hasSchedulingConflict(doctorId, scheduledAt, appointmentId);
    if (conflict) {
      throw new ApiError(409, "This doctor is already booked at the selected time");
    }
  }

  Object.assign(appointment, updateData);
  await appointment.save();

  return appointment;
};

export const deleteAppointmentService = async (appointmentId, actor) => {
  ensureObjectId(appointmentId, "appointment ID");

  const appointment = await Appointment.findById(appointmentId);

  if (!appointment) {
    throw new ApiError(404, "Appointment not found");
  }

  const authorized = await isActorAppointmentOwnerOrDoctor(appointment, actor);
  if (!authorized) {
    throw new ApiError(403, "You can only cancel appointments scheduled with or created by you");
  }

  await appointment.deleteOne();
  return appointment;
};

/* ---------------- Get Doctor Availability Slots ---------------- */

export const getDoctorAvailabilityService = async (doctorId, queryDate, actor) => {
  ensureObjectId(doctorId, "doctor ID");

  // Determine target date without UTC timezone drift
  let targetDate = new Date();
  if (queryDate) {
    if (typeof queryDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(queryDate.trim())) {
      const [y, m, d] = queryDate.trim().split("-").map(Number);
      targetDate = new Date(y, m - 1, d);
    } else {
      const parsed = new Date(queryDate);
      if (!Number.isNaN(parsed.getTime())) {
        targetDate = parsed;
      }
    }
  }

  const yyyy = targetDate.getFullYear();
  const mm = String(targetDate.getMonth() + 1).padStart(2, "0");
  const dd = String(targetDate.getDate()).padStart(2, "0");
  const dateString = `${yyyy}-${mm}-${dd}`;

  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  // Fetch all active appointments for this doctor on target date
  const existingAppointments = await Appointment.find({
    doctorId,
    scheduledAt: { $gte: startOfDay, $lte: endOfDay },
    status: { $ne: "CANCELLED" },
  }).lean();

  const bookedTimestamps = existingAppointments.map((a) => new Date(a.scheduledAt).getTime());

  // 15-Minute Interval Consultation Time Slots (28 consultation slots per day)
  const slotDefinitions = [
    // Morning (09:00 AM - 12:00 PM)
    { hour: 9, minute: 0, label: "09:00 AM", period: "Morning" },
    { hour: 9, minute: 15, label: "09:15 AM", period: "Morning" },
    { hour: 9, minute: 30, label: "09:30 AM", period: "Morning" },
    { hour: 9, minute: 45, label: "09:45 AM", period: "Morning" },
    { hour: 10, minute: 0, label: "10:00 AM", period: "Morning" },
    { hour: 10, minute: 15, label: "10:15 AM", period: "Morning" },
    { hour: 10, minute: 30, label: "10:30 AM", period: "Morning" },
    { hour: 10, minute: 45, label: "10:45 AM", period: "Morning" },
    { hour: 11, minute: 0, label: "11:00 AM", period: "Morning" },
    { hour: 11, minute: 15, label: "11:15 AM", period: "Morning" },
    { hour: 11, minute: 30, label: "11:30 AM", period: "Morning" },
    { hour: 11, minute: 45, label: "11:45 AM", period: "Morning" },

    // Afternoon (02:00 PM - 04:00 PM)
    { hour: 14, minute: 0, label: "02:00 PM", period: "Afternoon" },
    { hour: 14, minute: 15, label: "02:15 PM", period: "Afternoon" },
    { hour: 14, minute: 30, label: "02:30 PM", period: "Afternoon" },
    { hour: 14, minute: 45, label: "02:45 PM", period: "Afternoon" },
    { hour: 15, minute: 0, label: "03:00 PM", period: "Afternoon" },
    { hour: 15, minute: 15, label: "03:15 PM", period: "Afternoon" },
    { hour: 15, minute: 30, label: "03:30 PM", period: "Afternoon" },
    { hour: 15, minute: 45, label: "03:45 PM", period: "Afternoon" },

    // Evening (04:00 PM - 06:00 PM)
    { hour: 16, minute: 0, label: "04:00 PM", period: "Evening" },
    { hour: 16, minute: 15, label: "04:15 PM", period: "Evening" },
    { hour: 16, minute: 30, label: "04:30 PM", period: "Evening" },
    { hour: 16, minute: 45, label: "04:45 PM", period: "Evening" },
    { hour: 17, minute: 0, label: "05:00 PM", period: "Evening" },
    { hour: 17, minute: 15, label: "05:15 PM", period: "Evening" },
    { hour: 17, minute: 30, label: "05:30 PM", period: "Evening" },
    { hour: 17, minute: 45, label: "05:45 PM", period: "Evening" },
  ];

  const nowTime = Date.now();

  const slots = slotDefinitions.map((def) => {
    const slotDate = new Date(targetDate);
    slotDate.setHours(def.hour, def.minute, 0, 0);
    const slotTime = slotDate.getTime();

    // Check if conflicting with any existing scheduled appointment within 14 minutes
    const isBooked = bookedTimestamps.some((booked) => Math.abs(booked - slotTime) < 14 * 60 * 1000);
    const isPast = slotTime < nowTime;
    const available = !isBooked && !isPast;

    return {
      time: def.label,
      period: def.period,
      scheduledAt: slotDate.toISOString(),
      available,
      reason: isBooked ? "Booked" : isPast ? "Past" : "Available",
    };
  });

  const availableSlots = slots.filter((s) => s.available);

  return {
    doctorId,
    date: dateString,
    isAvailable: true,
    totalSlots: slots.length,
    availableCount: availableSlots.length,
    slots,
  };
};
