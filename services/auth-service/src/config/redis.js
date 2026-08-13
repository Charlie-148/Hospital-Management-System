import { createClient } from "redis";
import logger from "../utils/logger.js";

const redisClient = createClient({
  socket: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

redisClient.on("connect", () => {
  logger.info("Redis Connected Successfully");
});

redisClient.on("error", (err) => {
  logger.error("Redis Error:", err.message);
});

export const connectRedis = async () => {
  await redisClient.connect();
};

export const getRedisClient = () => redisClient;

export default redisClient;