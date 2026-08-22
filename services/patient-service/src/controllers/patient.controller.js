import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import {
  createPatientService,
  getPatientByIdService,
  getPatientByUserIdService,
  getPatientsService,
  updatePatientService,
  deletePatientService,
} from "../services/patient.service.js";

/* ---------------- Create Patient ---------------- */

export const createPatientController = asyncHandler(
  async (req, res) => {
    const patient = await createPatientService(req.body, req.user);

    return res.status(201).json(
      new ApiResponse(
        201,
        patient,
        "Patient created successfully"
      )
    );
  }
);

/* ---------------- Get Patient By ID ---------------- */

export const getPatientController = asyncHandler(
  async (req, res) => {
    const patient = await getPatientByIdService(
      req.params.id,
      req.user
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        patient,
        "Patient fetched successfully"
      )
    );
  }
);

/* ---------------- Get Patient By User ID ---------------- */

export const getPatientByUserController = asyncHandler(
  async (req, res) => {
    const patient = await getPatientByUserIdService(
      req.params.userId,
      req.user
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        patient,
        "Patient fetched successfully"
      )
    );
  }
);

/* ---------------- Update Patient ---------------- */

export const updatePatientController = asyncHandler(
  async (req, res) => {
    const patient = await updatePatientService(
      req.params.id,
      req.body,
      req.user
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        patient,
        "Patient updated successfully"
      )
    );
  }
);

/* ---------------- Delete Patient ---------------- */

export const deletePatientController = asyncHandler(
  async (req, res) => {
    await deletePatientService(req.params.id, req.user);

    return res.status(200).json(
      new ApiResponse(
        200,
        null,
        "Patient deleted successfully"
      )
    );
  }
);

/* ---------------- Get Patients ---------------- */

export const getPatientsController = asyncHandler(
  async (req, res) => {
    const { patients, pagination } = await getPatientsService(
      req.query,
      req.user
    );

    const response = new ApiResponse(
      200,
      patients,
      "Patients retrieved successfully"
    );

    response.pagination = pagination;

    return res.status(200).json(response);
  }
);