import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
});

const PORT = Number(process.env.PORT || 5000);
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid port number");
}

if (!ACCESS_TOKEN_SECRET || ACCESS_TOKEN_SECRET.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET must be at least 32 characters long");
}

const services = [
  "AUTH_SERVICE_URL",
  "PATIENT_SERVICE_URL",
  "DOCTOR_SERVICE_URL",
  "APPOINTMENT_SERVICE_URL",
  "PRESCRIPTION_SERVICE_URL",
  "MEDICAL_RECORD_SERVICE_URL",
  "NOTIFICATION_SERVICE_URL",
  "BILLING_SERVICE_URL",
  "AI_SERVICE_URL",
];

for (const service of services) {
  if (!process.env[service]) {
    throw new Error(`${service} is required`);
  }
}

export default {
  PORT,
  ACCESS_TOKEN_SECRET,
  CORS_ORIGINS,
  PROXY_TIMEOUT_MS: Number(process.env.PROXY_TIMEOUT_MS || 10000),
  HEALTH_TIMEOUT_MS: Number(process.env.HEALTH_TIMEOUT_MS || 2000),
  SHUTDOWN_TIMEOUT_MS: Number(process.env.SHUTDOWN_TIMEOUT_MS || 10000),

  AUTH_RATE_LIMIT_WINDOW_MS: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX || 100),

  AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL,
  PATIENT_SERVICE_URL: process.env.PATIENT_SERVICE_URL,
  DOCTOR_SERVICE_URL: process.env.DOCTOR_SERVICE_URL,
  APPOINTMENT_SERVICE_URL: process.env.APPOINTMENT_SERVICE_URL,
  PRESCRIPTION_SERVICE_URL: process.env.PRESCRIPTION_SERVICE_URL || "http://localhost:5005",
  MEDICAL_RECORD_SERVICE_URL: process.env.MEDICAL_RECORD_SERVICE_URL,
  NOTIFICATION_SERVICE_URL: process.env.NOTIFICATION_SERVICE_URL,
  BILLING_SERVICE_URL: process.env.BILLING_SERVICE_URL,
  AI_SERVICE_URL: process.env.AI_SERVICE_URL,
};