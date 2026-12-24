import Redis from "ioredis";
import { envConfig } from "./env_config";

let redisClient: Redis | null = null;
let isRedisReady = false;

export function getRedisClient(): Redis | null {
  return isRedisReady ? redisClient : null;
}

export function isRedisConnected(): boolean {
  return isRedisReady;
}

export async function initRedis(): Promise<void> {
  if (!envConfig.REDIS_URL) {
    console.info("[Redis] REDIS_URL not set — using in-memory cache fallback");
    return;
  }

  try {
    const client = new Redis(envConfig.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      enableOfflineQueue: false,
      retryStrategy: () => null, // Fail fast so local reviewers run smoothly without Redis
    });

    client.on("ready", () => {
      isRedisReady = true;
      console.info("[Redis] Connected successfully");
    });

    client.on("error", () => {
      if (isRedisReady) {
        console.warn("[Redis] Connection lost — switching to in-memory cache fallback");
      }
      isRedisReady = false;
    });

    client.on("close", () => {
      isRedisReady = false;
    });

    await client.connect();
    redisClient = client;
  } catch {
    isRedisReady = false;
    redisClient = null;
    console.warn("[Redis] Unavailable — falling back to in-memory TTL cache");
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    isRedisReady = false;
  }
}
