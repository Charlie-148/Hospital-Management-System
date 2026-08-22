import app from "./app.js";
import connectDB from "./config/db.js";
import logger from "./utils/logger.js";
import env from "./config/env.js";

const PORT = env.PORT;

await connectDB();

const server = app.listen(PORT, () => {
  logger.info(
    `Appointment Service started successfully | environment=${env.NODE_ENV} | port=${PORT}`
  );
});

process.on("SIGINT", () => {
  logger.info("Shutting down Appointment Service...");

  server.close(() => {
    logger.info("Appointment Service stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  logger.info("SIGTERM received.");

  server.close(() => {
    logger.info("Appointment Service stopped.");
    process.exit(0);
  });
});
