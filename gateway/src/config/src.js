import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT || 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number");
}

export default {
  PORT: port,

  AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL,
  PATIENT_SERVICE_URL: process.env.PATIENT_SERVICE_URL,
  DOCTOR_SERVICE_URL: process.env.DOCTOR_SERVICE_URL,
  APPOINTMENT_SERVICE_URL: process.env.APPOINTMENT_SERVICE_URL,
  MEDICAL_RECORD_SERVICE_URL: process.env.MEDICAL_RECORD_SERVICE_URL,
  NOTIFICATION_SERVICE_URL: process.env.NOTIFICATION_SERVICE_URL,
  BILLING_SERVICE_URL: process.env.BILLING_SERVICE_URL,
  AI_SERVICE_URL: process.env.AI_SERVICE_URL,
};