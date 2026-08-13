import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.routes.js";
import logger from "./utils/logger.js";
import {
  swaggerUi,
  swaggerSpec,
} from "./docs/swagger.js";
import { swaggerUi, swaggerSpec } from "./config/swagger.js";

import testRoutes from "./routes/test.routes.js";


const app = express();

/* ---------------- Security ---------------- */

app.use(helmet());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
    ],
    credentials: true,
  })
);

/* ---------------- Parsing ---------------- */

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* ---------------- Compression ---------------- */

app.use(compression());

/* ---------------- Logging ---------------- */

app.use(morgan("dev"));

/* ---------------- Rate Limiting ---------------- */

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    message: "Too many requests",
  },
});

app.use(limiter);

/* ---------------- Health Check ---------------- */

app.get("/health", async (req, res) => {
  try {
    const mongoStatus =
      mongoose.connection.readyState === 1 ? "UP" : "DOWN";

    let redisStatus = "DOWN";

    try {
      await getRedisClient().ping();
      redisStatus = "UP";
    } catch (error) {
      console.error("Redis Health Check Failed:", error);
    }

    const healthy =
      mongoStatus === "UP" &&
      redisStatus === "UP";

    return res.status(healthy ? 200 : 503).json({
      success: healthy,
      service: "Auth Service",
      status: healthy ? "UP" : "DEGRADED",
      database: mongoStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      service: "Auth Service",
      status: "DOWN",
      error: error.message,
    });
  }
});

/* ---------------- Root ---------------- */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Auth Service Running",
  });
});


/* ---------------- Routes ---------------- */

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/test", testRoutes);
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

/* ---------------- 404 ---------------- */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route Not Found",
  });
});

/* ---------------- Error Handler ---------------- */

app.use((err, req, res, next) => {
  logger.error({
  message: err.message,
  stack: err.stack,
  method: req.method,
  url: req.originalUrl,
});

  res.status(err.statusCode || 500).json({
    success: false,
    statusCode: err.statusCode || 500,
    message: err.message || "Internal Server Error",
    stack:
      process.env.NODE_ENV === "development"
        ? err.stack
        : undefined,
  });
});

export default app;