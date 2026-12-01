import env from "./env.js";

export const healthServices = [
  { name: "auth", url: env.AUTH_SERVICE_URL },
  { name: "patients", url: env.PATIENT_SERVICE_URL },
  { name: "doctors", url: env.DOCTOR_SERVICE_URL },
  { name: "appointments", url: env.APPOINTMENT_SERVICE_URL },
  { name: "prescriptions", url: env.PRESCRIPTION_SERVICE_URL },
  { name: "medicalRecords", url: env.MEDICAL_RECORD_SERVICE_URL },
  { name: "notifications", url: env.NOTIFICATION_SERVICE_URL },
  { name: "billing", url: env.BILLING_SERVICE_URL },
  { name: "ai", url: env.AI_SERVICE_URL },
];