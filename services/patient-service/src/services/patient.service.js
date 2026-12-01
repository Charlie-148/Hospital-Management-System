import mongoose from "mongoose";
import Patient from "../models/patient.model.js";
import ApiError from "../utils/ApiError.js";
import {
  ROLES,
  STAFF_ROLES,
  MANAGEMENT_ROLES,
} from "../constants/roles.js";

const CREATE_FIELDS = [
  "userId",
  "firstName",
  "lastName",
  "dateOfBirth",
  "gender",
  "bloodGroup",
  "phone",
  "address",
  "emergencyContact",
  "medicalHistory",
  "allergies",
  "currentMedications",
  "insurance",
  "profileStatus",
  "isActive",
  "notes",
  "lastReviewedAt",
];

const UPDATE_FIELDS_BY_ROLE = {
  [ROLES.ADMIN]: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "bloodGroup",
    "phone",
    "address",
    "emergencyContact",
    "medicalHistory",
    "allergies",
    "currentMedications",
    "insurance",
    "profileStatus",
    "isActive",
    "notes",
    "lastReviewedAt",
  ],
  [ROLES.DOCTOR]: [
    "medicalHistory",
    "allergies",
    "currentMedications",
    "notes",
    "lastReviewedAt",
  ],
  [ROLES.RECEPTIONIST]: [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "bloodGroup",
    "phone",
    "address",
    "emergencyContact",
    "insurance",
    "profileStatus",
    "isActive",
    "notes",
    "lastReviewedAt",
  ],
  [ROLES.PATIENT]: [
    "firstName",
    "lastName",
    "phone",
    "address",
    "emergencyContact",
    "allergies",
    "currentMedications",
    "notes",
  ],
};

const RECEPTIONIST_SUMMARY_FIELDS =
  "firstName lastName dateOfBirth gender bloodGroup phone address emergencyContact insurance profileStatus isActive createdAt updatedAt userId";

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
    throw new ApiError(
      403,
      `Field not allowed for this role: ${forbiddenFields[0]}`
    );
  }
};

const sanitizeForStaffSummary = (patient) => {
  const {
    medicalHistory,
    allergies,
    currentMedications,
    ...safePatient
  } = patient;

  return safePatient;
};

const formatPatientForViewer = (patient, actor) => {
  const patientObject = patient?.toObject ? patient.toObject() : patient;

  if (!patientObject) {
    return patientObject;
  }

  if (
    actor.role === ROLES.ADMIN ||
    actor.role === ROLES.DOCTOR ||
    (actor.role === ROLES.PATIENT &&
      String(actor.id) === String(patientObject.userId))
  ) {
    return patientObject;
  }

  if (actor.role === ROLES.RECEPTIONIST) {
    return sanitizeForStaffSummary(patientObject);
  }

  throw new ApiError(403, "Access denied");
};

const getUpdateFieldsForRole = (role) => {
  return UPDATE_FIELDS_BY_ROLE[role] || [];
};

/* ---------------- Doctor Treated Patients Scoping ---------------- */

const getDoctorProfileAndTreatedPatientIds = async (doctorUserId) => {
  try {
    const client = mongoose.connection.client;
    if (!client) return [];

    const doctorDb = client.db("doctor-db");
    const doctorDoc = await doctorDb.collection("doctors").findOne({
      $or: [
        { userId: doctorUserId },
        { userId: mongoose.isValidObjectId(doctorUserId) ? new mongoose.Types.ObjectId(doctorUserId) : null },
        { _id: mongoose.isValidObjectId(doctorUserId) ? new mongoose.Types.ObjectId(doctorUserId) : null },
      ].filter(Boolean),
    });

    const doctorIds = [doctorUserId];
    if (doctorDoc?._id) {
      doctorIds.push(doctorDoc._id);
      doctorIds.push(String(doctorDoc._id));
    }
    if (doctorDoc?.userId) {
      doctorIds.push(doctorDoc.userId);
      doctorIds.push(String(doctorDoc.userId));
    }

    const patientIdStrings = new Set();

    // 1. Appointments treated or scheduled with this doctor
    const appointments = await client
      .db("appointment-db")
      .collection("appointments")
      .find({
        $or: [
          { doctorId: { $in: doctorIds } },
          { createdBy: { $in: doctorIds } },
        ],
      })
      .project({ patientId: 1 })
      .toArray();

    appointments.forEach((a) => {
      if (a.patientId) patientIdStrings.add(String(a.patientId));
    });

    // 2. Medical records treated by this doctor
    const records = await client
      .db("medical-record-db")
      .collection("medicalrecords")
      .find({
        $or: [
          { doctorId: { $in: doctorIds } },
          { createdBy: { $in: doctorIds } },
        ],
      })
      .project({ patientId: 1 })
      .toArray();

    records.forEach((r) => {
      if (r.patientId) patientIdStrings.add(String(r.patientId));
    });

    // 3. Prescriptions prescribed by this doctor
    const prescriptions = await client
      .db("prescription-db")
      .collection("prescriptions")
      .find({
        $or: [
          { doctorId: { $in: doctorIds } },
          { createdBy: { $in: doctorIds } },
        ],
      })
      .project({ patientId: 1 })
      .toArray();

    prescriptions.forEach((p) => {
      if (p.patientId) patientIdStrings.add(String(p.patientId));
    });

    return Array.from(patientIdStrings);
  } catch (err) {
    console.warn("[Patient Service] Error resolving treated patients for doctor:", err.message);
    return [];
  }
};

