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
  logger.error({
    message: "Redis Error",
    error: err.message,
  });
});

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

export const getRedisClient = () => redisClient;

export { redisClient };

export default redisClient;