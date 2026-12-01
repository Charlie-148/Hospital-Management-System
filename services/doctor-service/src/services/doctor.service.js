import mongoose from "mongoose";
import Doctor from "../models/doctor.model.js";
import ApiError from "../utils/ApiError.js";
import { ROLES, STAFF_ROLES } from "../constants/roles.js";

const CREATE_FIELDS = [
  "userId",
  "firstName",
  "lastName",
  "specialization",
  "qualification",
  "licenseNumber",
  "phone",
  "email",
  "experience",
  "department",
  "available",
  "address",
];

const UPDATE_FIELDS_BY_ROLE = {
  [ROLES.ADMIN]: [
    "firstName",
    "lastName",
    "specialization",
    "qualification",
    "licenseNumber",
    "phone",
    "email",
    "experience",
    "department",
    "available",
    "address",
  ],
  [ROLES.DOCTOR]: [
    "firstName",
    "lastName",
    "specialization",
    "qualification",
    "phone",
    "email",
    "experience",
    "department",
    "available",
    "address",
  ],
};

const RECEPTIONIST_SUMMARY_FIELDS =
  "userId firstName lastName specialization qualification phone email experience department available address createdAt updatedAt";

const ensureObjectId = (value, label) => {
  if (!mongoose.isValidObjectId(value)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
};

const ensureRoleAccess = (actor) => {
  if (!actor || !actor.role) {
    throw new ApiError(401, "Authentication required");
  }
};

const isPlainObject = (value) => {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
};

const deepMerge = (target, source) => {
  const output = { ...target };

  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(value) && isPlainObject(output[key])) {
      output[key] = deepMerge(output[key], value);
      continue;
    }

    output[key] = value;
  }

  return output;
};

const assertAllowedFields = (payload, allowedFields) => {
  const forbiddenFields = Object.keys(payload).filter(
    (field) => !allowedFields.includes(field)
  );

  if (forbiddenFields.length > 0) {
    throw new ApiError(403, `Field not allowed for this role: ${forbiddenFields[0]}`);
  }
};

const sanitizeForReceptionist = (doctor) => {
  const { licenseNumber, ...safeDoctor } = doctor;
  return safeDoctor;
};

const formatDoctorForViewer = (doctor, actor) => {
  const doctorObject = doctor?.toObject ? doctor.toObject() : doctor;

  if (!doctorObject) {
    return doctorObject;
  }

  if (actor.role === ROLES.ADMIN) {
    return doctorObject;
  }

  if (actor.role === ROLES.RECEPTIONIST || actor.role === ROLES.PATIENT) {
    return sanitizeForReceptionist(doctorObject);
  }

  if (actor.role === ROLES.DOCTOR) {
    if (String(actor.id) === String(doctorObject.userId)) {
      return doctorObject;
    }

    return sanitizeForReceptionist(doctorObject);
  }

  throw new ApiError(403, "Access denied. Insufficient permissions.");
};

const getUpdateFieldsForRole = (role) => {
  return UPDATE_FIELDS_BY_ROLE[role] || [];
};

