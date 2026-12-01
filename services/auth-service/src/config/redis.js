import { createClient } from "redis";
import logger from "../utils/logger.js";

const formatRedisError = (err) => {
  if (!err) return "Unknown Redis error";
  if (err.message) return err.message;
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors.map((e) => e.message || e.code || String(e)).join("; ");
  }
  return err.code || String(err);
};

const redisOptions = process.env.REDIS_URL
  ? {
      url: process.env.REDIS_URL,
      socket: {
        reconnectStrategy: (retries) => Math.min(retries * 500, 10000),
      },
    }
  : {
      socket: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        reconnectStrategy: (retries) => Math.min(retries * 500, 10000),
      },
    };

const redisClient = createClient(redisOptions);

redisClient.on("connect", () => {
  logger.info("Redis Connected Successfully");
});

redisClient.on("error", (err) => {
  logger.error({
    message: "Redis Error",
    error: formatRedisError(err),
  });
});

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    try {
      await redisClient.connect();
    } catch (err) {
      logger.warn(
        `Redis unavailable at startup (${formatRedisError(err)}). Continuing with MongoDB fallback while reconnecting...`
      );
    }
  }
};

export const getRedisClient = () => redisClient;

export { redisClient };

export default redisClient;