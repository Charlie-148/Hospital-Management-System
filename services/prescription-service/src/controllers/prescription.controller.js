import mongoose from "mongoose";
import Prescription from "../models/prescription.model.js";

const response = (res, statusCode, message, data) =>
  res.status(statusCode).json({ success: statusCode < 400, statusCode, message, data });

const notFound = (res) => response(res, 404, "Prescription not found", null);

export const createPrescription = async (req, res, next) => {
  try {
    const createdBy = req.user.id || req.user._id || req.user.sub;
    const prescription = await Prescription.create({ ...req.body, createdBy });
    return response(res, 201, "Prescription created successfully", prescription);
  } catch (error) {
    return next(error);
  }
};

export const getPrescriptions = async (req, res, next) => {
  try {
    const { page, limit, ...filters } = req.query;
    const [prescriptions, total] = await Promise.all([
      Prescription.find(filters).sort({ prescribedAt: -1 }).skip((page - 1) * limit).limit(limit),
      Prescription.countDocuments(filters),
    ]);

    return response(res, 200, "Prescriptions retrieved successfully", {
      prescriptions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

export const getPrescriptionById = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    return prescription ? response(res, 200, "Prescription retrieved successfully", prescription) : notFound(res);
  } catch (error) {
    return next(error);
  }
};

const getByField = (field) => async (req, res, next) => {
  try {
    const prescriptions = await Prescription.find({ [field]: req.params[field] }).sort({ prescribedAt: -1 });
    return response(res, 200, "Prescriptions retrieved successfully", prescriptions);
  } catch (error) {
    return next(error);
  }
};

export const getPatientPrescriptions = getByField("patientId");
export const getDoctorPrescriptions = getByField("doctorId");

export const updatePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    return prescription ? response(res, 200, "Prescription updated successfully", prescription) : notFound(res);
  } catch (error) {
    return next(error);
  }
};

export const deletePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findByIdAndDelete(req.params.id);
    return prescription ? response(res, 200, "Prescription deleted successfully", prescription) : notFound(res);
  } catch (error) {
    return next(error);
  }
};

export const handleError = (error, req, res, next) => {
  if (error instanceof mongoose.Error.CastError) {
    return response(res, 400, "Invalid prescription ID", null);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return response(res, 400, Object.values(error.errors)[0].message, null);
  }

  console.error(error);
  return response(res, 500, "Internal server error", null);
};