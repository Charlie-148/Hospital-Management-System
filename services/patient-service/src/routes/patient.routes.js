import express from "express";

import {
  createPatientController,
  getPatientController,
  getPatientByUserController,
  updatePatientController,
  deletePatientController,
} from "../controllers/patient.controller.js";

import validate from "../middlewares/validate.middleware.js";
import {
  createPatientSchema,
  updatePatientSchema,
} from "../validations/patient.validation.js";

const router = express.Router();

/* ---------------- Create Patient ---------------- */

router.post(
  "/",
  createPatientController
);

/* ---------------- Get Patient By ID ---------------- */

router.get(
  "/:id",
  getPatientController
);

/* ---------------- Get Patient By User ID ---------------- */

router.get(
  "/user/:userId",
  getPatientByUserController
);

/* ---------------- Update Patient ---------------- */

router.patch(
  "/:id",
  updatePatientController
);

/* ---------------- Delete Patient ---------------- */

router.delete(
  "/:id",
  deletePatientController
);

export default router;