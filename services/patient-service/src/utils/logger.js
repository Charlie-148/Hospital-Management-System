import winston from "winston";
import { mkdirSync } from "fs";
import path from "path";

const logsDirectory = path.join(process.cwd(), "logs");

mkdirSync(logsDirectory, { recursive: true });

const logger = winston.createLogger({
  level: "info",

  format: winston.format.combine(
    winston.format.timestamp({
      format: "YYYY-MM-DD HH:mm:ss",
    }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),

  transports: [
    new winston.transports.Console(),

    new winston.transports.File({
      filename: path.join(logsDirectory, "error.log"),
      level: "error",
    }),

    new winston.transports.File({
      filename: path.join(logsDirectory, "combined.log"),
    }),
  ],
});

export default logger;