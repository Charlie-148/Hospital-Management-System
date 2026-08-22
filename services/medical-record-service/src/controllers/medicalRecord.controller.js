import mongoose from "mongoose";
import {
  createMedicalRecord as createMedicalRecordService,
  getMedicalRecords as getMedicalRecordsService,
  getMedicalRecordById,
  getMedicalRecordsByField,
  updateMedicalRecord as updateMedicalRecordService,
  deleteMedicalRecord as deleteMedicalRecordService,
} from "../services/medicalRecord.service.js";

export const createMedicalRecord = async (req, res, next) => {
  try {
    const createdBy = String(req.user.id || req.user._id || req.user.sub || "");
    const record = await createMedicalRecordService({ ...req.body, createdBy });
    return res.status(201).json({ success: true, statusCode: 201, message: "Medical record created successfully", data: record });
  } catch (error) {
    return next(error);
  }
};

export const getMedicalRecords = async (req, res, next) => {
  try {
    const data = await getMedicalRecordsService(req.validatedQuery);
    return res.status(200).json({ success: true, statusCode: 200, message: "Medical records retrieved successfully", data });
  } catch (error) {
    return next(error);
  }
};

export const getMedicalRecordByIdController = async (req, res, next) => {
  try {
    const record = await getMedicalRecordById(req.params.id);
    if (!record) return res.status(404).json({ success: false, statusCode: 404, message: "Medical record not found", data: null });
    return res.status(200).json({ success: true, statusCode: 200, message: "Medical record retrieved successfully", data: record });
  } catch (error) {
    return next(error);
  }
};

const getRecordsByField = (field, label) => async (req, res, next) => {
  try {
    const records = await getMedicalRecordsByField(field, req.params[field]);
    return res.status(200).json({ success: true, statusCode: 200, message: `Medical records for ${label} retrieved successfully`, data: records });
  } catch (error) {
    return next(error);
  }
};

export const getPatientMedicalRecords = getRecordsByField("patientId", "patient");
export const getDoctorMedicalRecords = getRecordsByField("doctorId", "doctor");

export const updateMedicalRecord = async (req, res, next) => {
  try {
    const record = await updateMedicalRecordService(req.params.id, req.body);
    if (!record) return res.status(404).json({ success: false, statusCode: 404, message: "Medical record not found", data: null });
    return res.status(200).json({ success: true, statusCode: 200, message: "Medical record updated successfully", data: record });
  } catch (error) {
    return next(error);
  }
};

export const deleteMedicalRecord = async (req, res, next) => {
  try {
    const record = await deleteMedicalRecordService(req.params.id);
    if (!record) return res.status(404).json({ success: false, statusCode: 404, message: "Medical record not found", data: null });
    return res.status(200).json({ success: true, statusCode: 200, message: "Medical record deleted successfully", data: record });
  } catch (error) {
    return next(error);
  }
};

export const errorHandler = (error, req, res, next) => {
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, statusCode: 400, message: "Invalid medical record ID", data: null });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ success: false, statusCode: 400, message: Object.values(error.errors)[0].message, data: null });
  }

  console.error(error);
  return res.status(500).json({ success: false, statusCode: 500, message: "Internal server error", data: null });
};