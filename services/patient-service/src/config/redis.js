import { createClient } from "redis";
import logger from "../utils/logger.js";
import env from "./env.js";

let redisClient;

export const connectRedis = async () => {
  redisClient = createClient({
    socket: {
      host: env.REDIS_HOST,
      port: Number(env.REDIS_PORT),
    },
  });

  redisClient.on("connect", () => {
    logger.info("Redis Connected Successfully");
  });

  redisClient.on("error", (err) => {
    logger.error("❌ Redis Error:", err.message);
  });

  await redisClient.connect();

  return redisClient;
};

export { redisClient };
export default () => redisClient;