/* ---------------- Create Patient ---------------- */

export const createPatientService = async (data, actor) => {
  ensureRoleAccess(actor);

  if (!MANAGEMENT_ROLES.includes(actor.role)) {
    throw new ApiError(
      403,
      "Access denied. Only admins and receptionists can create patient profiles."
    );
  }

  ensureObjectId(data.userId, "user ID");
  assertAllowedFields(data, CREATE_FIELDS);

  const existingPatient = await Patient.findOne({
    userId: data.userId,
  }).lean();

  if (existingPatient) {
    throw new ApiError(409, "Patient profile already exists");
  }

  const patient = await Patient.create(data);

  return formatPatientForViewer(patient, actor);
};

/* ---------------- Get Patient By ID ---------------- */

export const getPatientByIdService = async (patientId, actor) => {
  ensureRoleAccess(actor);
  ensureObjectId(patientId, "patient ID");

  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  if (
    actor.role === ROLES.PATIENT &&
    String(actor.id) !== String(patient.userId)
  ) {
    throw new ApiError(403, "You can only access your own patient profile");
  }

  if (actor.role === ROLES.DOCTOR) {
    const treatedPatientIds = await getDoctorProfileAndTreatedPatientIds(actor.id);
    if (!treatedPatientIds.includes(String(patientId))) {
      throw new ApiError(
        403,
        "Access denied. You can only view details of patients you have treated."
      );
    }
  }

  return formatPatientForViewer(patient, actor);
};

/* ---------------- Get Patient By User ID ---------------- */

export const getPatientByUserIdService = async (userId, actor) => {
  ensureRoleAccess(actor);
  ensureObjectId(userId, "user ID");

  if (actor.role === ROLES.PATIENT && String(actor.id) !== String(userId)) {
    throw new ApiError(403, "You can only access your own patient profile");
  }

  const patient = await Patient.findOne({
    userId,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  if (actor.role === ROLES.DOCTOR) {
    const treatedPatientIds = await getDoctorProfileAndTreatedPatientIds(actor.id);
    if (!treatedPatientIds.includes(String(patient._id))) {
      throw new ApiError(
        403,
        "Access denied. You can only view details of patients you have treated."
      );
    }
  }

  return formatPatientForViewer(patient, actor);
};

/* ---------------- Get Patients ---------------- */

export const getPatientsService = async (query, actor) => {
  ensureRoleAccess(actor);

  if (!STAFF_ROLES.includes(actor.role)) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const skip = (page - 1) * limit;

  const projection =
    actor.role === ROLES.RECEPTIONIST ? RECEPTIONIST_SUMMARY_FIELDS : undefined;

  const filters = {};

  if (actor.role === ROLES.DOCTOR) {
    const treatedPatientIds = await getDoctorProfileAndTreatedPatientIds(actor.id);
    const validObjectIds = treatedPatientIds
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (!validObjectIds.length) {
      return {
        patients: [],
        pagination: {
          page,
          limit,
          total: 0,
          pages: 1,
        },
      };
    }
    filters._id = { $in: validObjectIds };
  }

  const [patients, total] = await Promise.all([
    Patient.find(filters)
      .select(projection)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Patient.countDocuments(filters),
  ]);

  return {
    patients: patients.map((patient) =>
      actor.role === ROLES.RECEPTIONIST
        ? sanitizeForStaffSummary(patient)
        : patient
    ),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/* ---------------- Update Patient ---------------- */

export const updatePatientService = async (
  patientId,
  updateData,
  actor
) => {
  ensureRoleAccess(actor);
  ensureObjectId(patientId, "patient ID");

  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  if (
    actor.role === ROLES.PATIENT &&
    String(actor.id) !== String(patient.userId)
  ) {
    throw new ApiError(403, "You can only update your own patient profile");
  }

  if (actor.role === ROLES.DOCTOR) {
    const treatedPatientIds = await getDoctorProfileAndTreatedPatientIds(actor.id);
    if (!treatedPatientIds.includes(String(patientId))) {
      throw new ApiError(
        403,
        "Access denied. You can only update details of patients you have treated."
      );
    }
  }

  const allowedFields = getUpdateFieldsForRole(actor.role);

  if (allowedFields.length === 0) {
    throw new ApiError(403, "Access denied. Insufficient permissions.");
  }

  assertAllowedFields(updateData, allowedFields);

  const mergedPatient = deepMerge(patient.toObject(), updateData);

  patient.set(mergedPatient);
  await patient.save();

  return formatPatientForViewer(patient, actor);
};

/* ---------------- Delete Patient ---------------- */

export const deletePatientService = async (patientId, actor) => {
  ensureRoleAccess(actor);

  if (actor.role !== ROLES.ADMIN) {
    throw new ApiError(403, "Only admins can delete patient profiles");
  }

  ensureObjectId(patientId, "patient ID");

  const patient = await Patient.findByIdAndDelete(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return formatPatientForViewer(patient, actor);
};