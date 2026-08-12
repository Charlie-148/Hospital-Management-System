import Patient from "../models/patient.model.js";
import ApiError from "../utils/ApiError.js";

/* ---------------- Create Patient ---------------- */

export const createPatientService = async (data) => {
  const existingPatient = await Patient.findOne({
    userId: data.userId,
  });

  if (existingPatient) {
    throw new ApiError(
      409,
      "Patient profile already exists"
    );
  }

  const patient = await Patient.create(data);

  return patient;
};

/* ---------------- Get Patient By ID ---------------- */

export const getPatientByIdService = async (patientId) => {
  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return patient;
};

/* ---------------- Get Patient By User ID ---------------- */

export const getPatientByUserIdService = async (userId) => {
  const patient = await Patient.findOne({
    userId,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return patient;
};

/* ---------------- Update Patient ---------------- */

export const updatePatientService = async (
  patientId,
  updateData
) => {
  const patient = await Patient.findByIdAndUpdate(
    patientId,
    updateData,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return patient;
};

/* ---------------- Delete Patient ---------------- */

export const deletePatientService = async (patientId) => {
  const patient = await Patient.findByIdAndDelete(
    patientId
  );

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return patient;
};