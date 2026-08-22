import app from "./app.js";
import connectDB from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import logger from "./utils/logger.js";
import env from "./config/env.js";

const PORT = env.PORT;

await connectDB();
await connectRedis();

const server = app.listen(PORT, () => {
  logger.info(
    `Doctor Service started successfully | environment=${env.NODE_ENV} | port=${PORT}`
  );
});

/* ---------------- Graceful Shutdown ---------------- */

process.on("SIGINT", () => {
  logger.info("Shutting down Doctor Service...");

  server.close(() => {
    logger.info("Doctor Service stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  logger.info("SIGTERM received.");

  server.close(() => {
    logger.info("Doctor Service stopped.");
    process.exit(0);
  });
});