import app from "./app.js";
import env from "./config/env.js";

const PORT = env.PORT;

const server = app.listen(PORT, () => {
  console.log(`
========================================
🚀 API Gateway Started Successfully
🌍 Environment : ${process.env.NODE_ENV || "development"}
📡 Server      : http://localhost:${PORT}
========================================
`);
});

let shuttingDown = false;

const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received. Shutting down Gateway...`);

  const timeout = setTimeout(() => {
    server.closeAllConnections();
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS);

  server.close(() => {
    clearTimeout(timeout);
    console.log("Gateway stopped.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));