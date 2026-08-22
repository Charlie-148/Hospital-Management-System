import { GoogleGenAI } from "@google/genai";
import env from "../config/env.js";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

const askAi = async (prompt) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: prompt,
  });

  return response.text?.trim() || "No response was generated.";
};

export const summarizeRecord = (record) =>
  askAi(
    `Summarize this medical record for a healthcare professional in a few concise sentences. Do not add facts.

Diagnosis: ${record.diagnosis}
Symptoms: ${record.symptoms}
Treatment: ${record.treatment || "Not provided"}
Notes: ${record.notes || "Not provided"}`
  );

export const analyzeSymptoms = (input) =>
  askAi(
    `Review these symptoms as general health information only.
List possible causes (not a diagnosis), warning signs that need urgent medical attention, and general recommendations.
Encourage evaluation by a qualified doctor.

Symptoms: ${input.symptoms}
Age: ${input.age}
Gender: ${input.gender}`
  );

export const summarizePrescription = (input) =>
  askAi(
    `Explain this prescription in simple, patient-friendly language.
Repeat the dose and frequency exactly.
Do not change the prescription or give new treatment advice.

Medicines: ${JSON.stringify(input.medicines)}`
  );