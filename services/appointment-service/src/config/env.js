import { z } from "zod";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
});

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.string().default("5004"),
  MONGO_URI: z.string().min(1),
  ACCESS_TOKEN_SECRET: z.string().min(32),
  AUTH_SERVICE_URL: z.string().optional().default("http://localhost:5001"),
  PATIENT_SERVICE_URL: z.string().optional().default("http://localhost:5002"),
  DOCTOR_SERVICE_URL: z.string().optional().default("http://localhost:5003"),
  NOTIFICATION_SERVICE_URL: z.string().optional().default("http://localhost:5007"),
  SMTP_HOST: z.string().optional().default("smtp.gmail.com"),
  SMTP_PORT: z.string().optional().default("465"),
  SMTP_USER: z.string().optional().default("suryansh1807@gmail.com"),
  SMTP_PASSWORD: z.string().optional().default("ylazsmqxqhwcwmgx"),
  MAIL_FROM: z.string().optional().default("Hospital Management System <suryansh1807@gmail.com>"),
  SWAGGER_SERVER_URL: z.string().optional().default(""),
  CORS_ORIGINS: z.string().optional().default("http://localhost:5173,http://localhost:5174"),
  REQUEST_BODY_LIMIT: z.string().optional().default("2mb"),
  RATE_LIMIT_WINDOW_MS: z.string().optional().default("900000"),
  RATE_LIMIT_MAX: z.string().optional().default("200"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("\n❌ Invalid Environment Variables\n");
  console.table(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export default parsed.data;
