import {
  summarizeRecord,
  analyzeSymptoms,
  summarizePrescription,
  chatWithAi,
} from "../services/ai.service.js";

const send = (res, message, text) => res.status(200).json({
  success: true,
  statusCode: 200,
  message,
  data: {
    response: text,
    summary: text,
  },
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

export const chatController = async (req, res, next) => {
  try {
    const userToken = req.headers.authorization;
    const result = await chatWithAi(req.body, userToken);
    const responseText = typeof result === "object" ? result.text : result;

    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "AI response generated successfully",
      data: {
        response: responseText,
        summary: responseText,
        specialty: result?.specialty || null,
        isEmergency: Boolean(result?.isEmergency),
        recommendations: result?.recommendations || [],
        meanwhileGuidance: result?.meanwhileGuidance || [],
        medicationNotice: result?.medicationNotice || null,
        safetyWarning: result?.safetyWarning || null,
        disclaimer: result?.disclaimer || "Informational only • Does not replace clinical diagnosis.",
      },
    });
  } catch (error) {
    return next(error);
  }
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