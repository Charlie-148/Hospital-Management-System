import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import {
  createDoctorService,
  getDoctorByIdService,
  getDoctorByUserIdService,
  getDoctorsService,
  updateDoctorService,
  deleteDoctorService,
} from "../services/doctor.service.js";

/* ---------------- Create Doctor ---------------- */

export const createDoctorController = asyncHandler(async (req, res) => {
  const doctor = await createDoctorService(req.body, req.user);

  return res.status(201).json(new ApiResponse(201, doctor, "Doctor created successfully"));
});

/* ---------------- Get Doctor By ID ---------------- */

export const getDoctorController = asyncHandler(async (req, res) => {
  const doctor = await getDoctorByIdService(req.params.id, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, doctor, "Doctor fetched successfully"));
});

/* ---------------- Get Doctor By User ID ---------------- */

export const getDoctorByUserController = asyncHandler(async (req, res) => {
  const doctor = await getDoctorByUserIdService(req.params.userId, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, doctor, "Doctor fetched successfully"));
});

/* ---------------- Update Doctor ---------------- */

export const updateDoctorController = asyncHandler(async (req, res) => {
  const doctor = await updateDoctorService(req.params.id, req.body, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, doctor, "Doctor updated successfully"));
});

/* ---------------- Delete Doctor ---------------- */

export const deleteDoctorController = asyncHandler(async (req, res) => {
  await deleteDoctorService(req.params.id, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Doctor deleted successfully"));
});

/* ---------------- Get Doctors ---------------- */

export const getDoctorsController = asyncHandler(async (req, res) => {
  const { doctors, pagination } = await getDoctorsService(req.query, req.user);

  const response = new ApiResponse(200, doctors, "Doctors retrieved successfully");
  response.pagination = pagination;

  return res.status(200).json(response);
});