const buildDoctorFilters = (query) => {
  const filters = {};

  if (query.specialization) {
    filters.specialization = { $regex: query.specialization, $options: "i" };
  }

  if (query.department) {
    filters.department = { $regex: query.department, $options: "i" };
  }

  if (typeof query.available === "boolean") {
    filters.available = query.available;
  }

  if (query.search && query.search.trim()) {
    const rawSearch = query.search.trim();
    // Strip common doctor title prefixes: "Dr.", "Dr ", "Doctor "
    const cleanedSearch = rawSearch.replace(/^(dr\.?|doctor)\s+/i, "").trim();
    const escapeRegex = (str) => str.replace(/[-\[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
    const escapedRaw = escapeRegex(rawSearch);
    const escapedClean = escapeRegex(cleanedSearch);

    const terms = cleanedSearch.split(/\s+/).filter(Boolean).map(escapeRegex);

    const orConditions = [
      { firstName: { $regex: escapedClean || escapedRaw, $options: "i" } },
      { lastName: { $regex: escapedClean || escapedRaw, $options: "i" } },
      { specialization: { $regex: escapedRaw, $options: "i" } },
      { department: { $regex: escapedRaw, $options: "i" } },
      { email: { $regex: escapedRaw, $options: "i" } },
      // Full name concatenated without title: "Ethan Hawthorne"
      {
        $expr: {
          $regexMatch: {
            input: { $concat: ["$firstName", " ", "$lastName"] },
            regex: escapedClean || escapedRaw,
            options: "i",
          },
        },
      },
      // Full name with "Dr. ": "Dr. Ethan Hawthorne"
      {
        $expr: {
          $regexMatch: {
            input: { $concat: ["Dr. ", "$firstName", " ", "$lastName"] },
            regex: escapedRaw,
            options: "i",
          },
        },
      },
      // Full name with "Dr ": "Dr Ethan Hawthorne"
      {
        $expr: {
          $regexMatch: {
            input: { $concat: ["Dr ", "$firstName", " ", "$lastName"] },
            regex: escapedRaw,
            options: "i",
          },
        },
      },
    ];

    // If multiple words were entered (e.g. "Ethan Hawthorne"), match doctors where all words appear
    if (terms.length > 1) {
      orConditions.push({
        $and: terms.map((t) => ({
          $or: [
            { firstName: { $regex: t, $options: "i" } },
            { lastName: { $regex: t, $options: "i" } },
            { specialization: { $regex: t, $options: "i" } },
            { department: { $regex: t, $options: "i" } },
          ],
        })),
      });
    }

    filters.$or = orConditions;
  }

  return filters;
};

/* ---------------- Create Doctor ---------------- */

export const createDoctorService = async (data, actor) => {
  ensureRoleAccess(actor);

  if (actor.role !== ROLES.ADMIN) {
    throw new ApiError(403, "Only admins can create doctor profiles");
  }

  ensureObjectId(data.userId, "user ID");
  assertAllowedFields(data, CREATE_FIELDS);

  const existingDoctorByUser = await Doctor.findOne({
    userId: data.userId,
  }).lean();

  if (existingDoctorByUser) {
    throw new ApiError(409, "Doctor profile already exists for this user");
  }

  const existingDoctorByLicense = await Doctor.findOne({
    licenseNumber: data.licenseNumber,
  }).lean();

  if (existingDoctorByLicense) {
    throw new ApiError(409, "licenseNumber already exists");
  }

  const doctor = await Doctor.create(data);

  return formatDoctorForViewer(doctor, actor);
};

/* ---------------- Get Doctor By ID ---------------- */

export const getDoctorByIdService = async (doctorId, actor) => {
  ensureRoleAccess(actor);
  ensureObjectId(doctorId, "doctor ID");

  if (![ROLES.ADMIN, ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.PATIENT].includes(actor.role)) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  return formatDoctorForViewer(doctor, actor);
};

/* ---------------- Get Doctor By User ID ---------------- */

export const getDoctorByUserIdService = async (userId, actor) => {
  ensureRoleAccess(actor);
  ensureObjectId(userId, "user ID");

  if (actor.role === ROLES.PATIENT) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  if (actor.role === ROLES.DOCTOR && String(actor.id) !== String(userId)) {
    throw new ApiError(403, "You can only access your own doctor profile");
  }

  if (![ROLES.ADMIN, ROLES.DOCTOR, ROLES.RECEPTIONIST].includes(actor.role)) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  const doctor = await Doctor.findOne({
    userId,
  });

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  return formatDoctorForViewer(doctor, actor);
};

/* ---------------- Get Doctors ---------------- */

export const getDoctorsService = async (query, actor) => {
  ensureRoleAccess(actor);

  if (![ROLES.ADMIN, ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.PATIENT].includes(actor.role)) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const skip = (page - 1) * limit;
  const filters = buildDoctorFilters(query);

  const projection =
    actor.role === ROLES.RECEPTIONIST || actor.role === ROLES.PATIENT
      ? RECEPTIONIST_SUMMARY_FIELDS
      : undefined;

  const [doctors, total] = await Promise.all([
    Doctor.find(filters)
      .select(projection)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Doctor.countDocuments(filters),
  ]);

  return {
    doctors: doctors.map((doctor) => formatDoctorForViewer(doctor, actor)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

/* ---------------- Update Doctor ---------------- */

export const updateDoctorService = async (doctorId, updateData, actor) => {
  ensureRoleAccess(actor);
  ensureObjectId(doctorId, "doctor ID");

  if (![ROLES.ADMIN, ROLES.DOCTOR].includes(actor.role)) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  if (actor.role === ROLES.DOCTOR && String(actor.id) !== String(doctor.userId)) {
    throw new ApiError(403, "You can only update your own doctor profile");
  }

  const allowedFields = getUpdateFieldsForRole(actor.role);

  if (allowedFields.length === 0) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  assertAllowedFields(updateData, allowedFields);

  const mergedDoctor = deepMerge(doctor.toObject(), updateData);

  doctor.set(mergedDoctor);
  await doctor.save();

  return formatDoctorForViewer(doctor, actor);
};

/* ---------------- Delete Doctor ---------------- */

export const deleteDoctorService = async (doctorId, actor) => {
  ensureRoleAccess(actor);

  if (actor.role !== ROLES.ADMIN) {
    throw new ApiError(403, "Only admins can delete doctor profiles");
  }

  ensureObjectId(doctorId, "doctor ID");

  const doctor = await Doctor.findByIdAndDelete(doctorId);

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  return formatDoctorForViewer(doctor, actor);
};