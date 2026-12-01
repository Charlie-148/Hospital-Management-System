import mongoose from "mongoose";
import MedicalRecord from "../models/medicalRecord.model.js";
import {
  createMedicalRecord as createMedicalRecordService,
  getMedicalRecords as getMedicalRecordsService,
  getMedicalRecordById,
  getMedicalRecordsByField,
  updateMedicalRecord as updateMedicalRecordService,
  deleteMedicalRecord as deleteMedicalRecordService,
} from "../services/medicalRecord.service.js";
import { getDoctorProfileId, getPatientProfileId } from "../utils/profileHelper.js";

export const createMedicalRecord = async (req, res, next) => {
  try {
    const actor = req.user;
    const createdBy = String(actor.id || actor._id || actor.sub || "");
    let doctorId = req.body.doctorId;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      doctorId = docProfileId || req.body.doctorId || actor.id;
    }

    const record = await createMedicalRecordService({
      ...req.body,
      doctorId,
      createdBy,
    });
    return res.status(201).json({
      success: true,
      statusCode: 201,
      message: "Medical record created successfully",
      data: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMedicalRecords = async (req, res, next) => {
  try {
    const actor = req.user;
    const filters = { ...req.validatedQuery };

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));
      filters.doctorId = { $in: doctorIds };
    } else if (actor.role === "PATIENT") {
      const patProfileId = await getPatientProfileId(actor.id);
      const patientIds = [String(actor.id)];
      if (patProfileId) patientIds.push(String(patProfileId));
      filters.patientId = { $in: patientIds };
    }

    const data = await getMedicalRecordsService(filters);
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical records retrieved successfully",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMedicalRecordByIdController = async (req, res, next) => {
  try {
    const record = await getMedicalRecordById(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "Medical record not found",
        data: null,
      });
    }

    const actor = req.user;
    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      const isTreatingDoctor =
        doctorIds.includes(String(record.doctorId)) ||
        String(record.createdBy) === String(actor.id);

      if (!isTreatingDoctor) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message:
            "Access denied. You can only view medical records of patients you have treated.",
          data: null,
        });
      }
    } else if (actor.role === "PATIENT") {
      const patProfileId = await getPatientProfileId(actor.id);
      const patientIds = [String(actor.id)];
      if (patProfileId) patientIds.push(String(patProfileId));

      if (!patientIds.includes(String(record.patientId))) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message: "Access denied. You can only view your own medical records.",
          data: null,
        });
      }
    }

    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical record retrieved successfully",
      data: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPatientMedicalRecords = async (req, res, next) => {
  try {
    const actor = req.user;
    const { patientId } = req.params;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      const records = await MedicalRecord.find({
        patientId,
        doctorId: { $in: doctorIds },
      })
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        statusCode: 200,
        message: "Medical records for patient retrieved successfully",
        data: records,
      });
    }

    if (actor.role === "PATIENT") {
      const patProfileId = await getPatientProfileId(actor.id);
      const patientIds = [String(actor.id)];
      if (patProfileId) patientIds.push(String(patProfileId));

      if (!patientIds.includes(String(patientId))) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message: "Access denied",
          data: null,
        });
      }
    }

    const records = await getMedicalRecordsByField("patientId", patientId);
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical records for patient retrieved successfully",
      data: records,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDoctorMedicalRecords = async (req, res, next) => {
  try {
    const actor = req.user;
    const { doctorId } = req.params;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (!doctorIds.includes(String(doctorId))) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message:
            "Access denied. You cannot view medical records treated by other doctors.",
          data: null,
        });
      }
    }

    const records = await getMedicalRecordsByField("doctorId", doctorId);
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical records for doctor retrieved successfully",
      data: records,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateMedicalRecord = async (req, res, next) => {
  try {
    const actor = req.user;

    if (actor.role === "DOCTOR") {
      const existing = await getMedicalRecordById(req.params.id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          statusCode: 404,
          message: "Medical record not found",
          data: null,
        });
      }

      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (
        !doctorIds.includes(String(existing.doctorId)) &&
        String(existing.createdBy) !== String(actor.id)
      ) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message:
            "Access denied. You can only update medical records for patients you have treated.",
          data: null,
        });
      }
    }

    const record = await updateMedicalRecordService(req.params.id, req.body);
    if (!record) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "Medical record not found",
        data: null,
      });
    }
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical record updated successfully",
      data: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteMedicalRecord = async (req, res, next) => {
  try {
    const actor = req.user;

    if (actor.role === "DOCTOR") {
      const existing = await getMedicalRecordById(req.params.id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          statusCode: 404,
          message: "Medical record not found",
          data: null,
        });
      }

      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (
        !doctorIds.includes(String(existing.doctorId)) &&
        String(existing.createdBy) !== String(actor.id)
      ) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message:
            "Access denied. You can only delete medical records for patients you have treated.",
          data: null,
        });
      }
    }

    const record = await deleteMedicalRecordService(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "Medical record not found",
        data: null,
      });
    }
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Medical record deleted successfully",
      data: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const errorHandler = (error, req, res, next) => {
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: "Invalid medical record ID",
      data: null,
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: Object.values(error.errors)[0].message,
      data: null,
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    statusCode: 500,
    message: "Internal server error",
    data: null,
  });
};
