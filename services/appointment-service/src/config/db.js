import mongoose from "mongoose";
import logger from "../utils/logger.js";
import env from "./env.js";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    logger.info(
      `MongoDB Connected Successfully | Database: ${connection.connection.name} | Host: ${connection.connection.host}`
    );
  } catch (error) {
    logger.error(`MongoDB Connection Failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
