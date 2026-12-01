import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { createProxyMiddleware } from "http-proxy-middleware";

import env from "./config/env.js";
import authenticate from "./middlewares/auth.middleware.js";
import requestId from "./middlewares/requestId.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";
import { swaggerUi, swaggerSpec } from "./config/swagger.js";
import { healthServices } from "./config/services.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
app.use(requestId);
morgan.token("request-id", (req) => req.id);
app.use(morgan("[Gateway] [:request-id] :method :url :status :response-time ms"));

const rateLimitResponse = {
  success: false,
  statusCode: 429,
  message: "Too many requests",
  data: null,
};

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health" || req.path.startsWith("/api-docs"),
  handler: (req, res) => res.status(429).json(rateLimitResponse),
});

const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  limit: Math.max(env.AUTH_RATE_LIMIT_MAX, 500),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(rateLimitResponse),
});

app.use(limiter);
app.use("/api/auth", authLimiter);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));

const proxy = (target, prefix, serviceName, customTimeout = env.PROXY_TIMEOUT_MS) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    proxyTimeout: customTimeout,
    timeout: customTimeout,
    pathRewrite: (path) => `${prefix}${path}`,
    on: {
      proxyReq: (proxyReq, req) => proxyReq.setHeader("X-Request-ID", req.id),
      error: (error, req, res) => {
        console.error(`[Gateway] [${req.id}] ${serviceName} unavailable: ${error.code || error.message}`);
        if (!res.headersSent) {
          res.status(503).json({
            success: false,
            statusCode: 503,
            message: "Service temporarily unavailable",
            data: null,
          });
        }
      },
    },
  });

app.get("/health", async (req, res, next) => {
  try {
    const results = await Promise.all(healthServices.map(async ({ name, url }) => {
      try {
        const response = await fetch(`${url}/health`, {
          signal: AbortSignal.timeout(env.HEALTH_TIMEOUT_MS),
        });
        return [name, response.ok ? "UP" : "DOWN"];
      } catch {
        return [name, "DOWN"];
      }
    }));
    const services = Object.fromEntries(results);
    const healthy = results.every(([, status]) => status === "UP");

    return res.status(healthy ? 200 : 503).json({
      success: healthy,
      statusCode: healthy ? 200 : 503,
      message: healthy ? "API Gateway is healthy" : "One or more services are unavailable",
      data: { gateway: "UP", services },
    });
  } catch (error) {
    return next(error);
  }
});

app.use(
  "/api/auth",
  proxy(env.AUTH_SERVICE_URL, "/api/auth", "Auth Service")
);

app.use(
  "/api/patients",
  authenticate,
  proxy(env.PATIENT_SERVICE_URL, "/api/patients", "Patient Service")
);

app.use(
  "/api/doctors",
  authenticate,
  proxy(env.DOCTOR_SERVICE_URL, "/api/doctors", "Doctor Service")
);

app.use(
  "/api/appointments",
  authenticate,
  proxy(env.APPOINTMENT_SERVICE_URL, "/api/appointments", "Appointment Service")
);

app.use(
  "/api/prescriptions",
  authenticate,
  proxy(env.PRESCRIPTION_SERVICE_URL, "/api/prescriptions", "Prescription Service")
);

app.use(
  "/api/medical-records",
  authenticate,
  proxy(env.MEDICAL_RECORD_SERVICE_URL, "/api/medical-records", "Medical Record Service")
);

app.use(
  "/api/notifications",
  authenticate,
  proxy(env.NOTIFICATION_SERVICE_URL, "/api/notifications", "Notification Service")
);

app.use(
  "/api/bills",
  authenticate,
  proxy(env.BILLING_SERVICE_URL, "/api/bills", "Billing Service")
);

app.use(
  "/api/ai",
  authenticate,
  proxy(env.AI_SERVICE_URL, "/api/ai", "AI Service", 60000)
);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    statusCode: 404,
    message: "Route not found",
    data: null,
  });
});

app.use(errorHandler);

export default app;
