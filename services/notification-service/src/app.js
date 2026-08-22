import express from "express";
import mongoose from "mongoose";
import notificationRoutes from "./routes/notification.routes.js";
import { errorHandler } from "./controllers/notification.controller.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  const healthy = mongoose.connection.readyState === 1;
  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    statusCode: healthy ? 200 : 503,
    message: healthy ? "Notification Service is healthy" : "Notification Service database is unavailable",
    data: { database: healthy ? "UP" : "DOWN" },
  });
});

app.use("/api/notifications", notificationRoutes);
app.use((req, res) => res.status(404).json({ success: false, statusCode: 404, message: "Route not found", data: null }));
app.use(errorHandler);

export default app;