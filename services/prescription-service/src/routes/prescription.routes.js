import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  getPatientPrescriptions,
  getDoctorPrescriptions,
  updatePrescription,
  deletePrescription,
} from "../controllers/prescription.controller.js";
import {
  createPrescriptionSchema,
  updatePrescriptionSchema,
  idSchema,
  patientIdSchema,
  doctorIdSchema,
  querySchema,
} from "../validations/prescription.validation.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createPrescriptionSchema, "body"), createPrescription);
router.get("/", validate(querySchema, "query"), getPrescriptions);
router.get("/patient/:patientId", validate(patientIdSchema, "params"), getPatientPrescriptions);
router.get("/doctor/:doctorId", validate(doctorIdSchema, "params"), getDoctorPrescriptions);
router.get("/:id", validate(idSchema, "params"), getPrescriptionById);
router.patch("/:id", validate(idSchema, "params"), validate(updatePrescriptionSchema, "body"), updatePrescription);
router.delete("/:id", validate(idSchema, "params"), deletePrescription);

export default router;