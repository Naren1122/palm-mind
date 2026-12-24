import { getRedisClient } from "../../config/redis_config";

interface MemoryCacheEntry {
  value: string;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryCacheEntry>();

export async function getCache<T>(key: string): Promise<T | null> {
  const redis = getRedisClient();

  if (redis) {
    try {
      const raw = await redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      // Fall through to in-memory cache so requests never fail on cache errors
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }

  return JSON.parse(entry.value) as T;
}

export async function setCache<T>(
  key: string,
  value: T,
  ttlSeconds = 60
): Promise<void> {
  const serialized = JSON.stringify(value);
  const redis = getRedisClient();

  if (redis) {
    try {
      await redis.set(key, serialized, "EX", ttlSeconds);
      return;
    } catch {
      // Fall through to in-memory cache
    }
  }

  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function deleteCache(key: string): Promise<void> {
  const redis = getRedisClient();

  if (redis) {
    try {
      await redis.del(key);
    } catch {
      // Ignore Redis error and clear local fallback entry below
    }
  }

  memoryCache.delete(key);
}

export async function deleteCacheByPrefix(prefix: string): Promise<void> {
  const redis = getRedisClient();

  if (redis) {
    try {
      const keys = await redis.keys(`${prefix}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch {
      // Ignore Redis error and clear local fallback entries below
    }
  }

  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export const cacheService = {
  get: getCache,
  set: setCache,
  del: deleteCache,
  delByPrefix: deleteCacheByPrefix,
};
