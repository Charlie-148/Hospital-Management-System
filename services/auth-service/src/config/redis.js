import { createClient } from "redis";
import logger from "../utils/logger.js";

let redisClient;

export const connectRedis = async () => {
  redisClient = createClient({
    url: `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`,
  });

  redisClient.on("connect", () => {
    logger.info("Redis Connected Successfully");
  });

  redisClient.on("error", (err) => {
    logger.error("❌ Redis Error:", err.message);
  });

  await redisClient.connect();
};

export { redisClient };
export default () => redisClient;