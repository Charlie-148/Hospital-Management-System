import app from "./app.js";
import connectDB from "./config/db.js";
import logger from "./utils/logger.js";
import env from "./config/env.js";
import { runAppointmentBackgroundJobs } from "./utils/appointmentNotifier.js";

const PORT = env.PORT;

await connectDB();

// Run appointment TTL expiry and reminder jobs on startup & every 5 minutes
runAppointmentBackgroundJobs().catch(() => {});
const jobsInterval = setInterval(() => {
  runAppointmentBackgroundJobs().catch(() => {});
}, 5 * 60 * 1000);

const server = app.listen(PORT, () => {
  logger.info(
    `Appointment Service started successfully | environment=${env.NODE_ENV} | port=${PORT}`
  );
});

process.on("SIGINT", () => {
  clearInterval(jobsInterval);
  logger.info("Shutting down Appointment Service...");

  server.close(() => {
    logger.info("Appointment Service stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  clearInterval(jobsInterval);
  logger.info("SIGTERM received.");

  server.close(() => {
    logger.info("Appointment Service stopped.");
    process.exit(0);
  });
});
