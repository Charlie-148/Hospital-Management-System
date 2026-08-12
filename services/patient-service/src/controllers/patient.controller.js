import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import {
  createPatientService,
  getPatientByIdService,
  getPatientByUserIdService,
  updatePatientService,
  deletePatientService,
} from "../services/patient.service.js";

/* ---------------- Create Patient ---------------- */

export const createPatientController = asyncHandler(
  async (req, res) => {
    const patient = await createPatientService(req.body);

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
      req.params.id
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
      req.params.userId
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
      req.body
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
    await deletePatientService(req.params.id);

    return res.status(200).json(
      new ApiResponse(
        200,
        null,
        "Patient deleted successfully"
      )
    );
  }
);