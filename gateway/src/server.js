import dotenv from "dotenv";
import app from "./app.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
========================================
🚀 API Gateway Started Successfully
🌍 Environment : ${process.env.NODE_ENV || "development"}
📡 Server      : http://localhost:${PORT}
========================================
`);
});

process.on("SIGINT", () => {//Triggered when you press Ctrl+C in the terminal.
  console.log("\nShutting down Gateway...");
  server.close(() => {
    console.log("Gateway stopped.");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {//Triggered when Docker, Render, Railway, Kubernetes, etc. stop your application.
  console.log("\nSIGTERM received.");
  server.close(() => {
    console.log("Gateway stopped.");
    process.exit(0);
  });
});