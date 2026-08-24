import express from "express";
import mongoose from "mongoose";
import medicalRecordRoutes from "./routes/medicalRecord.routes.js";
import { errorHandler } from "./controllers/medicalRecord.controller.js";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  const healthy = mongoose.connection.readyState === 1;

  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    statusCode: healthy ? 200 : 503,
    message: healthy
      ? "Medical Record Service is healthy"
      : "Medical Record Service database is unavailable",
    data: {
      database: healthy ? "UP" : "DOWN",
    },
  });
});

app.use("/api/medical-records", medicalRecordRoutes);

app.use((req, res) =>
  res.status(404).json({
    success: false,
    statusCode: 404,
    message: "Route not found",
    data: null,
  })
);

app.use(errorHandler);

export default app;