import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
import { connectRedis } from "./config/redis.js";

dotenv.config();

const PORT = process.env.PORT || 5002;

await connectDB();
await connectRedis();

const server = app.listen(PORT, () => {
  console.log(`
========================================
🏥 Patient Service Started Successfully
🌍 Environment : ${process.env.NODE_ENV || "development"}
📡 Server      : http://localhost:${PORT}
========================================
`);
});

/* ---------------- Graceful Shutdown ---------------- */

process.on("SIGINT", () => {
  console.log("\nShutting down Patient Service...");

  server.close(() => {
    console.log("Patient Service stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  console.log("\nSIGTERM received.");

  server.close(() => {
    console.log("Patient Service stopped.");
    process.exit(0);
  });
});