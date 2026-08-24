import { z } from "zod";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
});

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.string().default("5003"),

  MONGO_URI: z.string().min(1),

  REDIS_HOST: z.string().min(1),

  REDIS_PORT: z.string().min(1),

  ACCESS_TOKEN_SECRET: z.string().min(32),

  SWAGGER_SERVER_URL: z.string().optional().default(""),

  CORS_ORIGINS: z
    .string()
    .optional()
    .default("http://localhost:5173,http://localhost:5174"),

  REQUEST_BODY_LIMIT: z.string().optional().default("2mb"),

  RATE_LIMIT_WINDOW_MS: z.string().optional().default("900000"),

  RATE_LIMIT_MAX: z.string().optional().default("200"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("\nInvalid Environment Variables\n");
  console.table(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export default parsed.data;