import express from "express";
import aiRoutes from "./routes/ai.routes.js";
import { errorHandler } from "./controllers/ai.controller.js";

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/health", (req, res) => res.status(200).json({
  success: true,
  statusCode: 200,
  message: "AI Service is healthy",
  data: { service: "up" },
}));

app.use("/api/ai", aiRoutes);
app.use((req, res) => res.status(404).json({ success: false, statusCode: 404, message: "Route not found", data: null }));
app.use(errorHandler);

export default app;