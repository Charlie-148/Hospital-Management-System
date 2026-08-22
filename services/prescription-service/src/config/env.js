import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT || 5005);
const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/prescription-db";
const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number");
}

if (!accessTokenSecret || accessTokenSecret.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET must be at least 32 characters long");
}

export default {
  PORT: port,
  MONGO_URI: mongoUri,
  ACCESS_TOKEN_SECRET: accessTokenSecret,
};