import express from "express";
import patientRoutes from "./routes/patient.routes.js";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    success: true,
    service: "Patient Service",
    status: "UP",
  });
});

app.use("/api/patients", patientRoutes);

export default app;