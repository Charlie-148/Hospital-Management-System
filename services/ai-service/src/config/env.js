import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT || 5010);

const geminiApiKey = process.env.GEMINI_API_KEY;

const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number");
}

if (!geminiApiKey) {
  throw new Error("GEMINI_API_KEY is required");
}

if (!accessTokenSecret || accessTokenSecret.length < 32) {
  throw new Error("ACCESS_TOKEN_SECRET must be at least 32 characters long");
}

export default {
  PORT: port,
  GEMINI_API_KEY: geminiApiKey,
  ACCESS_TOKEN_SECRET: accessTokenSecret,
};