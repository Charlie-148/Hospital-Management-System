import env from "./config/env.js";
import app from "./app.js";
import connectDB from "./config/db.js";
import { connectRedis } from "./config/redis.js";

console.log("REDIS_HOST:", process.env.REDIS_HOST);
console.log("REDIS_PORT:", process.env.REDIS_PORT);
await connectDB();
await connectRedis();



const PORT = env.PORT || 5001;

const server = app.listen(PORT, () => {
  console.log(`
========================================
🔐 Auth Service Started Successfully
🌍 Environment : ${env.NODE_ENV || "development"}
📡 Server      : http://localhost:${PORT}
========================================
`);
});

/* Graceful Shutdown */

process.on("SIGINT", () => {
  console.log("\nShutting down Auth Service...");

  server.close(() => {
    console.log("Auth Service stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  console.log("\nSIGTERM received.");

  server.close(() => {
    console.log("Auth Service stopped.");
    process.exit(0);
  });
});