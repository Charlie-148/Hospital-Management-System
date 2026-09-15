  import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum([
    "development",
    "production",
    "test",
  ]).default("development"),

  PORT: z.string().default("5001"),

  MONGO_URI: z.string().min(1),

  REDIS_HOST: z.string().min(1),

  REDIS_PORT: z.string().min(1),

  ACCESS_TOKEN_SECRET: z.string().min(32),

  REFRESH_TOKEN_SECRET: z.string().min(32),

  RESEND_API_KEY: z.string().min(1),

  RESEND_FROM_EMAIL: z.string().default("onboarding@resend.dev"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("\n❌ Invalid Environment Variables\n");

  console.table(parsed.error.flatten().fieldErrors);

  process.exit(1);
}

export default parsed.data;