import express from "express";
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


import testRoutes from "./routes/test.routes.js";


const app = express();

/* ---------------- Security ---------------- */

app.use(helmet());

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

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "Auth Service",
    status: "UP",
    timestamp: new Date().toISOString(),
  });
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