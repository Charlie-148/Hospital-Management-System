import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createBill, getBills, getBill, getPatientBills, getAppointmentBills,
  updateBill, updateBillStatus, deleteBill,
} from "../controllers/bill.controller.js";
import {
  createBillSchema, updateBillSchema, statusSchema, idSchema,
  patientIdSchema, appointmentIdSchema, querySchema,
} from "../validations/bill.validation.js";

const router = express.Router();
router.use(authenticate);

router.post("/", validate(createBillSchema, "body"), createBill);
router.get("/", validate(querySchema, "query"), getBills);
router.get("/patient/:patientId", validate(patientIdSchema, "params"), getPatientBills);
router.get("/appointment/:appointmentId", validate(appointmentIdSchema, "params"), getAppointmentBills);
router.get("/:id", validate(idSchema, "params"), getBill);
router.patch("/:id/status", validate(idSchema, "params"), validate(statusSchema, "body"), updateBillStatus);
router.patch("/:id", validate(idSchema, "params"), validate(updateBillSchema, "body"), updateBill);
router.delete("/:id", validate(idSchema, "params"), deleteBill);

export default router;