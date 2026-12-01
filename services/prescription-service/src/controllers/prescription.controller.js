import mongoose from "mongoose";
import Prescription from "../models/prescription.model.js";
import { getDoctorProfileId, getPatientProfileId } from "../utils/profileHelper.js";

const response = (res, statusCode, message, data) =>
  res.status(statusCode).json({ success: statusCode < 400, statusCode, message, data });

const notFound = (res) => response(res, 404, "Prescription not found", null);

export const createPrescription = async (req, res, next) => {
  try {
    const actor = req.user;
    const createdBy = actor.id || actor._id || actor.sub;
    let doctorId = req.body.doctorId;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      doctorId = docProfileId || req.body.doctorId || actor.id;
    }

    const prescription = await Prescription.create({
      ...req.body,
      doctorId,
      createdBy,
    });
    return response(res, 201, "Prescription created successfully", prescription);
  } catch (error) {
    return next(error);
  }
};

export const getPrescriptions = async (req, res, next) => {
  try {
    const actor = req.user;
    const { page, limit, ...filters } = req.query;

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

    const pageNum = Number(page || 1);
    const limitNum = Number(limit || 10);

    const [prescriptions, total] = await Promise.all([
      Prescription.find(filters)
        .sort({ prescribedAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Prescription.countDocuments(filters),
    ]);

    return response(res, 200, "Prescriptions retrieved successfully", {
      prescriptions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getPrescriptionById = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) return notFound(res);

    const actor = req.user;
    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      const isAuthorizedDoctor =
        doctorIds.includes(String(prescription.doctorId)) ||
        String(prescription.createdBy) === String(actor.id);

      if (!isAuthorizedDoctor) {
        return response(
          res,
          403,
          "Access denied. You can only view prescriptions for patients you have treated.",
          null
        );
      }
    } else if (actor.role === "PATIENT") {
      const patProfileId = await getPatientProfileId(actor.id);
      const patientIds = [String(actor.id)];
      if (patProfileId) patientIds.push(String(patProfileId));

      if (!patientIds.includes(String(prescription.patientId))) {
        return response(
          res,
          403,
          "Access denied. You can only view your own prescriptions.",
          null
        );
      }
    }

    return response(res, 200, "Prescription retrieved successfully", prescription);
  } catch (error) {
    return next(error);
  }
};

export const getPatientPrescriptions = async (req, res, next) => {
  try {
    const actor = req.user;
    const { patientId } = req.params;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      const prescriptions = await Prescription.find({
        patientId,
        doctorId: { $in: doctorIds },
      }).sort({ prescribedAt: -1 });

      return response(
        res,
        200,
        "Prescriptions retrieved successfully",
        prescriptions
      );
    }

    if (actor.role === "PATIENT") {
      const patProfileId = await getPatientProfileId(actor.id);
      const patientIds = [String(actor.id)];
      if (patProfileId) patientIds.push(String(patProfileId));

      if (!patientIds.includes(String(patientId))) {
        return response(res, 403, "Access denied", null);
      }
    }

    const prescriptions = await Prescription.find({ patientId }).sort({
      prescribedAt: -1,
    });
    return response(
      res,
      200,
      "Prescriptions retrieved successfully",
      prescriptions
    );
  } catch (error) {
    return next(error);
  }
};

export const getDoctorPrescriptions = async (req, res, next) => {
  try {
    const actor = req.user;
    const { doctorId } = req.params;

    if (actor.role === "DOCTOR") {
      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (!doctorIds.includes(String(doctorId))) {
        return response(
          res,
          403,
          "Access denied. You cannot view prescriptions prescribed by other doctors.",
          null
        );
      }
    }

    const prescriptions = await Prescription.find({ doctorId }).sort({
      prescribedAt: -1,
    });
    return response(
      res,
      200,
      "Prescriptions retrieved successfully",
      prescriptions
    );
  } catch (error) {
    return next(error);
  }
};

export const updatePrescription = async (req, res, next) => {
  try {
    const actor = req.user;

    if (actor.role === "DOCTOR") {
      const existing = await Prescription.findById(req.params.id);
      if (!existing) return notFound(res);

      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (
        !doctorIds.includes(String(existing.doctorId)) &&
        String(existing.createdBy) !== String(actor.id)
      ) {
        return response(
          res,
          403,
          "Access denied. You can only update prescriptions for patients you have treated.",
          null
        );
      }
    }

    const prescription = await Prescription.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );
    return prescription
      ? response(res, 200, "Prescription updated successfully", prescription)
      : notFound(res);
  } catch (error) {
    return next(error);
  }
};

export const deletePrescription = async (req, res, next) => {
  try {
    const actor = req.user;

    if (actor.role === "DOCTOR") {
      const existing = await Prescription.findById(req.params.id);
      if (!existing) return notFound(res);

      const docProfileId = await getDoctorProfileId(actor.id);
      const doctorIds = [String(actor.id)];
      if (docProfileId) doctorIds.push(String(docProfileId));

      if (
        !doctorIds.includes(String(existing.doctorId)) &&
        String(existing.createdBy) !== String(actor.id)
      ) {
        return response(
          res,
          403,
          "Access denied. You can only delete prescriptions for patients you have treated.",
          null
        );
      }
    }

    const prescription = await Prescription.findByIdAndDelete(req.params.id);
    return prescription
      ? response(res, 200, "Prescription deleted successfully", prescription)
      : notFound(res);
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
