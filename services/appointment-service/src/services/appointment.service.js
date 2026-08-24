import Appointment from "../models/appointment.model.js";
import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";

const ensureObjectId = (value, label) => {
  if (!value || !value.match(/^[0-9a-fA-F]{24}$/)) {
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
  const query = {
    doctorId,
    scheduledAt: new Date(scheduledAt),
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

  if (actor.role === ROLES.PATIENT && String(actor.id) !== String(data.patientId)) {
    throw new ApiError(403, "Patients can only book appointments for themselves");
  }

  const appointmentDate = new Date(data.scheduledAt);
  if (Number.isNaN(appointmentDate.getTime())) {
    throw new ApiError(400, "Appointment date is invalid");
  }

  const conflict = await hasSchedulingConflict(data.doctorId, appointmentDate);
  if (conflict) {
    throw new ApiError(409, "This doctor is already booked at the selected time");
  }

  const appointment = await Appointment.create({
    ...data,
    createdBy: actor.id,
    scheduledAt: appointmentDate,
  });

  return appointment;
};

export const getAppointmentsService = async (query, actor) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;
  const filters = normalizeQuery(query);

  if (actor.role === ROLES.PATIENT) {
    filters.patientId = actor.id;
  }

  if (actor.role === ROLES.DOCTOR) {
    filters.doctorId = actor.id;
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

  if (
    actor.role === ROLES.PATIENT && String(appointment.patientId) !== String(actor.id)
  ) {
    throw new ApiError(403, "You can only view your own appointments");
  }

  if (
    actor.role === ROLES.DOCTOR && String(appointment.doctorId) !== String(actor.id)
  ) {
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

  if ([ROLES.PATIENT, ROLES.DOCTOR].includes(actor.role)) {
    if (
      actor.role === ROLES.PATIENT && String(appointment.patientId) !== String(actor.id)
    ) {
      throw new ApiError(403, "You can only update your own appointments");
    }

    if (
      actor.role === ROLES.DOCTOR && String(appointment.doctorId) !== String(actor.id)
    ) {
      throw new ApiError(403, "You can only update your own appointments");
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

  if (![ROLES.ADMIN, ROLES.RECEPTIONIST].includes(actor.role)) {
    if (
      actor.role === ROLES.PATIENT && String(appointment.patientId) !== String(actor.id)
    ) {
      throw new ApiError(403, "You can only cancel your own appointments");
    }

    if (
      actor.role === ROLES.DOCTOR && String(appointment.doctorId) !== String(actor.id)
    ) {
      throw new ApiError(403, "You can only cancel your own appointments");
    }
  }

  await appointment.deleteOne();
  return appointment;
};

/* ---------------- Get Doctor Availability Slots ---------------- */

export const getDoctorAvailabilityService = async (doctorId, queryDate, actor) => {
  ensureObjectId(doctorId, "doctor ID");

  // Determine target date (default to today or parsed query date)
  let targetDate = new Date();
  if (queryDate) {
    const parsed = new Date(queryDate);
    if (!Number.isNaN(parsed.getTime())) {
      targetDate = parsed;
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

  // Fetch all SCHEDULED appointments for this doctor on target date
  const existingAppointments = await Appointment.find({
    doctorId,
    scheduledAt: { $gte: startOfDay, $lte: endOfDay },
    status: "SCHEDULED",
  }).lean();

  const bookedTimestamps = existingAppointments.map((a) => new Date(a.scheduledAt).getTime());

  // Consultation time slot definitions (09:00 AM to 05:00 PM)
  const slotDefinitions = [
    { hour: 9, minute: 0, label: "09:00 AM" },
    { hour: 9, minute: 30, label: "09:30 AM" },
    { hour: 10, minute: 0, label: "10:00 AM" },
    { hour: 10, minute: 30, label: "10:30 AM" },
    { hour: 11, minute: 0, label: "11:00 AM" },
    { hour: 11, minute: 30, label: "11:30 AM" },
    { hour: 14, minute: 0, label: "02:00 PM" },
    { hour: 14, minute: 30, label: "02:30 PM" },
    { hour: 15, minute: 0, label: "03:00 PM" },
    { hour: 15, minute: 30, label: "03:30 PM" },
    { hour: 16, minute: 0, label: "04:00 PM" },
    { hour: 16, minute: 30, label: "04:30 PM" },
  ];

  const nowTime = Date.now();

  const slots = slotDefinitions.map((def) => {
    const slotDate = new Date(targetDate);
    slotDate.setHours(def.hour, def.minute, 0, 0);
    const slotTime = slotDate.getTime();

    // Check if conflicting with any existing scheduled appointment within 25 minutes
    const isBooked = bookedTimestamps.some((booked) => Math.abs(booked - slotTime) < 25 * 60 * 1000);
    const isPast = slotTime < nowTime;
    const available = !isBooked && !isPast;

    return {
      time: def.label,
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
