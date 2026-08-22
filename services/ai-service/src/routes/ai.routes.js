import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  summarizeRecordController,
  analyzeSymptomsController,
  prescriptionSummaryController,
} from "../controllers/ai.controller.js";
import {
  summarizeRecordSchema,
  analyzeSymptomsSchema,
  prescriptionSummarySchema,
} from "../validations/ai.validation.js";

const router = express.Router();
router.use(authenticate);

router.post("/summarize-record", validate(summarizeRecordSchema), summarizeRecordController);
router.post("/analyze-symptoms", validate(analyzeSymptomsSchema), analyzeSymptomsController);
router.post("/prescription-summary", validate(prescriptionSummarySchema), prescriptionSummaryController);

export default router;