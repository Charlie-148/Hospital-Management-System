import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createMedicalRecord,
  getMedicalRecords,
  getMedicalRecordByIdController,
  getPatientMedicalRecords,
  getDoctorMedicalRecords,
  updateMedicalRecord,
  deleteMedicalRecord,
} from "../controllers/medicalRecord.controller.js";
import {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
  idSchema,
  patientIdSchema,
  doctorIdSchema,
  querySchema,
} from "../validations/medicalRecord.validation.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createMedicalRecordSchema, "body"), createMedicalRecord);
router.get("/", validate(querySchema, "query"), getMedicalRecords);
router.get("/patient/:patientId", validate(patientIdSchema, "params"), getPatientMedicalRecords);
router.get("/doctor/:doctorId", validate(doctorIdSchema, "params"), getDoctorMedicalRecords);
router.get("/:id", validate(idSchema, "params"), getMedicalRecordByIdController);
router.patch("/:id", validate(idSchema, "params"), validate(updateMedicalRecordSchema, "body"), updateMedicalRecord);
router.delete("/:id", validate(idSchema, "params"), deleteMedicalRecord);

export default router;