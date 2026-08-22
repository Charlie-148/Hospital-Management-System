import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import doctorRoutes from "./routes/doctor.routes.js";
import logger from "./utils/logger.js";
import env from "./config/env.js";
import { swaggerUi, swaggerSpec } from "./config/swagger.js";
import { redisClient } from "./config/redis.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

/* ---------------- Security ---------------- */

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  })
);

/* ---------------- Parsing ---------------- */

app.use(express.json({ limit: env.REQUEST_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: env.REQUEST_BODY_LIMIT }));
app.use(cookieParser());

/* ---------------- Compression ---------------- */

app.use(compression());

/* ---------------- Logging ---------------- */

app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

/* ---------------- Rate Limiting ---------------- */

const limiter = rateLimit({
  windowMs: Number(env.RATE_LIMIT_WINDOW_MS),
  max: Number(env.RATE_LIMIT_MAX),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests",
  },
});

app.use(limiter);

/* ---------------- API Documentation ---------------- */

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/* ---------------- Health Check ---------------- */

app.get("/health", async (req, res) => {
  const databaseStatus = mongoose.connection.readyState === 1 ? "UP" : "DOWN";

  let redisStatus = "DOWN";

  try {
    if (redisClient?.isOpen) {
      await redisClient.ping();
      redisStatus = "UP";
    }
  } catch (error) {
    logger.error({
      message: "Redis health check failed",
      error: error.message,
    });
  }

  const healthy = databaseStatus === "UP" && redisStatus === "UP";

  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: "Doctor Service",
    status: healthy ? "UP" : "DEGRADED",
    database: databaseStatus,
    redis: redisStatus,
    timestamp: new Date().toISOString(),
  });
});

/* ---------------- Root ---------------- */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Doctor Service Running",
  });
});

/* ---------------- Routes ---------------- */

app.use("/api/doctors", doctorRoutes);

/* ---------------- 404 ---------------- */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route Not Found",
  });
});

/* ---------------- Error Handler ---------------- */

app.use(errorHandler);

export default app;