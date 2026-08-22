import {
  summarizeRecord,
  analyzeSymptoms,
  summarizePrescription,
} from "../services/ai.service.js";

const send = (res, message, text) => res.status(200).json({
  success: true,
  statusCode: 200,
  message,
  data: { summary: text },
});

export const summarizeRecordController = async (req, res, next) => {
  try { return send(res, "Medical record summarized successfully", await summarizeRecord(req.body)); }
  catch (error) { return next(error); }
};

export const analyzeSymptomsController = async (req, res, next) => {
  try {
    const text = await analyzeSymptoms(req.body);
    return send(res, "Symptoms analyzed successfully", `${text}\n\nDisclaimer: This information is for general education only and does not replace evaluation by a qualified doctor.`);
  } catch (error) { return next(error); }
};

export const prescriptionSummaryController = async (req, res, next) => {
  try { return send(res, "Prescription summarized successfully", await summarizePrescription(req.body)); }
  catch (error) { return next(error); }
};

export const errorHandler = (error, req, res, next) => {
  console.error("AI service error:", error.message);
  return res.status(error.status || 500).json({
    success: false,
    statusCode: error.status || 500,
    message: error.status === 400 ? error.message : "AI service request failed",
    data: null,
  });
};