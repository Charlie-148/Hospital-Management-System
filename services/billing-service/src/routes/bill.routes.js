import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/authorize.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createBill,
  getBills,
  getBill,
  getPatientBills,
  getAppointmentBills,
  updateBill,
  updateBillStatus,
  deleteBill,
} from "../controllers/bill.controller.js";
import {
  createBillSchema,
  updateBillSchema,
  statusSchema,
  idSchema,
  patientIdSchema,
  appointmentIdSchema,
  querySchema,
} from "../validations/bill.validation.js";

const router = express.Router();
router.use(authenticate);

// Creation allowed for Admin, Receptionist, Doctor
router.post(
  "/",
  authorizeRoles("ADMIN", "RECEPTIONIST", "DOCTOR"),
  validate(createBillSchema, "body"),
  createBill
);

router.get("/", validate(querySchema, "query"), getBills);
router.get("/patient/:patientId", validate(patientIdSchema, "params"), getPatientBills);
router.get("/appointment/:appointmentId", validate(appointmentIdSchema, "params"), getAppointmentBills);
router.get("/:id", validate(idSchema, "params"), getBill);

// Only ADMIN and RECEPTIONIST (Cashier desk) can mark bills as PAID / update payment status
router.patch(
  "/:id/status",
  authorizeRoles("ADMIN", "RECEPTIONIST"),
  validate(idSchema, "params"),
  validate(statusSchema, "body"),
  updateBillStatus
);

router.patch(
  "/:id",
  authorizeRoles("ADMIN", "RECEPTIONIST"),
  validate(idSchema, "params"),
  validate(updateBillSchema, "body"),
  updateBill
);

router.delete(
  "/:id",
  authorizeRoles("ADMIN"),
  validate(idSchema, "params"),
  deleteBill
);

export default router;
