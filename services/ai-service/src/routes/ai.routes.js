import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  summarizeRecordController,
  analyzeSymptomsController,
  prescriptionSummaryController,
  chatController,
} from "../controllers/ai.controller.js";
import {
  summarizeRecordSchema,
  analyzeSymptomsSchema,
  prescriptionSummarySchema,
  chatSchema,
} from "../validations/ai.validation.js";

const router = express.Router();
router.use(authenticate);

router.get("/health", (req, res) => res.status(200).json({
  success: true,
  statusCode: 200,
  message: "AI API is healthy",
  data: { service: "up" },
}));

router.post("/summarize-record", validate(summarizeRecordSchema), summarizeRecordController);
router.post("/analyze-symptoms", validate(analyzeSymptomsSchema), analyzeSymptomsController);
router.post("/prescription-summary", validate(prescriptionSummarySchema), prescriptionSummaryController);
router.post("/chat", validate(chatSchema), chatController);
router.post("/ask", validate(chatSchema), chatController);

export default router;