import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

const app = express();

/* ---------------- Security ---------------- */

app.use(helmet());

app.use(
  cors({
    origin: [
      "http://localhost:5173", // Frontend
      "http://localhost:5174", // Admin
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
    message: "Too many requests. Please try again later.",
  },
});

app.use(limiter);

/* ---------------- Health Check ---------------- */

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "API Gateway",
    status: "UP",
    timestamp: new Date().toISOString(),
  });
});

/* ---------------- API Version ---------------- */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Hospital Management API Gateway",
    version: "v1",
  });
});

/* ---------------- 404 ---------------- */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route Not Found",
  });
});

/* ---------------- Global Error Handler ---------------- */

app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;