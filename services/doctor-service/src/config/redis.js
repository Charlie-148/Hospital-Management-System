import { createClient } from "redis";
import logger from "../utils/logger.js";
import env from "./env.js";

const formatRedisError = (err) => {
  if (!err) return "Unknown Redis error";
  if (err.message) return err.message;
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors.map((e) => e.message || e.code || String(e)).join("; ");
  }
  return err.code || String(err);
};

let redisClient;

export const connectRedis = async () => {
  redisClient = createClient({
    socket: {
      host: env.REDIS_HOST || "127.0.0.1",
      port: Number(env.REDIS_PORT) || 6379,
      reconnectStrategy: (retries) => Math.min(retries * 500, 10000),
    },
  });

  redisClient.on("connect", () => {
    logger.info("Redis Connected Successfully");
  });

  redisClient.on("error", (err) => {
    logger.error(`Redis Error: ${formatRedisError(err)}`);
  });

  try {
    await redisClient.connect();
  } catch (err) {
    logger.warn(
      `Redis unavailable at startup (${formatRedisError(err)}). Service will continue while Redis reconnects.`
    );
  }

  return redisClient;
};

export { redisClient };
export default () => redisClient;