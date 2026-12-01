import mongoose from "mongoose";
import env from "./env.js";

const MAX_RETRIES = 5;
const RETRY_INTERVAL_MS = 3000;

const connectDB = async (retryCount = 0) => {
  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`MongoDB Connected Successfully: ${conn.connection.name}`);
  } catch (error) {
    console.error(
      `MongoDB Connection Attempt ${retryCount + 1}/${MAX_RETRIES} Failed: ${error.message}`
    );

    if (retryCount < MAX_RETRIES - 1) {
      console.warn(`Retrying in ${RETRY_INTERVAL_MS / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_INTERVAL_MS));
      return connectDB(retryCount + 1);
    }

    console.error(
      "MongoDB Connection Failed permanently after max retries. Make sure your current IP address is whitelisted in MongoDB Atlas (Network Access -> Add IP Address -> 0.0.0.0/0)."
    );
    process.exit(1);
  }
};

export default connectDB;
