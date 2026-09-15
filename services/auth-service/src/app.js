import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

// Route & Util Imports
import authRoutes from "./routes/auth.routes.js";
import testRoutes from "./routes/test.routes.js";
import logger from "./utils/logger.js";
import { getRedisClient } from "./config/redis.js"; // Fixed: Added missing Redis import
import { swaggerUi, swaggerSpec } from "./config/swagger.js"; // Fixed: Removed duplicate import

const app = express();

/* ---------------- Security & Headers ---------------- */

// Fixed: Configured Helmet to allow Swagger UI resources to load in the browser
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      `http://${process.env.EC2_PUBLIC_IP || "localhost"}:5001`,
    ],
    credentials: true,
  })
);

/* ---------------- Parsing ---------------- */

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* ---------------- Compression & Logging ---------------- */

app.use(compression());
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

/* ---------------- API Documentation (Swagger) ---------------- */

// Fixed: Kept single declaration with customOptions to ensure assets load reliably on EC2
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCssUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui.min.css",
    customJs: [
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-bundle.js",
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-standalone-preset.js",
    ],
  })
);

/* ---------------- Health Check ---------------- */

app.get("/health", async (req, res) => {
  try {
    const mongoStatus =
      mongoose.connection.readyState === 1 ? "UP" : "DOWN";

    let redisStatus = "DOWN";

    try {
      const client = getRedisClient();
      if (client && client.isOpen) {
        await client.ping();
        redisStatus = "UP";
      }
    } catch (error) {
      console.error("Redis Health Check Failed:", error.message);
    }

    const healthy = mongoStatus === "UP" && redisStatus === "UP";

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

app.use("/api/auth", authRoutes);
app.use("/api/test", testRoutes);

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
    data: err.data !== undefined ? err.data : null,
    stack:
      process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

export default app;